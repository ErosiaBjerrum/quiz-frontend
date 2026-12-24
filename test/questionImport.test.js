import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { difficulties } from "../src/components/quizSettings.js";
import { countImportStatuses, importPage, mergePreviewRows, selectedImportRows } from "../src/admin/question-import/importRows.js";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-question-import-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: ImportUpload, ImportTemplateLink } = await vite.ssrLoadModule("/src/admin/question-import/ImportUpload.jsx");
const { default: ImportPreview } = await vite.ssrLoadModule("/src/admin/question-import/ImportPreview.jsx");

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
  assert.deepEqual(countImportStatuses(rows), { all: 4, valid: 2, duplicate: 1, invalid: 1 });
  assert.deepEqual(countImportStatuses([]), { all: 0, valid: 0, duplicate: 0, invalid: 0 });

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

test("the downloadable template follows the existing JSON question import format", () => {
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
    assert.ok(draft.image === undefined || draft.image === null);
  }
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
