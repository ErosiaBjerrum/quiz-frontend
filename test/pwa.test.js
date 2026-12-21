import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../", import.meta.url);

test("BornQuiz declares a fullscreen app with correctly sized installation icons", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  const manifest = JSON.parse(await readFile(new URL("public/manifest.webmanifest", root), "utf8"));

  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\/app-icon-180\.png"/);
  assert.equal(manifest.name, "BornQuiz");
  assert.equal(manifest.display, "fullscreen");
  assert.equal(manifest.id, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");

  for (const size of [192, 512]) {
    const icon = manifest.icons.find(({ sizes }) => sizes === `${size}x${size}`);
    assert.ok(icon);
    assert.equal(icon.type, "image/png");
    const png = await readFile(new URL(`public${icon.src}`, root));
    assert.equal(png.toString("ascii", 12, 16), "IHDR");
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }

  const appleIcon = await readFile(new URL("public/app-icon-180.png", root));
  assert.equal(appleIcon.readUInt32BE(16), 180);
  assert.equal(appleIcon.readUInt32BE(20), 180);
});
