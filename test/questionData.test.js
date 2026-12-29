import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-question-data-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { postQuiz, requestQuiz, requestCategories, requestQuizOptions, isFeedback, applyMultiplayerError } =
  await vite.ssrLoadModule("/src/components/quizData.js");
const { expiresSoon, refreshAuthSession, restoreSession } = await vite.ssrLoadModule("/src/auth.js");
const { isRound, readRoundTiming } = await vite.ssrLoadModule("/src/components/questionData.js");
const { createConnectionTimer } = await vite.ssrLoadModule("/src/components/useQuizConnection.js");
const { default: QuizInterrupted } = await vite.ssrLoadModule("/src/components/QuizInterrupted.jsx");
const { default: QuestionScreen } = await vite.ssrLoadModule("/src/components/QuestionScreen.jsx");

const question = {
  id: 17,
  text: "Hovedstaden i Italien",
  difficulty: "MEDIUM",
  basePoints: 3,
  answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Oslo" }],
};
const round = { question, progress: { current: 2, total: 5 } };
const feedback = { correct: true, correctAnswerId: 1, pointsEarned: 3, totalScore: 3, timedOut: false, finished: false };
const answerOptions = {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Quiz-Token": "test-participant" },
  body: JSON.stringify({ answerId: 1 }),
};

test("idle connections stay ready until a check actually goes unanswered", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let checks = 0;
  let retries = 0;
  const timer = createConnectionTimer(() => { checks++; return true; }, () => retries++);
  timer.scheduleCheck();
  for (let i = 1; i <= 80; i++) {
    t.mock.timers.tick(15_000);
    assert.equal(checks, i);
    t.mock.timers.tick(100);
    timer.scheduleCheck();
  }
  assert.equal(retries, 0);
  t.mock.timers.tick(15_000);
  t.mock.timers.tick(9_999);
  assert.equal(retries, 0);
  t.mock.timers.tick(1);
  assert.equal(retries, 1);
});

test("a skipped check or leaving never triggers a retry and sync has its own deadline", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let retries = 0;
  const timer = createConnectionTimer(() => false, () => retries++);
  timer.scheduleCheck();
  t.mock.timers.tick(15_000);
  t.mock.timers.tick(60_000);
  timer.expectReply();
  timer.cancel();
  t.mock.timers.tick(60_000);
  assert.equal(retries, 0);
  timer.scheduleCheck();
  timer.expectReply();
  t.mock.timers.tick(10_000);
  assert.equal(retries, 1);
});

test("a question needs usable choices and server progress", () => {
  assert.ok(isRound(round));
  for (const invalid of [
    null, {}, { ...round, progress: null }, { ...round, progress: { total: 5 } },
    { ...round, question: { ...question, id: "17" } },
    { ...round, question: { ...question, text: "" } },
    { ...round, question: { ...question, answers: undefined } },
    { ...round, question: { ...question, answers: [] } },
    { ...round, question: { ...question, answers: [null] } },
    { ...round, question: { ...question, answers: [{ id: 1, text: {} }] } },
  ]) assert.equal(isRound(invalid), false);
});

test("the browser uses the server answer window and its original deadline", () => {
  const timing = readRoundTiming({ serverTime: 15_000, answerStart: 10_000, deadline: 40_000 }, 10_000);
  assert.deepEqual(timing, { duration: 30_000, startTime: 0, endTime: 30_000 });
  assert.equal(readRoundTiming({ serverTime: 10_000, deadline: 10_000 }), null);
});

test("a question can render without a recognised difficulty", () => {
  const withUnknownDifficulty = { ...question, difficulty: "UNKNOWN" };
  assert.ok(isRound({ ...round, question: withUnknownDifficulty }));
  const page = renderToStaticMarkup(createElement(QuestionScreen, { ...round, question: withUnknownDifficulty }));
  assert.match(page, /Hovedstaden i Italien/);
  assert.doesNotMatch(page, /difficultyIndicator/);
});

test("an accepted answer includes feedback, score and completion data", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(feedback));
  const result = await postQuiz("/7/answer", { answerId: 1 }, "test-participant");
  assert.deepEqual(result, { ok: true, status: 200, data: feedback });
  assert.equal(isFeedback(result.data), true);
  assert.equal(isFeedback({ ...feedback, finished: true, maxScore: 1_500 }), true);
  for (const invalid of [
    null, {}, { ...feedback, correct: undefined }, { ...feedback, totalScore: undefined },
    { ...feedback, correctAnswerId: null }, { ...feedback, finished: undefined }, { ...feedback, finished: true },
    { ...feedback, timedOut: undefined },
  ]) assert.equal(isFeedback(invalid), false);

  const [url, options] = fetch.mock.calls[0].arguments;
  assert.match(url, /\/quizzes\/7\/answer$/);
  assert.equal(options.headers["X-Quiz-Token"], "test-participant");
  assert.deepEqual(JSON.parse(options.body), { answerId: 1 });
});

test("quiz setup sends JSON and reads stable error codes for creation and joining", async (t) => {
  const error = { status: 400, code: "INVALID_REQUEST", msg: "Invalid quiz request" };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(error, { status: 400 }));
  for (const [path, body] of [
    ["", { username: "Gæst" }], ["/rooms", { username: "Vært" }],
    ["/rooms/join", { username: "Gæst", roomCode: "1234" }],
  ]) {
    assert.deepEqual(await postQuiz(path, body), { ok: false, status: 400, data: error });
    const [url, options] = fetch.mock.calls.at(-1).arguments;
    assert.ok(url.endsWith(`/quizzes${path}`));
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { "Content-Type": "application/json" });
    assert.deepEqual(JSON.parse(options.body), body);
  }
});

test("account authentication uses a separate header from the participant token", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  const response = await postQuiz("/rooms/join", { roomCode: "1234" }, undefined, "account-token");
  assert.equal(response.status, 401);
  const [, options] = fetch.mock.calls[0].arguments;
  assert.equal(options.headers.Authorization, "Bearer account-token");
  assert.equal(options.headers["X-Quiz-Token"], undefined);
});

test("the browser schedules renewal before a quiz setup would use an expired token", (t) => {
  t.mock.method(Date, "now", () => 1_000_000);
  const token = (exp) => `header.${btoa(JSON.stringify({ exp }))}.signature`;
  assert.equal(expiresSoon(token(1005)), true);
  assert.equal(expiresSoon(token(1006)), false);
  assert.equal(expiresSoon("broken"), true);
});

test("unreadable successful responses never throw or retry the answer", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch");
  for (const body of ["{", "", "null"]) {
    fetch.mock.mockImplementation(async () => new Response(body));
    assert.deepEqual(await requestQuiz("/7/answer", answerOptions), { ok: true, status: 200, data: null });
  }
  assert.equal(fetch.mock.callCount(), 3);
});

test("the quiz request handles network loss and HTTP failures without retrying", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  assert.equal(await requestQuiz("/7/answer", answerOptions), null);

  for (const status of [403, 408, 500, 504]) {
    fetch.mock.mockImplementation(async () => new Response("Unavailable", { status }));
    assert.deepEqual(await requestQuiz("/7/answer", answerOptions), { ok: false, status, data: null });
  }
  assert.equal(fetch.mock.callCount(), 5);
});

test("the same timeout covers stalled requests and unreadable bodies without retrying", { timeout: 2000 }, async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));
  assert.equal(await requestQuiz("/7/question", {}, 20), null);

  fetch.mock.mockImplementation(async (_url, { signal }) => new Response(new ReadableStream({
    start(controller) {
      signal.addEventListener("abort", () => controller.error(signal.reason), { once: true });
    },
  })));
  assert.deepEqual(await requestQuiz("/7/answer", answerOptions, 20), { ok: true, status: 200, data: null });
  assert.equal(fetch.mock.callCount(), 2);
  assert.ok(fetch.mock.calls.every(({ arguments: args }) => args[1].signal.aborted));
});

test("login restoration retries a network or server failure once and stops on an invalid session", async (t) => {
  const session = { token: "test-token", user: { id: 1 } };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(session));
  fetch.mock.mockImplementationOnce(async () => { throw new TypeError("Network unavailable"); });
  assert.deepEqual(await restoreSession(), { status: 200, data: session });
  assert.equal(fetch.mock.callCount(), 2);

  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await restoreSession()).status, 503);
  assert.equal(fetch.mock.callCount(), 4);

  fetch.mock.mockImplementation(async () => new Response(null, { status: 401 }));
  assert.equal((await restoreSession()).status, 401);
  assert.equal(fetch.mock.callCount(), 5);
});

test("renewal does not return the other tab's account token", async (t) => {
  const otherSession = { token: "other-account-token", user: { id: 2 } };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(otherSession));
  const result = await refreshAuthSession(1);
  assert.equal(result.status, 409);
  assert.match(result.data.title, /En anden konto/);
  assert.equal(result.data.token, undefined);
  assert.deepEqual(await refreshAuthSession(2), { status: 200, data: otherSession });

  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await refreshAuthSession(2)).status, 503);
  assert.equal(fetch.mock.callCount(), 3);
});

test("quiz options use the server's question counts and category icons in a single request", async (t) => {
  const options = { questionCounts: [5, 25, 50], categories: [{ id: 1, name: "Geografi", iconKey: "geography" }] };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(options));
  assert.deepEqual(await requestQuizOptions(), options);
  assert.equal(fetch.mock.callCount(), 1);
  assert.match(fetch.mock.calls[0].arguments[0], /\/quizzes\/options$/);
});

test("quiz options reject unusable responses and allow a fresh request", async (t) => {
  const options = { questionCounts: [5], categories: [] };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(options, { status: 503 }));
  assert.equal(await requestQuizOptions(), null);
  for (const data of [
    null, {}, { ...options, categories: [null] }, { ...options, categories: [{ id: "1", name: "Geografi" }] },
    ...[null, [], [5, 5], ["5"], [0], [1.5]].map(questionCounts => ({ ...options, questionCounts })),
  ]) {
    fetch.mock.mockImplementation(async () => Response.json(data));
    assert.equal(await requestQuizOptions(), null);
  }
  fetch.mock.mockImplementation(async () => Response.json(options));
  assert.deepEqual(await requestQuizOptions(), options);
});

test("category timeout covers a stalled response body and allows a fresh request", { timeout: 2000 }, async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (_url, { signal }) => new Response(new ReadableStream({
    start(controller) {
      signal.addEventListener("abort", () => controller.error(signal.reason), { once: true });
    },
  })));
  const controller = new AbortController();
  assert.equal(await requestCategories(controller.signal, 20), null);
  assert.match(fetch.mock.calls[0].arguments[0], /\/categories$/);
  assert.ok(fetch.mock.calls[0].arguments[1].signal.aborted);
  assert.equal(controller.signal.aborted, false);

  const categories = [{ id: 1, name: "Geografi" }];
  fetch.mock.mockImplementation(async () => Response.json(categories));
  assert.deepEqual(await requestCategories(controller.signal, 100), categories);
  assert.equal(fetch.mock.callCount(), 2);
});

test("a rejected multiplayer answer loses its highlight and remains locked and unconfirmed", () => {
  const pending = { type: "QUESTION", selectedAnswerId: 1 };
  const rejected = applyMultiplayerError(pending, { code: "QUESTION_DEADLINE_PASSED", message: "Updated server text" });
  assert.equal(rejected.selectedAnswerId, null);
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    ...round, multiplayer: true, timing: { duration: 30_000, endTime: performance.now() + 10_000 }, ...rejected,
  }));
  assert.match(page, /role="alert">Dit svar blev ikke registreret, fordi svartiden er udløbet/);
  assert.match(page, /aria-hidden="true"><strong>Dit svar er registreret/);
  assert.match(page, /<button[^>]* disabled="">(?:(?!<\/button>).)*>Rom<\/span>/);
  assert.doesNotMatch(page, /Rom, dit valg/);
});

test("answer error codes and the legacy texts give the same Danish messages", () => {
  const cases = [
    ["INVALID_ANSWER_ID", "Invalid answer ID", "Dit svar kunne ikke registreres."],
    ["QUESTION_DEADLINE_PASSED", "Question deadline has passed", "Dit svar blev ikke registreret, fordi svartiden er udløbet."],
    ["QUESTION_NOT_ACTIVE", "Question is not active", "Spørgsmålet er lukket for svar."],
    ["ALREADY_ANSWERED", "Already answered", "Du har allerede svaret på spørgsmålet."],
  ];
  const pending = { type: "QUESTION", selectedAnswerId: 1 };
  const accepted = { ...pending, answerRegistered: true };
  for (const [code, message, error] of cases) {
    const coded = { code, message: "Question deadline has passed" };
    assert.deepEqual(applyMultiplayerError(pending, coded), { ...pending, selectedAnswerId: null, error });
    assert.deepEqual(applyMultiplayerError(pending, { message }), { ...pending, selectedAnswerId: null, error });
    assert.deepEqual(applyMultiplayerError(accepted, coded), { ...accepted, error });
    assert.deepEqual(applyMultiplayerError(accepted, { message }), { ...accepted, error });
  }
});

test("other multiplayer errors do not clear a pending selection", () => {
  const pending = { type: "QUESTION", selectedAnswerId: 1 };
  assert.deepEqual(applyMultiplayerError(pending, { message: "Ugyldig runde." }), {
    ...pending, error: "Ugyldig runde.",
  });
  assert.deepEqual(applyMultiplayerError(pending, { code: "NEW_CODE", message: "Already answered" }), {
    ...pending, error: "Already answered",
  });
  assert.equal(applyMultiplayerError({ type: "LEADERBOARD" }, { message: "Only the host can continue" }).error,
    "Kun værten kan fortsætte quizzen.");
});

test("an answer submitted before the presentation ends can be retried", () => {
  const pending = { type: "QUESTION", selectedAnswerId: 1 };
  const rejected = applyMultiplayerError(pending, { code: "QUESTION_NOT_STARTED" });
  assert.equal(rejected.selectedAnswerId, undefined);
  assert.match(rejected.error, /Vent, til svarmulighederne vises/);
});

test("the interruption screen announces its error and offers only a route home", () => {
  const page = renderToStaticMarkup(createElement(QuizInterrupted, {
    message: "Svaret kunne ikke bekræftes. Quizzen er blevet afbrudt.",
    onHome() {},
  }));
  assert.match(page, /role="alert">Svaret kunne ikke bekræftes/);
  assert.match(page, /<button[^>]*>(?:(?!<\/button>).)*>Til forsiden<\/span><\/span><\/button>/);
  assert.equal(page.match(/<button\b/g)?.length, 1);
});
