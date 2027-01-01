import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { difficulties } from "../src/quiz/quizSettings.js";
import { questionPayload } from "../src/admin/questions/questionDraft.js";
import { countImportStatuses, importPage, mergePreviewRows, selectedImportRows } from "../src/admin/question-import/importRows.js";
import { progressText, submitImport } from "../src/admin/question-import/importRequest.js";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-question-import-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: ImportUpload, ImportTemplateLink } = await vite.ssrLoadModule("/src/admin/question-import/ImportUpload.jsx");
const { default: ImportPreview } = await vite.ssrLoadModule("/src/admin/question-import/ImportPreview.jsx");
const { QuestionEditor } = await vite.ssrLoadModule("/src/admin/questions/QuestionTable.jsx");

function previewRow(index, status, draft, message = "") {
  return {
    index, questionId: index + 1, draft, category: "Geografi", categoryId: 1,
    status, message, unknownCategory: null, selected: status === "valid", excluded: false,
  };
}

const ready = previewRow(0, "valid", {
  category: "Geografi", difficulty: "VERY_EASY", question: "Hvad hedder Bornholms største by?",
  correctAnswer: "Rønne", incorrectAnswers: ["Allinge", "Svaneke", "Nexø"], image: null,
});
const unselected = {
  ...previewRow(1, "valid", {
    difficulty: "EASY", question: "Hvilket hav omgiver Bornholm?",
    correctAnswer: "Østersøen", incorrectAnswers: ["Kattegat", "Skagerrak", "Nordsøen"],
  }),
  selected: false, excluded: true,
};
const duplicate = previewRow(2, "duplicate", {
  difficulty: "HARD", question: "Hvornår blev Hammershus opført?",
  correctAnswer: "Omkring år 1300", incorrectAnswers: ["År 800", "År 1700", "År 1900"],
}, "Spørgsmålet findes allerede i banken.");
const invalid = previewRow(3, "invalid", {
  difficulty: "MEDIUM", question: "Hvad hedder Bornholms højeste punkt?",
  incorrectAnswers: ["Rytterknægten", "Hammerknuden", "Klinten"],
}, "Korrekt svar skal udfyldes.");
const rows = [ready, unselected, duplicate, invalid];

test("import progress distinguishes reading, checking and uncommitted writes", () => {
  const progress = { type: "upload", phase: "preparing", processed: 99 };
  assert.match(progressText(progress), /Forhåndsvisning.*99 rækker læst/);
  assert.match(progressText({ ...progress, phase: "checking" }), /dubletter/);
  for (const processed of [0, 99, 250]) {
    const text = progressText({ type: "import", phase: "writing", processed }, 250);
    assert.ok(text.includes(`${processed} af 250`));
    assert.match(text, /Afventer samlet lagring/);
    assert.doesNotMatch(text, /gemt|importeret/);
  }
});

test("each request keeps the existing POST route and uses one operation id for recovery", async () => {
  const ids = new Set();
  for (const type of ["upload", "validate", "import"]) {
    const requests = [];
    const expected = type === "import" ? { imported: 1 } : [ready];
    async function request(url, method, data) {
      requests.push({ url: new URL(url, "http://localhost/"), method, data });
      if (method === "POST") throw new Error("network", { cause: new TypeError() });
      return type === "import" ? { phase: "committed", imported: 1 } : { phase: "ready", preview: expected };
    }
    const body = type === "upload" ? new Blob(["[]"]) : [ready.draft];
    assert.deepEqual(await submitImport(request, type, "file-id", body, () => {}), expected);
    assert.deepEqual(requests.map(call => call.method), ["POST", "GET"]);
    const [post, get] = requests;
    assert.equal(post.data, body);
    assert.equal(get.data, undefined);
    assert.equal(post.url.pathname, type === "import" ? "/questions/import" : "/questions/import/preview");
    assert.equal(post.url.searchParams.get("importId"), "file-id");
    assert.equal(post.url.searchParams.get("recheck"), type === "validate" ? "true" : null);
    assert.equal(get.url.pathname, "/questions/import/file-id/progress");
    assert.equal(get.url.searchParams.get("result"), "true");
    const operationId = post.url.searchParams.get("operationId");
    assert.ok(operationId);
    assert.equal(get.url.searchParams.get("operationId"), operationId);
    ids.add(operationId);
  }
  assert.equal(ids.size, 3);
});

test("a transport-level replay of a POST recovers the first result", async () => {
  const methods = [];
  function request(url, method) {
    methods.push(method);
    if (method === "POST") throw Object.assign(new Error(), { status: 409, code: "IMPORT_REPLAY" });
    return { phase: "committed", imported: 250 };
  }
  assert.deepEqual(await submitImport(request, "import", "test", [], () => {}), { imported: 250 });
  assert.deepEqual(methods, ["POST", "GET"]);
});

test("a timeout polls the active transaction until the server confirms the committed count", async () => {
  const methods = [];
  async function request(url, method) {
    methods.push(method);
    if (method === "POST") throw Object.assign(new Error(), { status: 504 });
    assert.match(url, /result=true/);
    return methods.length === 2 ? { phase: "writing", processed: 250 } : { phase: "committed", imported: 250 };
  }
  const result = await submitImport(request, "import", "test", [], () => {});
  assert.deepEqual(methods, ["POST", "GET", "GET"]);
  assert.deepEqual(result, { imported: 250 });
});

test("cancellation, failed and unknown outcomes never report success or repeat the import", async () => {
  for (const [phase, expected] of [["cancelled", /annulleret/], ["failed", /Prøv senere/], ["idle", /ikke bekræftes/]]) {
    const methods = [];
    function request(url, method) {
      methods.push(method);
      return method === "POST" ? null : { phase, processed: 1, message: "Prøv senere" };
    }
    await assert.rejects(submitImport(request, "import", "test", [ready.draft], () => {}), expected);
    assert.deepEqual(methods, ["POST", "GET"]);
  }
});

test("a busy server, invalid draft or rejected login returns its own error without a retry", async () => {
  for (const status of [400, 401, 403, 409, 503]) {
    const error = Object.assign(new Error("Afvist"), { status });
    const methods = [];
    function request(url, method) {
      methods.push(method);
      throw error;
    }
    await assert.rejects(submitImport(request, "validate", "test", [ready.draft], () => {}), error);
    assert.deepEqual(methods, ["POST"]);
  }
});

function renderPreview(overrides = {}) {
  const props = {
    rows, counts: countImportStatuses(rows), status: "", busy: false,
    expanded: null, editing: null, onStatusChange() {}, onExpand() {}, onEdit() {},
    onSelectRow() {}, onStep() {}, renderEditor() {}, page: 1, lastPage: 1,
    pageSize: "5", matches: rows.length, onPageChange() {}, onPageSizeChange() {},
    selectedCount: 1, onSelectAll() {}, onClearSelection() {}, onRevalidate() {},
    ...overrides,
  };
  return renderToStaticMarkup(createElement(ImportPreview, props));
}

function textContent(markup) {
  return markup.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

test("import validation preserves deselection and selects only valid rows", () => {
  const result = rows.map(({ index, draft, status, categoryId, message, unknownCategory }) => ({
    index, draft, status, categoryId, message, unknownCategory,
  }));
  const firstPreview = mergePreviewRows(result);
  assert.deepEqual(firstPreview.map(row => row.selected), [true, true, false, false]);
  assert.deepEqual(firstPreview.map(row => row.excluded), [false, false, false, false]);

  const revalidated = mergePreviewRows([
    result[0], result[1], { ...result[2], status: "valid" }, { ...result[3], status: "valid" },
  ], rows);
  assert.deepEqual(revalidated.map(row => row.selected), [true, false, true, true]);
  assert.equal(revalidated[1].excluded, true);
  assert.equal(selectedImportRows(revalidated).length, 3);

  const staleSelections = rows.map(row => ({ ...row, selected: true }));
  assert.deepEqual(selectedImportRows(staleSelections).map(row => row.index), [0, 1]);
});

test("import status totals and pagination count all rows before slicing the chosen status", () => {
  assert.deepEqual(countImportStatuses(rows), { all: 4, withImage: 0, valid: 2, duplicate: 1, invalid: 1 });
  assert.deepEqual(countImportStatuses([]), { all: 0, withImage: 0, valid: 0, duplicate: 0, invalid: 0 });

  const page = importPage(rows, "valid", 2, "1");
  assert.deepEqual(page.rows, [unselected]);
  assert.equal(page.matches, 2);
  assert.equal(page.page, 2);
  assert.equal(page.lastPage, 2);

  const clamped = importPage(rows, "invalid", 7, "5");
  assert.deepEqual(clamped.rows, [invalid]);
  assert.equal(clamped.matches, 1);
  assert.equal(clamped.page, 1);
  assert.equal(clamped.lastPage, 1);

  const empty = importPage([], "duplicate", 2, "5");
  assert.deepEqual(empty.rows, []);
  assert.equal(empty.matches, 0);
  assert.equal(empty.page, 1);
  assert.equal(empty.lastPage, 1);
});

test("the downloadable template pairs a text question with a small embedded WebP", () => {
  const template = JSON.parse(readFileSync(new URL("../src/admin/question-import/question-template.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(template) && template.length > 0 && template.length <= 500);
  for (const draft of template) {
    assert.equal(typeof draft.category, "string");
    assert.ok(draft.category.trim() && draft.category.length <= 100);
    assert.ok(difficulties.some(level => level.value === draft.difficulty));
    assert.equal(typeof draft.question, "string");
    assert.ok(draft.question.trim() && draft.question.length <= 255);
    assert.ok(Array.isArray(draft.incorrectAnswers));
    assert.equal(draft.incorrectAnswers.length, 3);
    const answers = [draft.correctAnswer, ...draft.incorrectAnswers];
    for (const answer of answers) {
      assert.equal(typeof answer, "string");
      assert.ok(answer.trim() && answer.length <= 255);
    }
    assert.equal(new Set(answers.map(answer => answer.trim().replace(/\s+/g, " ").toLowerCase())).size, 4);
  }
  assert.ok(template.some(draft => draft.image == null));
  const { image } = template.find(draft => draft.image);
  assert.equal(image.mimeType, "image/webp");
  assert.match(image.data, /^[A-Za-z0-9+/]+=*$/);
  const bytes = Buffer.from(image.data, "base64");
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8);
  assert.ok(bytes.length < 16 * 1024);
  const link = renderToStaticMarkup(createElement(ImportTemplateLink));
  assert.match(link, /<a\b[^>]*href="[^"]+"/);
  assert.match(link, /\bdownload="[^"]+\.json"/);
  assert.ok(textContent(link).includes("Hent JSON-skabelon"));
});

test("the upload control presents a Danish file picker before and after file selection", () => {
  const props = { busy: false, uploading: false, onFile() {} };
  const empty = renderToStaticMarkup(createElement(ImportUpload, { ...props, file: null }));
  assert.match(empty, /Træk og slip/);
  assert.match(empty, /Vælg JSON-fil/);
  assert.match(empty, /500 spørgsmål og højst 64 MiB/);
  assert.doesNotMatch(empty, /Skift fil/);
  for (const html of [empty, renderToStaticMarkup(createElement(ImportUpload, {
    ...props, file: { name: "bornholm.json", size: 12 * 1024, count: 25 },
  }))]) {
    const input = html.match(/<input\b[^>]*type="file"[^>]*>/)?.[0] ?? "";
    assert.match(input, /aria-label="Vælg JSON-fil"/);
    assert.match(input, /accept="\.json,application\/json"/);
    assert.doesNotMatch(input, /disabled=""/);
  }
  const selected = renderToStaticMarkup(createElement(ImportUpload, {
    ...props, file: { name: "bornholm.json", size: 12 * 1024, count: 25 },
  }));
  assert.match(selected, /bornholm\.json/);
  assert.match(textContent(selected), /25 spørgsmål/);
  assert.match(textContent(selected), /12(?:[.,]0)?\s*(?:KB|KiB)/i);
  assert.match(selected, /Skift fil/);

  const busy = renderToStaticMarkup(createElement(ImportUpload, { ...props, busy: true, uploading: true, file: null }));
  assert.match(busy, /<input\b[^>]*type="file"[^>]*disabled=""/);
});

test("the preview has counted status filters, descriptive badges and inline validation errors", () => {
  const preview = renderPreview();
  assert.doesNotMatch(preview, /<img\b/);
  const buttons = [...preview.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(match => match[0]);
  for (const [label, count] of [["Alle", 4], ["Klar", 2], ["Dubletter", 1], ["Fejl", 1]]) {
    const button = buttons.find(value => new RegExp(`^${label}\\s*${count}$`).test(textContent(value)));
    assert.ok(button, `${label} status button`);
    assert.match(button, new RegExp(`aria-pressed="${label === "Alle"}"`));
  }
  assert.match(preview, /Hvad hedder Bornholms største by\?/);
  assert.match(preview, /Fravalgt/);
  assert.match(preview, /Korrekt svar skal udfyldes\./);
  assert.match(preview, /Meget let/);
  assert.doesNotMatch(preview, /Allinge|Svaneke|Nexø/);
  assert.match(preview, /aria-expanded="false"/);
});

test("mixed previews show only server thumbnails on the current page and keep backend duplicate decisions", () => {
  const thumbnail = "data:image/jpeg;base64,QUJD";
  const pictorial = (index, status, ref) => ({
    ...previewRow(index, status, { ...ready.draft, image: { ref } }), thumbnail,
  });
  const mixed = [
    ready, pictorial(1, "valid", "first"), pictorial(2, "duplicate", "same"), pictorial(3, "valid", "different"),
    previewRow(4, "invalid", { ...ready.draft, image: {} }, "Billedet skal have både mimeType og data."),
  ];
  const counts = countImportStatuses(mixed);
  assert.deepEqual(counts, { all: 5, withImage: 3, valid: 3, duplicate: 1, invalid: 1 });
  const preview = renderPreview({ rows: mixed.slice(1, 3), counts, expanded: 1 });
  assert.match(textContent(preview), /3 med billede/);
  assert.match(textContent(preview), /Dubletter 1/);
  assert.match(preview, /Vis svar og billede for spørgsmål/);
  assert.match(preview, /Henter billede/);
  const images = preview.match(/<img\b[^>]*>/g);
  assert.equal(images.length, 2);
  for (const image of images) {
    assert.ok(image.includes(thumbnail));
    assert.match(image, /loading="lazy"/);
  }
  const errors = renderPreview({ rows: [mixed[4]], counts });
  assert.match(errors, /Billedet skal have både mimeType og data/);
  assert.doesNotMatch(errors, /<img\b/);
  const selected = selectedImportRows(mergePreviewRows(mixed));
  assert.deepEqual(selected.map(row => row.draft.image), [null, { ref: "first" }, { ref: "different" }]);
});

test("the import editor previews a referenced image and offers explicit removal for invalid images", () => {
  const editor = (image, thumbnail) => renderToStaticMarkup(createElement(QuestionEditor, {
    local: true, categories: [], question: { ...ready.draft, image, thumbnail },
  }));
  const thumbnail = "data:image/jpeg;base64,QUJD";
  const referenced = editor({ ref: "example" }, thumbnail);
  assert.ok(referenced.includes(thumbnail));
  assert.match(referenced, /Fjern billede/);
  assert.match(referenced, /accept="image\/png,image\/jpeg,image\/webp"/);
  const malformed = editor({}, null);
  assert.match(malformed, /Fjern billede/);
  assert.doesNotMatch(malformed, /<img\b/);
  assert.doesNotMatch(editor(null, null), /Fjern billede/);
  const edited = { question: "Ny tekst", answers: ["A", "B", "C", "D"], correctIndex: 1 };
  for (const image of [{ ref: "example" }, {}, null]) {
    assert.deepEqual(questionPayload({ ...edited, image }, "Geografi").image, image);
  }
});

test("the expanded preview shows all answer options and preserves the per-question import selection", () => {
  const preview = renderPreview({ expanded: ready.index });
  assert.match(preview, /aria-expanded="true"/);
  for (const answer of ["Rønne", "Allinge", "Svaneke", "Nexø"]) assert.ok(preview.includes(answer));
  assert.match(preview, /Korrekt/);
  assert.doesNotMatch(preview, /Kattegat|Skagerrak|Nordsøen/);
  const checked = preview.match(/<input\b[^>]*aria-label="Medtag spørgsmål 1 i import"[^>]*>/)?.[0] ?? "";
  assert.match(checked, /type="checkbox"/);
  assert.match(checked, /checked=""/);

  const excluded = renderPreview({ expanded: unselected.index });
  const unchecked = excluded.match(/<input\b[^>]*aria-label="Medtag spørgsmål 2 i import"[^>]*>/)?.[0] ?? "";
  assert.match(unchecked, /type="checkbox"/);
  assert.doesNotMatch(unchecked, /checked=""/);

  const duplicateDetails = renderPreview({ expanded: duplicate.index });
  assert.match(duplicateDetails, /Spørgsmålet findes allerede i banken\./);
  assert.doesNotMatch(duplicateDetails, /aria-label="Medtag spørgsmål 3 i import"/);
});

test("the preview provides numbered pagination for the current filter and selectable page sizes", () => {
  const preview = renderPreview({ page: 3, lastPage: 5, pageSize: "5", matches: 25 });
  assert.match(preview, /11–15 af 25 spørgsmål/);
  assert.match(preview, /aria-label="Side 3" aria-current="page"/);
  for (const page of [1, 2, 3, 4, 5]) assert.ok(preview.includes(`aria-label="Side ${page}"`));
  for (const size of [5, 10, 25, 50, 100]) assert.ok(preview.includes(`${size} pr. side`));
  assert.match(preview, /aria-label="Forrige side"/);
  assert.match(preview, /aria-label="Næste side"/);
});

test("malformed imported drafts can still be displayed and expanded for correction", () => {
  const malformed = [
    previewRow(0, "invalid", null, "Rækken skal være et JSON-objekt."),
    previewRow(1, "invalid", ["En liste"], "Rækken skal være et JSON-objekt."),
    previewRow(2, "invalid", {
      question: { invalid: "Spørgsmål som objekt" }, category: [], difficulty: {},
      correctAnswer: {}, incorrectAnswers: [null, {}, 5], image: {},
    }, "Spørgsmål skal udfyldes."),
  ];
  for (const row of malformed) {
    const preview = renderPreview({ rows: malformed, counts: countImportStatuses(malformed), expanded: row.index, matches: malformed.length, selectedCount: 0 });
    assert.match(preview, /aria-expanded="true"/);
    assert.ok(textContent(preview).includes(row.message));
    assert.doesNotMatch(preview, /\[object Object\]/);
  }
});
