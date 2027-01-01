import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { rewriteLegacyHashRoute } from "../src/legacyHashRoute.js";
import { imageTooLarge, questionPayload } from "../src/admin/questions/questionDraft.js";
import { categoryLink, goalState, recentLink } from "../src/admin/overview/overviewData.js";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-routing-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: App, AppRoutes, ApplicationScreen } = await vite.ssrLoadModule("/src/App.jsx");
const { default: QuizConfiguration, Options, QuestionCountOptions } = await vite.ssrLoadModule("/src/quiz/setup/QuizConfiguration.jsx");
const { builtInCategoryIcons, getCategoryIcon } = await vite.ssrLoadModule("/src/theme/categoryIcons.js");
const { API_URL } = await vite.ssrLoadModule("/src/backendConfig.js");
const { difficulties } = await vite.ssrLoadModule("/src/quiz/quizSettings.js");
const { default: JoinScreen } = await vite.ssrLoadModule("/src/quiz/setup/JoinScreen.jsx");
const { LobbyWaitingRoom } = await vite.ssrLoadModule("/src/quiz/multiplayer/MultiplayerFlow.jsx");
const { readGame } = await vite.ssrLoadModule("/src/quiz/multiplayer/quizConnectionData.js");
const { default: Button } = await vite.ssrLoadModule("/src/components/Button.jsx");
const { default: QuestionBank } = await vite.ssrLoadModule("/src/admin/questions/QuestionBank.jsx");
const { default: QuestionBankTable, QuestionBankPagination } = await vite.ssrLoadModule("/src/admin/questions/QuestionBankTable.jsx");
const { default: QuestionTable, QuestionEditor } = await vite.ssrLoadModule("/src/admin/questions/QuestionTable.jsx");
const { themeAssets, teamColors } = await vite.ssrLoadModule("/src/theme/index.js");
const { ThemeContext } = await vite.ssrLoadModule("/src/theme/ThemeContext.js");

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

test("the quiz theme is scoped to the create and join routes", () => {
  for (const path of ["/opret", "/opret/spil", "/deltag/registrer", "/deltag/spil"]) {
    const page = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(ApplicationScreen)));
    assert.match(page, /class="screen-area quiz-flow [^"]+"/);
  }
  for (const path of ["/", "/min-profil", "/administration", "/administration/spoergsmaalsbank"]) {
    const page = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(ApplicationScreen)));
    assert.match(page, /class="screen-area"/);
    assert.doesNotMatch(page, /quiz-flow/);
  }
});

test("the question bank offers bulk status actions and cannot update an empty selection", () => {
  const bank = renderToStaticMarkup(createElement(QuestionBank, { categories: [], request() {} }));
  const buttons = [...bank.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(match => match[0]);
  for (const action of ["Aktivér", "Deaktivér", "Vælg alle 0 søgeresultater"]) {
    const button = buttons.find(value => value.endsWith(`${action}</button>`));
    assert.ok(button, action);
    assert.match(button, /^<button[^>]*disabled=""/);
  }
  assert.match(bank, /<input[^>]*aria-label="Vælg alle på denne side"[^>]*disabled=""/);
  assert.match(bank, /0 valgt/);
  assert.match(bank, /<p role="status"><\/p>/);
  assert.match(bank, /<button[^>]*aria-pressed="true"[^>]*>Alle<\/button>/);
  assert.match(bank, /<dialog[^>]*aria-labelledby="[^"]+"[^>]*aria-describedby="[^"]+"/);
  assert.doesNotMatch(bank, /<dialog[^>]*\bopen(?:=|\s|>)/);
  assert.match(bank, />Annullér<\/button><button[^>]*>Bekræft<\/button>/);
});

test("the question bank presents labelled filters with the existing search options", () => {
  const bank = renderToStaticMarkup(createElement(QuestionBank, {
    categories: [{ id: 1, name: "Historie" }], request() {},
  }));
  assert.match(bank, /role="group" aria-label="Filtre"/);
  assert.match(bank, /type="search" placeholder="Søg i spørgsmål"/);
  for (const label of ["Kategori", "Sværhedsgrad", "Billede"]) {
    assert.match(bank, new RegExp(`>${label}</span><svg[^>]*aria-hidden="true"`));
  }
  for (const option of ["Alle kategorier", "Historie", "Alle sværhedsgrader", "Alle billeder", "Med billede", "Uden billede"]) {
    assert.ok(bank.includes(`>${option}</option>`));
  }
  assert.match(bank, /title="Skift til ældste først"[^>]*>[^<]*<svg[^>]*>[\s\S]*?<\/svg>Nyeste først<\/button>/);
  assert.doesNotMatch(bank, /<option value="(?:newest|oldest)"/);
  assert.match(bank, /<\/svg>Nulstil filtre<\/button>/);
});

test("the bank shows correct answers, difficulty controls and expandable read-only details", () => {
  const rows = [
    { questionId: 7, question: "Hvad er Danmarks hovedstad?", category: "Geografi", difficulty: "VERY_EASY", active: true,
      correctAnswer: "København", incorrectAnswers: ["Oslo", "Stockholm", "Helsinki"], imagePath: "/questions/images/test-image" },
    { questionId: 11, question: "Næste spørgsmål", category: "Historie", difficulty: "VERY_HARD", active: false,
      correctAnswer: "Det rigtige svar", incorrectAnswers: ["Skjult forkert svar"] },
  ];
  const table = renderToStaticMarkup(createElement(QuestionBankTable, { rows, selectedRows: [rows[0]], editing: null,
    expanded: 7, stepping: [], selectionDisabled: false, loading: false, onSelectAll() {}, onSelectRow() {} }));
  assert.match(table, /aria-label="Vælg alle på denne side" aria-checked="mixed"/);
  assert.match(table, /aria-expanded="true" aria-controls="question-details-7"/);
  assert.match(table, /aria-expanded="false"/);
  assert.match(table, /<tr id="question-details-7"><td colSpan="6"|<tr id="question-details-7"><td colspan="6"/);
  for (const answer of ["København", "Oslo", "Stockholm", "Helsinki"]) assert.ok(table.includes(answer));
  assert.doesNotMatch(table, /Skjult forkert svar|<form/);
  assert.match(table, /src="[^"]*\/questions\/images\/test-image"[^>]*alt="Billede til spørgsmålet"/);
  assert.match(table, /role="switch" aria-checked="true"[^>]*aria-label="Aktiv status for spørgsmål 7"/);
  assert.match(table, /role="switch" aria-checked="false"/);
  assert.doesNotMatch(table, /role="switch"[^>]*aria-haspopup/);
  assert.match(table, /aria-label="Redigér spørgsmål 7" aria-expanded="false"/);
  assert.ok(table.indexOf('aria-label="Hæv sværhedsgrad"') < table.indexOf('aria-label="Sænk sværhedsgrad"'));
  assert.match(table, /aria-label="Sænk sværhedsgrad" disabled=""/);
  assert.match(table, /aria-label="Hæv sværhedsgrad" disabled=""/);
});

test("the question bank pagination provides numbered navigation and the supported page sizes", () => {
  const pagination = renderToStaticMarkup(createElement(QuestionBankPagination, {
    page: 10, lastPage: 30, pageSize: "25", matches: 749, disabled: false, onPageChange() {}, onPageSizeChange() {},
  }));
  assert.match(pagination, /226–250 af 749 spørgsmål/);
  for (const page of [1, 9, 10, 11, 30]) assert.ok(pagination.includes(`aria-label="Side ${page}"`));
  assert.match(pagination, /aria-label="Side 10" aria-current="page"/);
  for (const size of [25, 50, 100]) assert.ok(pagination.includes(`${size} pr. side`));
});

test("the question creation form requires one of five difficulty radio choices", () => {
  const form = renderToStaticMarkup(createElement(QuestionEditor, { categories: [], create: true }));
  const radios = (form.match(/<input[^>]*type="radio"[^>]*>/g) ?? []).filter(radio => radio.includes('name="difficulty"'));
  assert.equal(radios.length, difficulties.length);
  for (const [index, radio] of radios.entries()) {
    assert.match(radio, /name="difficulty"/);
    assert.match(radio, /required=""/);
    assert.ok(radio.includes(`value="${difficulties[index].value}"`));
    assert.doesNotMatch(radio, /checked=""/);
  }
});

test("the creation form offers four editable answers and one correct-answer radio group", () => {
  const form = renderToStaticMarkup(createElement(QuestionEditor, { categories: [], create: true }));
  const answers = form.match(/<input[^>]*type="text"[^>]*aria-label="Svarmulighed \d"[^>]*>/g) ?? [];
  const radios = (form.match(/<input[^>]*type="radio"[^>]*>/g) ?? []).filter(radio => radio.includes('name="correctAnswer"'));
  assert.equal(answers.length, 4);
  assert.equal(radios.length, 4);
  assert.equal(radios.filter(radio => radio.includes('checked=""')).length, 1);
  for (const [index, radio] of radios.entries()) {
    assert.ok(radio.includes(`aria-label="Markér svar ${index + 1} som korrekt"`));
    assert.match(radio, /required=""/);
    assert.match(answers[index], /required=""/);
    assert.ok(answers[index].includes(`placeholder="Skriv svar ${index + 1}"`));
  }
  assert.match(form, /Skriv svarene, og markér det korrekte med cirklen\./);
  assert.match(form, /accept="image\/png,image\/jpeg,image\/webp"/);
  assert.match(form, />Tilføj billede</);
  assert.match(form, /<button[^>]*type="submit"[^>]*>.*?<\/svg>Gem spørgsmål<\/button>/);
  assert.match(form, /<button[^>]*type="submit"[^>]*value="next"[^>]*>.*?<\/svg>Gem og opret næste<\/button>/);
});

test("manual image selection allows the exact limit for each format and rejects one byte more", () => {
  for (const [type, mib] of [["image/webp", 2], ["image/png", 15], ["image/jpeg", 15]]) {
    const size = mib * 1024 * 1024;
    assert.equal(imageTooLarge({ type, size }), false);
    assert.equal(imageTooLarge({ type, size: size + 1 }), true);
  }
  assert.equal(imageTooLarge({ type: "image/webp", size: 15 * 1024 * 1024 }, true), false);
});

test("the selected answer is converted to the existing API format without rearranging the editor's inputs", () => {
  const answers = ["Isfugl", "Biæder", "Spætmejse", "Dompap"];
  for (let correctIndex = 0; correctIndex < answers.length; correctIndex++) {
    const draft = { categoryId: "5", difficulty: "MEDIUM", question: "Hvilken fugl ses på billedet?", answers, correctIndex, image: null };
    assert.deepEqual(questionPayload(draft), {
      categoryId: 5, difficulty: "MEDIUM", question: draft.question,
      correctAnswer: answers[correctIndex], incorrectAnswers: answers.filter((_, index) => index !== correctIndex), image: null,
    });
    assert.deepEqual(draft.answers, ["Isfugl", "Biæder", "Spætmejse", "Dompap"]);
  }
  const imported = questionPayload({ categoryId: "", answers, correctIndex: 0 }, "Natur og dyr");
  assert.deepEqual(imported, { category: "Natur og dyr", correctAnswer: "Isfugl", incorrectAnswers: answers.slice(1) });
});

test("a creation form with an image displays its preview and image controls, while existing editors retain their fields", () => {
  const question = { categoryId: 5, category: "Natur og dyr", difficulty: "MEDIUM", question: "Hvilken fugl ses på billedet?",
    correctAnswer: "Isfugl", incorrectAnswers: ["Biæder", "Spætmejse", "Dompap"], imagePath: "/questions/images/test-image" };
  const props = { question, categories: [{ id: 5, name: "Natur og dyr" }] };
  const form = renderToStaticMarkup(createElement(QuestionEditor, { ...props, create: true }));
  assert.match(form, /src="[^"]*\/questions\/images\/test-image"[^>]*alt="Forhåndsvisning af spørgsmålsbillede"/);
  assert.match(form, /<\/svg>Skift billede<\/button>/);
  assert.match(form, /<\/svg>Fjern<\/button>/);
  const selectedDifficulty = (form.match(/<input[^>]*type="radio"[^>]*>/g) ?? []).find(radio => radio.includes('name="difficulty"') && radio.includes('checked=""'));
  assert.ok(selectedDifficulty?.includes('value="MEDIUM"'));
  const editor = renderToStaticMarkup(createElement(QuestionEditor, { ...props, local: true }));
  assert.match(editor, /<form[^>]*novalidate=""/i);
  assert.match(editor, /Korrekt svar<input[^>]*value="Isfugl"/);
  assert.match(editor, /Forkert svar 1<input[^>]*value="Biæder"/);
  assert.match(editor, />Gør korrekt<\/button>/);
  assert.match(editor, />Anvend rettelse<\/button>/);
  assert.doesNotMatch(editor, /Gem og opret næste/);
});

test("the shared question table places accessible selection controls beside each ID", () => {
  const rows = [{ questionId: 7, question: "Første spørgsmål" }, { questionId: 11, question: "Andet spørgsmål" }];
  const table = renderToStaticMarkup(createElement(QuestionTable, {
    rows,
    selectionHeader: createElement("button", { type: "button" }, "Vælg alle"),
    selection: row => createElement("input", { type: "checkbox", "aria-label": `Markér spørgsmål ${row.questionId}`, checked: row.questionId === 7, readOnly: true }),
    difficulty: () => null,
    actions: () => null,
  }));
  assert.match(table, /<th scope="col"><button type="button">Vælg alle<\/button><\/th><th[^>]*>Id<\/th>/);
  assert.match(table, /aria-label="Markér spørgsmål 7"[^>]*checked=""[^>]*\/><\/td><td[^>]*>7<\/td>/);
  assert.match(table, /aria-label="Markér spørgsmål 11"[^>]*\/><\/td><td[^>]*>11<\/td>/);
  assert.doesNotMatch(table, /aria-label="Markér spørgsmål 11"[^>]*checked/);
});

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
  assert.doesNotMatch(page, /Spil som gæst|Log ind/);
});

test("registration asks for the display name and password confirmation", () => {
  const registration = renderRoute("/deltag/registrer");
  assert.match(registration, /name="email"/);
  assert.match(registration, /name="displayName"/);
  assert.match(registration, /<input[^>]*id="display-name"[^>]*maxLength="15"/i);
  assert.match(registration, />0\/15<\/span>/);
  assert.match(registration, /placeholder="Skriv dit navn her"/);
  assert.match(registration, /name="passwordConfirmation"/);
  assert.doesNotMatch(renderRoute("/deltag/log-ind"), /name="displayName"|name="passwordConfirmation"/);
});

test("the home page links to both quiz flows", () => {
  const page = renderRoute("/");
  assert.match(page, /<h1[^>]*><img[^>]*alt="BornQuiz"[^>]*\/><\/h1>/);
  assert.match(page, /href="\/opret"[^>]*>.*?Ny quiz<\/span><\/span><\/a>/);
  assert.match(page, /href="\/deltag"[^>]*>.*?Deltag<\/span><\/span><\/a>/);
  assert.doesNotMatch(page, /create-hint|join-hint/);
  assert.match(page, /<picture><source media="\(min-aspect-ratio: 1\/1\)"[^>]*Arkadehavnen-desktop\.webp/);
  assert.match(page, /arkadehavnen-mobil\.webp/);
  assert.doesNotMatch(page, /aria-label="Konto"/);
  assert.match(page, /aria-label="Skift til nat"[^>]*><img[^>]*havblik-dag\.svg/);
});

test("the home page offers a labelled help dialog with four illustrated sections", () => {
  const page = renderRoute("/");
  assert.match(page, /aria-haspopup="dialog".*?arcade\/question\.svg.*?>Sådan spiller du<\/span>/);
  const dialog = page.match(/<dialog\b.*?<\/dialog>/)[0];
  assert.doesNotMatch(dialog, /<dialog[^>]*\bopen\b/);
  assert.match(dialog, /aria-labelledby="how-to-play-title".*<h2 id="how-to-play-title">Sådan spiller du<\/h2>/);
  assert.deepEqual([...dialog.matchAll(/<h3>(.*?)<\/h3>/g)].map(match => match[1]),
    ["Ny quiz", "Deltag", "Hvorfor logge ind?", "Hvordan får jeg point?"]);
  assert.deepEqual([...dialog.matchAll(/arcade\/(\w+)\.svg/g)].map(match => match[1]),
    ["close", "create", "join", "login", "trophy"]);
  assert.match(dialog, /aria-label="Luk"/);
  assert.match(dialog, />Luk<\/span>/);
});

test("Nattehavnen uses its own responsive artwork and the night Havblik switch for guests and administrators", () => {
  const night = (path, session) => renderToStaticMarkup(createElement(ThemeContext.Provider,
    { value: { themeName: "nattehavnen", toggleTheme() {} } },
    createElement(MemoryRouter, { initialEntries: [path] }, createElement(AppRoutes, { session }))));
  const guest = night("/");
  assert.match(guest, /<picture><source media="\(min-aspect-ratio: 1\/1\)"[^>]*Nattehavnen-4K\.webp/);
  assert.match(guest, /nattehavnen-mobil\.webp/);
  assert.match(guest, /aria-label="Skift til dag"[^>]*><img[^>]*havblik-nat\.svg/);
  assert.doesNotMatch(guest, /Arkadehavnen-desktop\.webp|arkadehavnen-mobil\.webp/);
  const session = { user: { displayName: "Administrator", role: "ADMIN", createdAt: "2026-01-01" } };
  const admin = night("/", session);
  assert.ok(admin.indexOf('aria-label="Skift til dag"') < admin.indexOf('aria-label="Administration"'));
  assert.match(night("/min-profil", session), /nattehavnen-mobil\.webp/);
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
  assert.match(profile, /<input[^>]*id="display-name"[^>]*aria-label="Visningsnavn"[^>]*value="Æble Ø"/);
  assert.match(profile, /<input[^>]*id="display-name"[^>]*maxLength="15"/i);
  assert.match(profile, /id="profile-name-count"[^>]*>6\/15<\/span>/);
  assert.match(profile, /placeholder="Skriv dit navn her"/);
  assert.match(profile, /<input[^>]*id="display-name"[^>]*\/><img[^>]*arcade\/edit\.svg[^>]*alt=""[^>]*\/><\/h1>/);
  assert.doesNotMatch(profile, /Gem ændringer|<button[^>]*type="submit"/);
  assert.ok(profile.indexOf('aria-label="Vælg avatar"') < profile.indexOf('aria-label="Visningsnavn"'));
  assert.ok(profile.indexOf('aria-label="Visningsnavn"') < profile.indexOf('aria-label="Kontooplysninger"'));
  assert.doesNotMatch(profile, />Kontooplysninger<\/h2>/);
  assert.doesNotMatch(profile, /Gemt|Loginmetode|Kaldenavn/);
  assert.match(profile, /Mail<\/dt>/);
  assert.match(profile, /spiller@example\.test/);
  assert.match(profile, /1\. januar 2026/);
  assert.doesNotMatch(profile, /E-mail og adgangskode/);
  assert.match(profile, /Log af/);
  assert.match(profile, /Slet konto permanent/);
  assert.match(profile, /href="\/"[^>]*><img[^>]*arcade\/back\.svg[^>]*\/><span>Tilbage<\/span><\/a>/);
  assert.ok(profile.indexOf('href="/"') < profile.indexOf('aria-label="Vælg avatar"'));
  assert.match(profile, /arcade\/mail\.svg/);
  assert.match(profile, /arcade\/calendar\.svg/);
  assert.match(profile, /arcade\/plus\.svg/);
  const withAvatar = renderRoute("/min-profil", { user: { ...session.user, avatarId: "avatar-12" } });
  assert.match(withAvatar, /arcade\/refresh\.svg/);
  assert.match(withAvatar, /arcade\/edit\.svg/);
  const blankName = renderRoute("/min-profil", { user: { ...session.user, displayName: "   " } });
  assert.match(blankName, /<button[^>]*disabled=""[^>]*><img[^>]*arcade\/back\.svg[^>]*\/><span>Tilbage<\/span><\/button>/);
  assert.doesNotMatch(blankName, /href="\/"/);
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
  const home = renderRoute("/", admin);
  const administrationLink = home.match(/<a[^>]*href="\/administration"[^>]*>.*?<\/a>/)?.[0] ?? "";
  assert.match(administrationLink, /aria-label="Administration"/);
  assert.match(administrationLink, /><img[^>]*arcade\/settings\.svg[^>]*\/><\/a>$/);
  const administration = renderRoute("/administration", admin);
  assert.match(administration, /Opret spørgsmål/);
  assert.match(administration, /Importér spørgsmål/);
  assert.match(administration, /Spørgsmålsbank/);
});

test("each administration route has the shared menu, its active link and the correct content", () => {
  const admin = { user: { id: 2, displayName: "Anne Test", role: "ADMIN", avatarId: "avatar-12" }, token: "test" };
  const regular = { user: { id: 1, displayName: "Spiller", role: "USER" }, token: "test" };
  const pages = [
    ["/administration/overblik", "Overblik", /Aktive spørgsmål/],
    ["/administration", "Opret spørgsmål", /Gem og opret næste/],
    ["/administration/spoergsmaalsbank", "Spørgsmålsbank", /Nulstil filtre/],
    ["/administration/import", "Importér spørgsmål", /Træk og slip en JSON-fil/],
    ["/administration/kategorier", "Kategorier", /Kategorinavn/],
  ];
  for (const [path, title, content] of pages) {
    const page = renderRoute(path, admin);
    assert.ok(page.includes(`<h1>${title}</h1>`));
    assert.match(page, content);
    const navigation = page.match(/<nav[^>]*aria-label="Administration"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
    assert.deepEqual([...navigation.matchAll(/href="([^"]+)"/g)].map(match => match[1]), pages.map(([url]) => url));
    const active = [...navigation.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)];
    assert.equal(active.length, 1);
    assert.ok(active[0][0].includes(`href="${path}"`));
    assert.match(page, /\/icons\/app-icon-192\.png/);
    assert.match(page, /avatar-12\.webp/);
    assert.match(page, /Anne Test/);
    assert.match(page, /<span>Administrator<\/span>/);
    assert.match(page, /<a\b[^>]*aria-label="Min profil, Anne Test"[^>]*href="\/min-profil"[^>]*>[\s\S]*?Anne Test[\s\S]*?Administrator[\s\S]*?<\/a>/);
    assert.match(page, /href="\/"[^>]*>[\s\S]*?Til forsiden/);
    assert.doesNotMatch(renderRoute(path, regular), /aria-label="Administration"/);
    assert.doesNotMatch(renderRoute(path), /aria-label="Administration"/);
  }
  const withTrailingSlash = renderRoute("/administration/spoergsmaalsbank/", admin);
  assert.match(withTrailingSlash, /<h1>Spørgsmålsbank<\/h1>/);
  assert.match(withTrailingSlash, /<a\b[^>]*aria-current="page"[^>]*href="\/administration\/spoergsmaalsbank"/);
});

test("overview targets the active category and difficulty, and recent questions open with their stable ID", () => {
  assert.equal(goalState(0, 10), "empty");
  assert.equal(goalState(9, 10), "below");
  assert.equal(goalState(10, 10), "met");
  assert.equal(goalState(11, 10), "met");
  assert.equal(categoryLink(7, "HARD"), "/administration/spoergsmaalsbank?categoryId=7&difficulty=HARD&active=true");
  const recent = new URL(recentLink({ questionId: 12, categoryId: 7, question: "Hvad er Rønne?" }), "https://example.test");
  assert.equal(recent.searchParams.get("questionId"), "12");
  assert.equal(recent.searchParams.get("q"), "Hvad er Rønne?");
  const admin = { user: { id: 2, displayName: "Administrator", role: "ADMIN" }, token: "test" };
  const bank = renderRoute(categoryLink(7, "HARD"), admin);
  assert.match(bank, /aria-pressed="true"[^>]*>Aktive<\/button>/);
  assert.match(bank, /<option value="HARD" selected="">Svær<\/option>/);
  const overview = renderRoute("/administration/overblik", admin);
  assert.match(overview, /data-admin-page="overview"/);
  assert.match(overview, /Indlæser overblik/);
  assert.match(overview, /questions\.png/);
});

test("the JSON import displays a Danish file picker with the existing accepted file types", () => {
  const admin = { user: { id: 2, displayName: "Administrator", role: "ADMIN" }, token: "test" };
  const page = renderRoute("/administration/import", admin);
  assert.match(page, /data-admin-page="question-import"/);
  assert.match(page, />Vælg JSON-fil<\/span>/);
  assert.match(page, /<input[^>]*aria-label="Vælg JSON-fil"[^>]*type="file"[^>]*accept="\.json,application\/json"/);
  assert.match(page, /download="bornquiz-skabelon\.json"/);
  assert.match(page, /Hent JSON-skabelon/);
  assert.doesNotMatch(page, /aria-label="Forhåndsvisning"|Importér \d+ spørgsmål|Kontrollér igen/);
  assert.doesNotMatch(renderRoute("/administration", admin), /Hent JSON-skabelon/);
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
    const heading = action === "opret" ? "NY QUIZ" : "DELTAG";
    assert.ok(page.includes(`<h1>${heading}</h1>`));
    assert.match(page, /aria-label="Tilbage"[^>]*>.*>Tilbage<\/span><\/span><\/a>/);
    assert.match(page, new RegExp(`href="/${action}/spil"[^>]*>(?:(?!</a>).)*>Spil som gæst</span></span></a>`));
    assert.match(page, new RegExp(`href="/${action}/log-ind"[^>]*>(?:(?!</a>).)*>Log ind</span></span></a>`));
    assert.match(page, new RegExp(`href="/${action}/registrer"[^>]*>(?:(?!</a>).)*>Opret bruger</span></span></a>`));
    assert.match(page, />Log ind<.*>Spil som gæst<.*>eller<.*>Opret bruger</);
    assert.match(page, new RegExp(`href="/${action}/spil"[^>]*><span[^>]*><span[^>]*>Spil som gæst</span>`));
    if (vite.config.env.VITE_GOOGLE_CLIENT_ID) {
      assert.match(page, /googleButtonContent.*>Log ind</);
    }
    assertBackLink(page, "/");

    for (const accountPath of ["log-ind", "registrer"]) {
      assertBackLink(renderRoute(`/${action}/${accountPath}`), `/${action}`);
    }
  });
}

test("the create route offers solo, free-for-all and team play without a next button", () => {
  const create = renderRoute("/opret/spil");
  assert.match(create, /Trin <span[^>]*>1\/4<\/span>/);
  assert.match(create, /Hvem spiller med\?/);
  assert.equal((create.match(/<button[^>]*class="[^"]*modeCard[^"]*"/g) ?? []).length, 3);
  assert.doesNotMatch(create, /data-selected=/);
  assert.match(create, /<img[^>]*singleplayer\.svg[^>]*\/><span[^>]*>Bare mig<\/span><\/span><\/button>/);
  assert.match(create, /<img[^>]*group\.svg[^>]*\/><span[^>]*>Vi er flere<span[^>]*>Alle mod alle<\/span>/);
  assert.match(create, /<img[^>]*group\.svg[^>]*\/><span[^>]*>Vi er flere<span[^>]*>Hold<\/span>/);
  assert.match(create, /<a[^>]*href="\/"[^>]*>.*?<span[^>]*>Tilbage<\/span><\/span><\/a>/);
  assert.match(create, /<form[^>]*>.*class="[^"]*navigation[^"]*"><a[^>]*href="\/"/);
  assert.doesNotMatch(create, /type="(?:radio|submit)"|Næste|Dit spillernavn|Antal spørgsmål|Log af|Rumkode/);
});

test("replay configuration starts on the multiplayer choices in step two", () => {
  const page = renderToStaticMarkup(createElement(QuizConfiguration, { replay: true, onLeave() {} }));
  assert.match(page, /Trin <span[^>]*>2\/4<\/span>/);
  assert.match(page, /Hvor quizsulten er du\?/);
  assert.doesNotMatch(page, /scoring-mode|Pointmodel|tidsbonus|team-count|Antal hold|Deltag med rumkode/);
  assert.match(page, /role="status">Henter quizindstillinger…/);
  assert.doesNotMatch(page, /name="question-count"/);
  assert.match(page, /type="submit" disabled[^>]*>.*?>Næste<\/span>/);
  assert.match(page, /Forlad rum/);
  assert.doesNotMatch(page, /Hvem spiller med|Vi er flere|Dit spillernavn|aria-label="Tilbage"/);
});

test("question counts follow the server's choices and preserve the selected count", () => {
  for (const questionCounts of [[5, 10, 15, 20, 30, 50], [10, 25]]) {
    const page = renderToStaticMarkup(createElement(QuestionCountOptions, {
      options: { questionCounts }, selected: 10,
    }));
    assert.match(page, /Antal spørgsmål/);
    const choices = page.match(/<input[^>]*name="question-count"[^>]*>/g);
    assert.deepEqual(choices.map(input => Number(input.match(/value="(\d+)"/)[1])), questionCounts);
    assert.equal(choices.filter(input => input.includes('checked=""')).length, 1);
    assert.match(page, /checked=""[^>]*value="10"/);
  }
});

test("loading quiz options can be retried without submitting the form", () => {
  const page = renderToStaticMarkup(createElement(QuestionCountOptions, { options: "error", onRetry() {} }));
  assert.match(page, /role="alert">Quizindstillingerne kunne ikke hentes\./);
  assert.match(page, /<button[^>]*type="button"[^>]*>.*>Prøv igen<\/span>/);
  assert.doesNotMatch(page, /name="question-count"/);
});

test("the lobby uses the server's team count and lists all 16 players for either multiplayer mode", () => {
  const participants = Array.from({ length: 16 }, (_, index) => "Spiller " + (index + 1));
  for (const teamCount of [undefined, 2, 8]) {
    const lobby = readGame("LOBBY", { participants, canStart: true, teamCount,
      teamNames: Array.from({ length: teamCount }, (_, index) => "Hold " + (index + 1)),
      participantIds: Object.fromEntries(participants.map((name, i) => [name, i + 1])),
    });
    const page = renderToStaticMarkup(createElement(LobbyWaitingRoom, {
      ...lobby, roomCode: "0123", numberOfQuestions: 5, isHost: false,
    }));
    assert.match(page, /Deltagere \(16\)/);
    assert.equal((page.match(/<li\b/g) ?? []).length, 16);
    assert.ok(page.includes(teamCount ? `5 spørgsmål · ${teamCount} hold` : "5 spørgsmål</span>"));
    assert.doesNotMatch(page, /team-count|Start quiz|Holdnavne|Hold [1-8]|<select|Fordel spillere/);
  }
});

test("team lobbies need a name per team and one unique ID per player", () => {
  const room = { participants: ["Ida", "Bo"], canStart: true };
  assert.equal(readGame("LOBBY", room).canStart, true);
  const teams = { ...room, teamCount: 2, teamNames: ["Hold 1", "Hold 2"] };
  for (const participantIds of [undefined, { Ida: 1 }, { Ida: 1, Bo: 1 }, { Ida: 1, Bo: 0 }]) {
    assert.throws(() => readGame("LOBBY", { ...teams, participantIds }), /Invalid team lobby/);
  }
  assert.throws(() => readGame("LOBBY", {
    ...teams, participantIds: { Ida: 1, Bo: 2 }, teamNames: ["Hold 1"],
  }), /Invalid team lobby/);
});

const disabledStart = /<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*>Start quiz<\/span>/;

test("the host can edit eight team names and assign all 16 players including themselves", () => {
  const participants = Array.from({ length: 16 }, (_, i) => `Spiller ${i + 1}`);
  const lobby = readGame("LOBBY", {
    participants, canStart: true, teamCount: 8,
    teamNames: Array.from({ length: 8 }, (_, i) => `Hold ${i + 1}`),
    participantIds: Object.fromEntries(participants.map((name, i) => [name, i + 41])),
  });
  const page = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...lobby, isHost: true }));
  assert.equal(new Set(teamColors).size, 8);
  for (const color of teamColors) assert.ok(page.includes(color));
  assert.equal((page.match(/<input aria-label="Navn på hold /g) ?? []).length, 8);
  assert.equal((page.match(/<select aria-label="Hold for Spiller /g) ?? []).length, 16);
  assert.equal((page.match(/<option value="8">Hold 8<\/option>/g) ?? []).length, 16);
  assert.equal((page.match(/selected="">Vælg hold<\/option>/g) ?? []).length, 16);
  assert.match(page, /Hold for Spiller 1"/);
  assert.match(page, disabledStart);
});

test("replay uses suggested teams by ID and waits for a valid setup and server approval", () => {
  const lobby = readGame("LOBBY", {
    participants: ["Ida", "Bo", "Liv"], pendingNames: ["Liv"], canStart: true,
    teamCount: 2, teamNames: ["Nord", "Syd"], participantIds: { Ida: 51, Bo: 54, Liv: 52 },
  });
  const render = overrides => renderToStaticMarkup(createElement(LobbyWaitingRoom, {
    ...lobby, isHost: true, previousTeams: { 51: 2, 54: 1 }, ...overrides,
  }));
  const ready = render();
  const selected = [...ready.matchAll(/selected="">([^<]*)<\/option>/g)].map(match => match[1]);
  assert.deepEqual(selected, ["Syd", "Nord"]);
  assert.doesNotMatch(ready, /Hold for Liv/);
  assert.match(ready, /Afventer svar/);
  assert.match(ready, /Start quiz/);
  assert.doesNotMatch(ready, disabledStart);
  assert.match(render({ teamNames: ["Nord", " nord "] }), disabledStart);
  assert.match(render({ pendingNames: [] }), disabledStart);
  assert.match(render({ disconnectedNames: ["Peter"] }), disabledStart);
  assert.match(render({ canStart: false }), disabledStart);
});

test("difficulty cards retain checkboxes and show five filled or empty coin slots", () => {
  const page = renderToStaticMarkup(createElement(Options, {
    name: "difficulty", label: "Sværhedsgrader", options: difficulties,
    selected: ["MEDIUM"], multiple: true, showDifficulty: true,
  }));
  const cards = page.match(/<label\b.*?<\/label>/g);
  assert.equal(cards.length, 5);
  cards.forEach((card, index) => {
    assert.match(card, /type="checkbox"/);
    assert.equal((card.match(/<img[^>]*coin-active\.svg[^>]*\/>/g) ?? []).length, index + 1);
    assert.equal((card.match(/<img[^>]*coin-inactive\.svg[^>]*\/>/g) ?? []).length, 4 - index);
    assert.match(card, /class="[^"]*checkmark[^"]*"[^>]*><img[^>]*correct\.svg/);
    assert.equal(card.includes('checked=""'), index === 2);
  });
});

test("disabled question order keeps both choices and the selected value visible", () => {
  const page = renderToStaticMarkup(createElement(Options, {
    name: "question-order", label: "Spørgsmålsrækkefølge", disabled: true,
    options: [{ value: "ASCENDING", label: "Tiltagende\nsværhedsgrad" }, { value: "RANDOM", label: "Tilfældig\nsværhedsgrad" }],
    selected: "ASCENDING",
  }));
  assert.match(page, /<fieldset[^>]*disabled=""/);
  assert.match(page, /value="ASCENDING"/);
  assert.match(page, /value="RANDOM"/);
  assert.match(page, /checked=""[^>]*value="ASCENDING"/);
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
    assert.equal(themeAssets.categoryIcon(name), icon.default);
  }
});

test("the category icon library retains built-in icons after renaming and serves uploaded icons", () => {
  assert.equal(builtInCategoryIcons.length, 16);
  assert.equal(new Set(builtInCategoryIcons.map(icon => icon.iconKey)).size, 16);
  for (const { name, iconKey } of builtInCategoryIcons) {
    assert.equal(getCategoryIcon("Omdøbt kategori", iconKey), getCategoryIcon(name));
  }
  assert.equal(getCategoryIcon("Natur", "default"), getCategoryIcon("Ukendt"));
  assert.equal(getCategoryIcon("Natur", "../test.png"), getCategoryIcon("Natur"));

  const uploaded = "0788574a-bc20-4dd1-9c2a-6370dbdf7849";
  const iconUrl = `${API_URL}/categories/icons/${uploaded}`;
  assert.equal(getCategoryIcon("Geografi", uploaded), iconUrl);
  const markup = renderToStaticMarkup(createElement(Options, {
    name: "category", label: "Kategorier", multiple: true, selected: [],
    options: [{ value: 1, label: "Geografi", category: "Geografi", categoryIconKey: uploaded }],
  }));
  assert.ok(markup.includes(`src="${iconUrl}"`));
});

test("the guest join route requests four digits in one room code input", () => {
  const join = renderRoute("/deltag/spil");
  assert.match(join, /<form[^>]*novalidate/i);
  assert.doesNotMatch(join, /id="(?:username|room-code)(?:-avatar)?-error"/);
  assert.match(join, /aria-label="Vælg avatar"[^>]*><span[^>]*><svg[^>]*aria-hidden="true"[^]*?plus\.svg/);
  assert.match(join, /<label for="room-code">Rumkode<\/label>/);
  assert.match(join, /<input id="room-code" type="text" inputMode="numeric" pattern="\[0-9\]\{4\}" required/i);
  assert.equal((join.match(/data-current=/g) ?? []).length, 4);
  assert.equal((join.match(/id="room-code"/g) ?? []).length, 1);
  assert.match(join, /<button[^>]*type="submit" aria-disabled="true"[^>]*>.*?>Deltag<\/span><\/span><\/button>/);
  assert.match(join, /<button[^>]*type="button"[^>]*aria-haspopup="dialog"[^>]*>(?:(?!<\/button>).)*>Vis kategorier<\/span>/);
  assert.ok(join.indexOf("Vis kategorier") < join.indexOf('type="submit"'));
  assert.match(join, /<input[^>]*id="username"[^>]*maxLength="15"/i);
  assert.match(join, /<input[^>]*id="username"[^>]*required/);
  assert.match(join, />0\/15<\/span>/);
  assert.doesNotMatch(join, /Spillernavnet skal være mellem/);
  assertBackLink(join, "/deltag");
  assert.match(join, /<a[^>]*href="\/deltag"[^>]*>.*?<span[^>]*>Tilbage<\/span><\/span><\/a>/);
  assert.doesNotMatch(join, /Antal spørgsmål/);
});

test("registered players can configure a quiz without a profile menu or logout action", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(QuizConfiguration, {
      user: { displayName: "Quizbruger" },
    })),
  );
  assert.match(page, /<a[^>]*href="\/"[^>]*>.*?<span[^>]*>Tilbage<\/span><\/span><\/a>/);
  assert.doesNotMatch(page, /<details|Quizbruger|Log af|Logget på som|Dit spillernavn|id="username"|Test JWT/);
});

test("guests and accounts enter room codes through the separate join route", () => {
  for (const session of [null, { user: { displayName: "Ida" } }]) {
    const create = renderRoute("/opret/spil", session);
    assert.doesNotMatch(create, /Deltag med rumkode|href="\/deltag|id="room-code"/);
    const join = renderRoute("/deltag/spil", session);
    assert.match(join, /id="room-code"/);
    assertBackLink(join, session ? "/" : "/deltag");
  }
});

test("the guest join screen puts the name label beside the avatar and above the input", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(JoinScreen)),
  );
  assert.match(page, /<h2>Deltag i quiz<\/h2>/);
  assert.match(page, /<\/dialog><div[^>]*><label for="username">Dit navn<img[^>]*alt=""[^>]*><\/label><input id="username"/);
});

test("registered players can log out from the join route", () => {
  const page = renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(JoinScreen, {
      user: { displayName: "Quizbruger" },
    })),
  );
  assert.match(page, /Logget på som: Quizbruger/);
  assert.doesNotMatch(page, /id="room-code-error"/);
  assert.match(page, /<button[^>]*type="submit" aria-disabled="true"[^>]*>.*?>Deltag i multiplayer<\/span>/);
  assert.match(page, /<button[^>]*type="button"[^>]*aria-haspopup="dialog"[^>]*>(?:(?!<\/button>).)*>Vis kategorier<\/span>/);
  assert.match(page, /<button[^>]*type="button">(?:(?!<\/button>).)*>Log af<\/span><\/span><\/button>/);
  assertBackLink(page, "/");
  assert.doesNotMatch(page, /Test JWT|id="username"/);
});

test("returning to a marked singleplayer route without a session shows the interruption", () => {
  const page = renderRoute("/opret/spil?aktiv=1");
  assert.match(page, /<h2>Quizzen er afbrudt<\/h2>/);
  assert.match(page, /role="alert"[^>]*>Quizzen blev afbrudt, da du forlod eller genindlæste siden\./);
  assert.match(page, />Til forsiden<\/span><\/span><\/button>/);
  assert.doesNotMatch(page, /Hvem spiller med\?/);
});

test("the singleplayer marker does not interrupt the multiplayer join route", () => {
  const page = renderRoute("/deltag/spil?aktiv=1");
  assert.match(page, /Rumkode/);
  assert.doesNotMatch(page, /Quizzen er afbrudt/);
});
