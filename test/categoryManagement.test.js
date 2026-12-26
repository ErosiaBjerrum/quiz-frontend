import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { categoryBankLink, categoryNameError, emptyCategory, loadCategoryManagement, matchingCategories } from "../src/admin/categories/categoryData.js";
import { validateIconFile } from "../src/admin/categories/iconUpload.js";

const categories = [
  { id: 1, name: "Bornholm", active: true, questionCount: 40 },
  { id: 2, name: "Geografi", active: false, questionCount: 17 },
  { id: 3, name: "Natur", active: true, questionCount: 0 },
];

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-category-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());
const { default: CategoryList } = await vite.ssrLoadModule("/src/admin/categories/CategoryList.jsx");
const { default: CategoryEditor } = await vite.ssrLoadModule("/src/admin/categories/CategoryEditor.jsx");

test("existing categories have no submit button and creating categories requires a submit", () => {
  function renderEditor(draft) {
    return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CategoryEditor, { draft, icons: [] })));
  }

  const editor = renderEditor({ ...categories[0], iconKey: "default" });
  assert.match(editor, /aria-label="Luk redigering"/);
  assert.doesNotMatch(editor, /Gem ændringer|type="submit"/);
  assert.match(editor, /<dialog.*>Annullér<\/button>/);
  assert.match(renderEditor(emptyCategory), /type="submit"[^>]*>.*Opret kategori<\/button>/);
});

test("category rows show an accessible switch beside the current status", () => {
  for (const busy of [false, true]) {
    const markup = renderToStaticMarkup(createElement(CategoryList, { categories, busy }));
    const switches = [...markup.matchAll(/<button[^>]*role="switch"[^>]*>/g)].map(([button]) => button);
    assert.equal(switches.length, categories.length);
    assert.match(switches[0], /aria-label="Aktiv kategori: Bornholm" aria-checked="true"/);
    assert.match(switches[1], /aria-label="Aktiv kategori: Geografi" aria-checked="false"/);
    assert.ok(switches.every(button => button.includes('disabled=""') === busy));
    assert.match(markup, /data-active="true"><i><\/i>Aktiv<\/span><button[^>]*role="switch"/);
    assert.match(markup, /data-active="false"><i><\/i>Inaktiv<\/span><button[^>]*role="switch"/);
  }
});

test("category administration reports one descriptive error when the new backend routes are missing and can retry", async () => {
  const calls = [];
  const missingRoute = Object.assign(new Error("Det ønskede indhold findes ikke."), { status: 404 });
  await assert.rejects(() => loadCategoryManagement(async endpoint => {
    calls.push(endpoint);
    throw missingRoute;
  }), /backend mangler kategoriadministrationen.*Genstart/);
  assert.deepEqual(calls, ["categories/overview", "category-icons"]);
  const icons = [{ iconKey: "default", name: "Standard" }];
  assert.deepEqual(await loadCategoryManagement(async endpoint => endpoint === "categories/overview" ? categories : icons), [categories, icons]);
  await assert.rejects(() => loadCategoryManagement(async () => { throw new Error("Serveren kunne ikke nås."); }), /Kategoriadministrationen kunne ikke indlæses.*Serveren kunne ikke nås/);
});

test("category filters, search and sorting work together without changing source rows", () => {
  assert.deepEqual(matchingCategories(categories, " O ", "active", "count-desc").map(row => row.id), [1]);
  assert.deepEqual(matchingCategories(categories, "", "inactive", "name-asc").map(row => row.id), [2]);
  assert.deepEqual(matchingCategories(categories, "", "all", "count-asc").map(row => row.id), [3, 2, 1]);
  assert.deepEqual(matchingCategories(categories, "", "all", "name-desc").map(row => row.id), [3, 2, 1]);
  assert.deepEqual(categories.map(row => row.id), [1, 2, 3]);
});

test("category names reject empty, overlong and duplicate values and allow the same name when editing", () => {
  assert.match(categoryNameError("  ", categories, null), /Angiv/);
  assert.match(categoryNameError("x".repeat(101), categories, null), /100 tegn/);
  assert.match(categoryNameError(" bornHOLM ", categories, null), /allerede/);
  assert.equal(categoryNameError(" Bornholm ", categories, 1), "");
  assert.equal(categoryBankLink(2), "/administration/spoergsmaalsbank?categoryId=2");
});

test("icon file validation uses actual PNG and WebP content even when the browser reports a different file type", async () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const webp = new TextEncoder().encode("RIFF0000WEBP");
  assert.equal(await validateIconFile(new File([png], "ikon.png", { type: "image/png" })), "image/png");
  assert.equal(await validateIconFile(new File([webp], "ikon.webp", { type: "image/webp" })), "image/webp");
  assert.equal(await validateIconFile(new File([png], "ikon", { type: "application/octet-stream" })), "image/png");
  assert.equal(await validateIconFile(new File([png], "ikon.png", { type: "image/x-png" })), "image/png");
  assert.equal(await validateIconFile(new File([webp], "ikon.png", { type: "image/png" })), "image/webp");
  await assert.rejects(() => validateIconFile(new File(["invalid"], "ikon.png", { type: "image/png" })), /Filindholdet er ikke PNG eller WebP/);
  await assert.rejects(() => validateIconFile(new File([new Uint8Array([255, 216, 255])], "ikon.png", { type: "image/png" })), /Filindholdet er ikke PNG eller WebP/);
  await assert.rejects(() => validateIconFile(new Blob([new Uint8Array(2 * 1024 * 1024 + 1)])), /2 MB/);
});
