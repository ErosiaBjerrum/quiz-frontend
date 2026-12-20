import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { rewriteLegacyHashRoute } from "../src/legacyHashRoute.js";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-routing-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: App, AppRoutes } = await vite.ssrLoadModule("/src/App.jsx");
const { default: QuizConfiguration, Options } = await vite.ssrLoadModule("/src/components/QuizConfiguration.jsx");
const { getCategoryIcon } = await vite.ssrLoadModule("/src/components/categoryIcons.js");
const { difficulties, scoringModes } = await vite.ssrLoadModule("/src/components/quizSettings.js");
const { default: JoinScreen } = await vite.ssrLoadModule("/src/components/JoinScreen.jsx");
const { default: Button } = await vite.ssrLoadModule("/src/components/Button.jsx");

function renderRoute(path, session) {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [path] }, createElement(AppRoutes, { session })),
  );
}

function assertBackLink(page, destination) {
  const links = page.match(/<a\b[^>]*aria-label="Tilbage"[^>]*>/g) ?? [];
  assert.equal(links.length, 1);
  assert.ok(links[0].includes(`href="${destination}"`));
}

test("legacy hash links replace the current history entry with the equivalent clean URL", () => {
  const origin = "https://quiz.example.test";
  const routes = [
    ["/#/opret", "/opret"],
    ["/#/deltag/log-ind", "/deltag/log-ind"],
    ["/#/opret/spil?aktiv=1", "/opret/spil?aktiv=1"],
    ["/#/administration", "/administration"],
    ["/#/min-profil", "/min-profil"],
    ["/?source=link#/deltag", "/deltag?source=link"],
    ["/#/", "/"],
  ];
  for (const [legacy, clean] of routes) {
    const state = { idx: 2, key: "old" };
    const calls = [];
    const history = { state, replaceState: (...args) => calls.push(args) };
    rewriteLegacyHashRoute({ location: new URL(legacy, origin), history });
    assert.deepEqual(calls, [[state, "", origin + clean]]);
  }
});

test("clean URLs and ordinary fragments are preserved; legacy links cannot redirect off-site", () => {
  for (const path of ["/opret", "/opret/spil?aktiv=1", "/#information", "/opret#information", "/#//example.org"]) {
    rewriteLegacyHashRoute({
      location: new URL(path, "https://quiz.example.test"),
      history: { replaceState: () => assert.fail(`Unexpected rewrite for ${path}`) },
    });
  }
});

test("the app waits for session restoration before showing account choices", () => {
  const page = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(App)));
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
  assert.match(page, /<h1[^>]*><img[^>]*alt="BornQuiz"[^>]*\/><\/h1>/);
  assert.match(page, /href="\/opret"[^>]*>.*?Opret quiz<\/span><\/span><\/a>/);
  assert.match(page, /href="\/deltag"[^>]*>.*?Deltag i quiz<\/span><\/span><\/a>/);
  assert.match(page, /<picture><source media="\(min-aspect-ratio: 1\/1\)"[^>]*Arkadehavnen-desktop\.webp/);
  assert.match(page, /arkadehavnen-mobil\.webp/);
  assert.doesNotMatch(page, /aria-label="Konto"/);
});

test("a disabled themed button cannot navigate or submit a form", () => {
  const page = renderToStaticMarkup(createElement(Button, {
    to: "/opret", icon: "create", disabled: true,
  }, "Opret quiz"));
  assert.match(page, /<button[^>]*type="button" disabled=""/);
  assert.doesNotMatch(page, /href="\/opret"/);
});

test("the profile is linked and rendered only for a signed-in user", () => {
  const session = {
    user: { displayName: "Æble Ø", email: "spiller@example.test", createdAt: "2026-01-01T10:00:00Z", loginMethod: "email" },
  };
  assert.doesNotMatch(renderRoute("/"), /Min profil/);
  assert.doesNotMatch(renderRoute("/min-profil"), /Visningsnavn|Slet konto/);
  const home = renderRoute("/", session);
  assert.match(home, /aria-label="Min profil, Æble Ø"/);
  assert.match(home, /href="\/min-profil"[^>]*>.*?Æble Ø<\/span><\/a>/);
  assert.match(home, /arcade\/profile\.svg/);
  const profile = renderRoute("/min-profil", session);
  assert.match(profile, /aria-label="Rediger visningsnavn: Æble Ø"/);
  assert.doesNotMatch(profile, /Gem ændringer|<button[^>]*type="submit"/);
  assert.ok(profile.indexOf('aria-label="Vælg avatar"') < profile.indexOf('aria-label="Rediger visningsnavn:'));
  assert.ok(profile.indexOf('aria-label="Rediger visningsnavn:') < profile.indexOf('aria-label="Kontooplysninger"'));
  assert.doesNotMatch(profile, />Kontooplysninger<\/h2>/);
  assert.doesNotMatch(profile, /id="display-name"|Gemt|Loginmetode|Kaldenavn/);
  assert.match(profile, /Mail<\/dt>/);
  assert.match(profile, /spiller@example\.test/);
  assert.match(profile, /1\. januar 2026/);
  assert.doesNotMatch(profile, /E-mail og adgangskode/);
  assert.match(profile, /Log af/);
  assert.match(profile, /Slet konto permanent/);
  assert.match(profile, /Tilbage/);
  session.user.loginMethod = "google";
  assert.doesNotMatch(renderRoute("/min-profil", session), />Google<\/dd>/);
});

test("the home page uses the current avatar and falls back when it is missing", () => {
  const session = { user: { displayName: "Quizbruger", avatarId: "avatar-12", role: "USER" } };
  assert.match(renderRoute("/", session), /avatars\/avatar-12\.webp/);
  session.user.avatarId = "avatar-13";
  assert.match(renderRoute("/", session), /avatars\/avatar-13\.webp/);
  session.user.avatarId = null;
  assert.match(renderRoute("/", session), /arcade\/profile\.svg/);
  session.user.avatarId = "unknown";
  assert.match(renderRoute("/", session), /arcade\/profile\.svg/);
});

test("administration is linked and rendered only for an administrator", () => {
  const regular = { user: { id: 1, displayName: "Spiller", role: "USER" }, token: "test" };
  const admin = { user: { id: 2, displayName: "Administrator", role: "ADMIN" }, token: "test" };
  assert.doesNotMatch(renderRoute("/"), /Administration/);
  assert.doesNotMatch(renderRoute("/", regular), /Administration/);
  assert.doesNotMatch(renderRoute("/administration", regular), /Opret spørgsmål/);
  assert.match(renderRoute("/", admin), /href="\/administration"[^>]*>.*?Administration<\/span><\/a>/);
  const administration = renderRoute("/administration", admin);
  assert.match(administration, /Opret spørgsmål/);
  assert.match(administration, /Importér spørgsmål/);
  assert.match(administration, /Spørgsmålsbank/);
});

test("the home page acknowledges a deleted account", () => {
  const page = renderRoute({ pathname: "/", state: { accountDeleted: true } });
  assert.match(page, /role="status">Din konto er slettet\.<\/p>/);
  assert.doesNotMatch(page, /Min profil/);
});

test("the home page retains quiz notices", () => {
  const page = renderRoute({ pathname: "/", state: { quizNotice: "Quizzen er afbrudt." } });
  assert.match(page, /role="status">Quizzen er afbrudt\.<\/p>/);
});

for (const action of ["opret", "deltag"]) {
  test(`all account choices keep the ${action} route`, () => {
    const page = renderRoute(`/${action}`);
    const heading = action === "opret" ? "Hvordan vil du spille?" : "Deltag i quiz";
    assert.ok(page.includes(`<h1>${heading}</h1>`));
    assert.match(page, new RegExp(`href="/${action}/spil"[^>]*>Spil som gæst</a>`));
    assert.match(page, new RegExp(`href="/${action}/log-ind"[^>]*>Log på</a>`));
    assert.match(page, new RegExp(`href="/${action}/registrer"[^>]*>Opret bruger</a>`));
    assertBackLink(page, "/");

    for (const accountPath of ["log-ind", "registrer"]) {
      assertBackLink(renderRoute(`/${action}/${accountPath}`), `/${action}`);
    }
  });
}

test("the create route offers two unselected mode buttons without a next button", () => {
  const create = renderRoute("/opret/spil");
  assert.match(create, /Trin 1 af 4/);
  assert.match(create, /Hvem spiller med\?/);
  assert.equal((create.match(/<button[^>]*class="[^"]*modeCard[^"]*"/g) ?? []).length, 2);
  assert.doesNotMatch(create, /data-selected=/);
  assert.match(create, /<img[^>]*\/>Bare mig<\/button>/);
  assert.match(create, /<img[^>]*\/>Vi er flere<\/button>/);
  assert.match(create, /<a[^>]*href="\/"[^>]*>.*?<span>Til forsiden<\/span><\/a>/);
  assert.doesNotMatch(create, /type="(?:radio|submit)"|Næste|Dit spillernavn|Antal spørgsmål|Log af|Rumkode/);
});

test("difficulty cards retain checkboxes and show one to five decorative coins", () => {
  const page = renderToStaticMarkup(createElement(Options, {
    name: "difficulty", label: "Sværhedsgrader", options: difficulties,
    selected: ["MEDIUM"], multiple: true, showDifficulty: true,
  }));
  const cards = page.match(/<label\b.*?<\/label>/g);
  assert.equal(cards.length, 5);
  cards.forEach((card, index) => {
    assert.match(card, /type="checkbox"/);
    assert.equal((card.match(/🪙/gu) ?? []).length, index + 1);
    assert.match(card, /class="[^"]*checkmark[^"]*"[^>]*><svg/);
    assert.equal(card.includes('checked=""'), index === 2);
  });
});

test("point mode cards retain their radio values and share the selected card badge", () => {
  const page = renderToStaticMarkup(createElement(Options, {
    name: "scoring-mode", label: "Pointmodel", options: scoringModes, selected: "CLASSIC",
  }));
  assert.match(page, /🐢<\/span> Stille og roligt/u);
  assert.match(page, /⚡<\/span> Tænk hurtigt!/u);
  assert.match(page, /type="radio"[^>]*checked=""[^>]*value="CLASSIC"/);
  assert.match(page, /type="radio"[^>]*value="SPEED_BONUS"/);
  assert.equal((page.match(/class="[^"]*checkmark[^"]*"/g) ?? []).length, 2);
});

test("category icons match the supplied names and unknown names use the default icon", async () => {
  const icons = {
    "90'erne": "90s", Bornholm: "bornholm", Danmark: "denmark", "Film og tv": "film-tv",
    Gaming: "gaming", Geografi: "geography", Historie: "history", Natur: "nature",
    Politik: "politics", Programmering: "programming", Sprog: "language", Teknologi: "technology",
    Underholdning: "entertainment", Videnskab: "science", Warcraft: "warcraft", "Ny kategori": "default",
  };
  for (const [name, filename] of Object.entries(icons)) {
    const icon = await vite.ssrLoadModule(`/src/assets/icons/${filename}.svg`);
    assert.equal(getCategoryIcon(name), icon.default);
  }
});

test("the join route still requests a room code", () => {
  const join = renderRoute("/deltag/spil");
  assert.match(join, /Rumkode/);
  assert.match(join, /Deltag i multiplayer/);
  assertBackLink(join, "/deltag");
  assert.doesNotMatch(join, /Antal spørgsmål/);
});

test("registered players see their account name in a closed profile menu with a logout action", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(QuizConfiguration, {
      user: { displayName: "Quizbruger" },
    })),
  );
  assert.match(page, /<details[^>]*><summary>.*?<span>Quizbruger<\/span>.*?<\/summary><div[^>]*><button type="button">Log af<\/button><\/div><\/details>/);
  assert.match(page, /<a[^>]*href="\/"[^>]*>.*?<span>Til forsiden<\/span><\/a>/);
  assert.doesNotMatch(page, /<details[^>]*\bopen\b|Logget på som|Dit spillernavn|id="username"|Test JWT/);
});

test("registered players can log out from the join route", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(JoinScreen, {
      user: { displayName: "Quizbruger" },
    })),
  );
  assert.match(page, /Logget på som: Quizbruger/);
  assert.match(page, /<button[^>]*type="button">Log af<\/button>/);
  assertBackLink(page, "/");
  assert.doesNotMatch(page, /Test JWT|id="username"/);
});

test("returning to a marked singleplayer route without a session shows the interruption", () => {
  const page = renderRoute("/opret/spil?aktiv=1");
  assert.match(page, /<h2>Quizzen er afbrudt<\/h2>/);
  assert.match(page, /role="alert"[^>]*>Quizzen blev afbrudt, da du forlod eller genindlæste siden\./);
  assert.match(page, />Til forsiden<\/button>/);
  assert.doesNotMatch(page, /Hvem spiller med\?/);
});

test("the singleplayer marker does not interrupt the multiplayer join route", () => {
  const page = renderRoute("/deltag/spil?aktiv=1");
  assert.match(page, /Rumkode/);
  assert.doesNotMatch(page, /Quizzen er afbrudt/);
});
