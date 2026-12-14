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

const { default: App, AppRoutes } = await vite.ssrLoadModule("/src/App.jsx");
const { default: QuizConfiguration } = await vite.ssrLoadModule("/src/components/QuizConfiguration.jsx");
const { default: JoinScreen } = await vite.ssrLoadModule("/src/components/JoinScreen.jsx");

function renderRoute(path, session) {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [path] }, createElement(AppRoutes, { session })),
  );
}

test("the app waits for session restoration before showing account choices", () => {
  const page = renderToStaticMarkup(createElement(App));
  assert.match(page, /role="status">Indlæser/);
  assert.doesNotMatch(page, /Spil som gæst|Log på/);
});

test("registration asks for the display name and password confirmation", () => {
  const registration = renderRoute("/deltag/registrer");
  assert.match(registration, /name="email"/);
  assert.match(registration, /name="displayName"/);
  assert.match(registration, /name="passwordConfirmation"/);
  assert.doesNotMatch(renderRoute("/deltag/log-ind"), /name="displayName"|name="passwordConfirmation"/);
});

test("the home page links to both quiz flows", () => {
  const page = renderRoute("/");
  assert.match(page, /<h1>BornQuiz<\/h1>/);
  assert.match(page, /href="\/opret"[^>]*>Opret quiz<\/a>/);
  assert.match(page, /href="\/deltag"[^>]*>Deltag i quiz<\/a>/);
});

test("the profile is linked and rendered only for a signed-in user", () => {
  const session = {
    user: { displayName: "Æble Ø", email: "spiller@example.test", createdAt: "2026-01-01T10:00:00Z", loginMethod: "email" },
  };
  assert.doesNotMatch(renderRoute("/"), /Min profil/);
  assert.doesNotMatch(renderRoute("/min-profil"), /Visningsnavn|Slet konto/);
  assert.match(renderRoute("/", session), /href="\/min-profil"[^>]*>Min profil/);
  const profile = renderRoute("/min-profil", session);
  assert.match(profile, /value="Æble Ø"/);
  assert.match(profile, /spiller@example\.test/);
  assert.match(profile, /1\. januar 2026/);
  assert.match(profile, /E-mail og adgangskode/);
  assert.match(profile, /Log ud/);
  assert.match(profile, /Slet konto permanent/);
  assert.match(profile, /Til forsiden/);
  session.user.loginMethod = "google";
  assert.match(renderRoute("/min-profil", session), />Google<\/dd>/);
});

test("the home page acknowledges a deleted account", () => {
  const page = renderRoute({ pathname: "/", state: { accountDeleted: true } });
  assert.match(page, /role="status">Din konto er slettet\.<\/p>/);
  assert.doesNotMatch(page, /Min profil/);
});

for (const action of ["opret", "deltag"]) {
  test(`all account choices keep the ${action} route`, () => {
    const page = renderRoute(`/${action}`);
    const heading = action === "opret" ? "Hvordan vil du spille?" : "Deltag i quiz";
    assert.ok(page.includes(`<h1>${heading}</h1>`));
    assert.match(page, new RegExp(`href="/${action}/spil"[^>]*>Spil som gæst</a>`));
    assert.match(page, new RegExp(`href="/${action}/log-ind"[^>]*>Log på</a>`));
    assert.match(page, new RegExp(`href="/${action}/registrer"[^>]*>Opret bruger</a>`));

    for (const accountPath of ["log-ind", "registrer"]) {
      assert.match(renderRoute(`/${action}/${accountPath}`),
        new RegExp(`href="/${action}"[^>]*>Tilbage</a>`));
    }
  });
}

test("the create route defaults to singleplayer without a player name and the join route requests a room code", () => {
  const create = renderRoute("/opret/spil");
  assert.match(create, /Trin 1 af 4/);
  assert.match(create, /<input[^>]*checked[^>]*value="singleplayer"/);
  assert.match(create, /Multiplayer/);
  assert.doesNotMatch(create, /<input[^>]*checked[^>]*value="multiplayer"/);
  assert.match(create, /<button type="submit">Næste<\/button>/);
  assert.doesNotMatch(create, /Dit spillernavn|id="username"|Antal spørgsmål|Rumkode/);

  const join = renderRoute("/deltag/spil");
  assert.match(join, /Rumkode/);
  assert.match(join, /Deltag i multiplayer/);
  assert.doesNotMatch(join, /Antal spørgsmål/);
});

test("registered players see their account name and can continue from the default singleplayer mode", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(QuizConfiguration, {
      user: { displayName: "Quizbruger" },
    })),
  );
  assert.match(page, /Logget på som: Quizbruger/);
  assert.doesNotMatch(page, /Dit spillernavn|id="username"/);
  assert.match(page, /<input[^>]*checked[^>]*value="singleplayer"/);
  assert.match(page, /<button type="submit">Næste<\/button>/);
  assert.match(page, /<button[^>]*type="button">Log af<\/button>/);
  assert.doesNotMatch(page, /Test JWT/);
});

test("registered players can log out from the join route", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(JoinScreen, {
      user: { displayName: "Quizbruger" },
    })),
  );
  assert.match(page, /Logget på som: Quizbruger/);
  assert.match(page, /<button[^>]*type="button">Log af<\/button>/);
  assert.doesNotMatch(page, /Test JWT|id="username"/);
});

test("returning to a marked singleplayer route without a session shows the interruption", () => {
  const page = renderRoute("/opret/spil?aktiv=1");
  assert.match(page, /<h2>Quizzen er afbrudt<\/h2>/);
  assert.match(page, /role="alert"[^>]*>Quizzen blev afbrudt, da du forlod eller genindlæste siden\./);
  assert.match(page, />Til forsiden<\/button>/);
  assert.doesNotMatch(page, /Spiltype/);
});

test("the singleplayer marker does not interrupt the multiplayer join route", () => {
  const page = renderRoute("/deltag/spil?aktiv=1");
  assert.match(page, /Rumkode/);
  assert.doesNotMatch(page, /Quizzen er afbrudt/);
});
