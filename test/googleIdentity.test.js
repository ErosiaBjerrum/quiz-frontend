import assert from "node:assert/strict";
import { test } from "node:test";

function installBrowser(t) {
  const scripts = [];
  globalThis.window = {};
  globalThis.document = {
    createElement() {
      return { remove() { this.removed = true; } };
    },
    head: { append(script) { scripts.push(script); } },
  };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  return scripts;
}

test("Google sign-in loads the official SDK once for simultaneous callers", async t => {
  const scripts = installBrowser(t);
  const { loadGoogleIdentity } = await import("../src/account/googleIdentity.js?concurrent");
  const first = loadGoogleIdentity();
  const second = loadGoogleIdentity();
  assert.equal(first, second);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, "https://accounts.google.com/gsi/client");

  const id = {};
  window.google = { accounts: { id } };
  scripts[0].onload();
  assert.equal(await first, id);
  assert.equal(await loadGoogleIdentity(), id);
});

test("unavailable Google script can be retried", async t => {
  const scripts = installBrowser(t);
  const { loadGoogleIdentity } = await import("../src/account/googleIdentity.js?retry");
  const first = assert.rejects(loadGoogleIdentity(), /unavailable/);
  scripts[0].onerror();
  await first;
  assert.equal(scripts[0].removed, true);

  const second = loadGoogleIdentity();
  assert.equal(scripts.length, 2);
  const id = {};
  window.google = { accounts: { id } };
  scripts[1].onload();
  assert.equal(await second, id);
});
