import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const root = new URL("../", import.meta.url);

test("the theme is restored before React starts, with a default for invalid or blocked storage", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.match(html, /<html[^>]*data-theme="arkadehavnen"/);
  assert.ok(html.indexOf(script) < html.indexOf('/src/main.jsx'));
  for (const [stored, expected, color] of [["nattehavnen", "nattehavnen", "#070d28"], ["arkadehavnen", "arkadehavnen", "#b68afa"], ["unknown", "arkadehavnen", "#b68afa"], [null, "arkadehavnen", "#b68afa"], ["blocked", "arkadehavnen", "#b68afa"]]) {
    const meta = { content: "#b68afa" };
    const document = { documentElement: { dataset: { theme: "arkadehavnen" } }, querySelector: () => meta };
    const localStorage = { getItem(key) { assert.equal(key, "bornquiz-theme"); if (stored === "blocked") throw new Error("Unavailable"); return stored; } };
    runInNewContext(script, { document, localStorage, location: { pathname: "/" } });
    assert.equal(document.documentElement.dataset.theme, expected);
    assert.equal(meta.content, color);
  }
});

test("administration starts in the light theme even when Nattehavnen is selected", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const meta = { content: "#b68afa" };
  const document = { documentElement: { dataset: { theme: "arkadehavnen" } }, querySelector: () => meta };
  const localStorage = { getItem: () => "nattehavnen" };
  for (const pathname of ["/administration", "/administration/", "/administration/overblik", "/administration/spoergsmaalsbank", "/administration/import", "/administration/kategorier"]) {
    runInNewContext(script, { document, localStorage, location: { pathname } });
    assert.equal(document.documentElement.dataset.theme, "arkadehavnen");
    assert.equal(meta.content, "#b68afa");
  }
});

test("BornQuiz declares a fullscreen app with correctly sized installation icons", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  const manifest = JSON.parse(await readFile(new URL("public/manifest.webmanifest", root), "utf8"));

  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\/icons\/app-icon-180\.png"/);
  assert.match(html, /name="application-name" content="BornQuiz"/);
  assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(html, /name="apple-mobile-web-app-title" content="BornQuiz"/);
  assert.equal(manifest.name, "BornQuiz");
  assert.equal(manifest.display, "fullscreen");
  assert.equal(manifest.id, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.background_color, "#b68afa");
  assert.equal(manifest.theme_color, "#b68afa");

  for (const size of [192, 512, 1024]) {
    const icon = manifest.icons.find(({ sizes }) => sizes === `${size}x${size}`);
    assert.ok(icon);
    assert.equal(icon.src, `/icons/app-icon-${size}.png`);
    assert.equal(icon.type, "image/png");
    const png = await readFile(new URL(`public${icon.src}`, root));
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }

  const appleIcon = await readFile(new URL("public/icons/app-icon-180.png", root));
  assert.equal(appleIcon.toString("ascii", 12, 16), "IHDR");
  assert.equal(appleIcon.readUInt32BE(16), 180);
  assert.equal(appleIcon.readUInt32BE(20), 180);
});

test("BornQuiz uses its dedicated favicon artwork and retains the SVG original", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  assert.match(html, /rel="icon" type="image\/x-icon" sizes="16x16 32x32 48x48" href="\/favicon\.ico"/);

  for (const size of [16, 32]) {
    assert.ok(html.includes(`rel="icon" type="image/png" sizes="${size}x${size}" href="/icons/favicon-${size}.png"`));
    const png = await readFile(new URL(`public/icons/favicon-${size}.png`, root));
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }

  const ico = await readFile(new URL("public/favicon.ico", root));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 3);
  for (const [index, size] of [16, 32, 48].entries()) {
    const offset = 6 + index * 16;
    assert.equal(ico[offset], size);
    assert.equal(ico[offset + 1], size);
    assert.ok(ico.readUInt32LE(offset + 12) + ico.readUInt32LE(offset + 8) <= ico.length);
  }

  const svg = await readFile(new URL("src/assets/logos/app-icon.svg", root), "utf8");
  assert.match(svg, /<svg\b[^>]*viewBox="0 0 64 64"/);
});
