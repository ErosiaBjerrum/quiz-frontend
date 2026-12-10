import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-routing-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: App } = await vite.ssrLoadModule("/src/App.jsx");

function renderRoute(path) {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
  );
}

test("the home page links to both quiz flows", () => {
  const page = renderRoute("/");
  assert.match(page, /<h1>BornQuiz<\/h1>/);
  assert.match(page, /href="\/opret"[^>]*>Opret quiz<\/a>/);
  assert.match(page, /href="\/deltag"[^>]*>Deltag i quiz<\/a>/);
});

for (const action of ["opret", "deltag"]) {
  test(`all account choices keep the ${action} route`, () => {
    const page = renderRoute(`/${action}`);
    assert.match(page, new RegExp(`href="/${action}/spil"[^>]*>Spil som gæst</a>`));
    assert.match(page, new RegExp(`href="/${action}/log-ind"[^>]*>Log på</a>`));
    assert.match(page, new RegExp(`href="/${action}/registrer"[^>]*>Opret bruger</a>`));

    for (const accountPath of ["log-ind", "registrer"]) {
      assert.match(renderRoute(`/${action}/${accountPath}`),
        new RegExp(`href="/${action}"[^>]*>Tilbage til brugervalg</a>`));
    }
  });
}

test("guest routes offer the existing controls for their chosen flow", () => {
  const create = renderRoute("/opret/spil");
  assert.match(create, /Start quiz/);
  assert.match(create, /Opret multiplayer/);
  assert.doesNotMatch(create, /Rumkode/);

  const join = renderRoute("/deltag/spil");
  assert.match(join, /Rumkode/);
  assert.match(join, /Deltag i multiplayer/);
  assert.doesNotMatch(join, /Antal spørgsmål/);
});
