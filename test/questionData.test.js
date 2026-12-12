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

const { requestQuestion, requestQuizStatus } = await vite.ssrLoadModule("/src/components/singleplayerData.js");
const { default: QuizInterrupted } = await vite.ssrLoadModule("/src/components/QuizInterrupted.jsx");
const { default: QuestionScreen } = await vite.ssrLoadModule("/src/components/QuestionScreen.jsx");
const quizSession = { sessionId: 7, participantToken: "test-participant" };

const question = {
  id: 17,
  text: "Hovedstaden i Italien",
  difficulty: "MEDIUM",
  answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Oslo" }],
};

test("the question request accepts the existing question format", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(question));

  assert.deepEqual(await requestQuestion(quizSession), question);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.match(url, /\/quizzes\/7\/question$/);
  assert.equal(options.headers["X-Quiz-Token"], quizSession.participantToken);
});

test("question data with invalid or missing fields never reaches the question screen", async (t) => {
  const cases = [
    ["empty object", {}],
    ["null response", null],
    ["invalid question ID", { ...question, id: "17" }],
    ["empty question text", { ...question, text: " " }],
    ["non-string question text", { ...question, text: 17 }],
    ["missing answers", { ...question, answers: undefined }],
    ["non-array answers", { ...question, answers: {} }],
    ["empty answers", { ...question, answers: [] }],
    ["missing answer object", { ...question, answers: [null] }],
    ["invalid answer ID", { ...question, answers: [{ id: "1", text: "Rom" }] }],
    ["non-string answer", { ...question, answers: [{ id: 1, text: {} }] }],
  ];
  const fetch = t.mock.method(globalThis, "fetch");
  for (const [label, invalid] of cases) {
    fetch.mock.mockImplementation(async () => Response.json(invalid));
    assert.equal(await requestQuestion(quizSession), null, label);
  }
});

test("the singleplayer question can render without a recognised difficulty", async (t) => {
  const withUnknownDifficulty = { ...question, difficulty: "UNKNOWN" };
  t.mock.method(globalThis, "fetch", async () => Response.json(withUnknownDifficulty));
  const data = await requestQuestion(quizSession);
  assert.deepEqual(data, withUnknownDifficulty);
  const page = renderToStaticMarkup(createElement(QuestionScreen, { question: data }));
  assert.match(page, /Hovedstaden i Italien/);
  assert.doesNotMatch(page, /difficulty-faces/);
});

test("malformed JSON, an empty body and unsuccessful HTTP responses cannot be rendered as questions", async (t) => {
  const cases = [
    new Response("Not JSON", { status: 200 }),
    new Response(null, { status: 200 }),
    Response.json(question, { status: 404 }),
    Response.json(question, { status: 403 }),
    Response.json({ msg: "Unavailable" }, { status: 503 }),
  ];
  const fetch = t.mock.method(globalThis, "fetch");
  for (const response of cases) {
    fetch.mock.mockImplementation(async () => response);
    assert.equal(await requestQuestion(quizSession), null, `HTTP ${response.status}`);
  }
});

test("a question request that never responds is aborted", { timeout: 2000 }, async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));

  assert.equal(await requestQuestion(quizSession, 20), null);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted, true);
});

const quizStatus = { sessionId: 7, score: 2, maxScore: 10, answeredQuestions: 1, totalQuestions: 5, finished: false };
const progress = { current: 1, total: 5 };

test("quiz status uses the participant token and accepts ongoing and finished games", async (t) => {
  const result = { ...quizStatus, answeredQuestions: 5, score: 10, finished: true };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(quizStatus));
  assert.deepEqual(await requestQuizStatus(quizSession, progress), quizStatus);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.match(url, /\/quizzes\/7\/status$/);
  assert.equal(options.headers["X-Quiz-Token"], quizSession.participantToken);
  fetch.mock.mockImplementation(async () => Response.json(result));
  assert.deepEqual(await requestQuizStatus(quizSession, { current: 5, total: 5 }), result);
});

test("quiz status rejects HTTP errors, malformed JSON and inconsistent data", async (t) => {
  const invalidFields = [
    { sessionId: 8 }, { score: -1 }, { score: 11 }, { maxScore: 0 },
    { totalQuestions: 10 }, { answeredQuestions: 2 }, { finished: true }, { finished: "false" },
  ];
  const responses = [
    new Response("Not JSON", { status: 502 }),
    new Response("Not JSON", { status: 200 }),
    Response.json(quizStatus, { status: 403 }),
    Response.json(null),
    Response.json({}),
    ...invalidFields.map(fields => Response.json({ ...quizStatus, ...fields })),
  ];
  const fetch = t.mock.method(globalThis, "fetch");
  for (const response of responses) {
    fetch.mock.mockImplementation(async () => response);
    assert.equal(await requestQuizStatus(quizSession, progress), null);
  }
});

test("quiz status handles lost connections and aborts a stalled response without retrying", { timeout: 2000 }, async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  assert.equal(await requestQuizStatus(quizSession, progress), null);
  assert.equal(fetch.mock.callCount(), 1);

  fetch.mock.mockImplementation(async (_url, { signal }) => new Response(new ReadableStream({
    start(controller) {
      signal.addEventListener("abort", () => controller.error(signal.reason), { once: true });
    },
  })));
  assert.equal(await requestQuizStatus(quizSession, progress, 20), null);
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(fetch.mock.calls[1].arguments[1].signal.aborted, true);
});

test("the interruption screen announces its error and offers only a route home", () => {
  const page = renderToStaticMarkup(createElement(QuizInterrupted, {
    message: "Spørgsmålet kunne ikke hentes. Quizzen er blevet afbrudt.",
    onHome() {},
  }));
  assert.match(page, /role="alert">Spørgsmålet kunne ikke hentes/);
  assert.match(page, /<button[^>]*>Til forsiden<\/button>/);
  assert.equal(page.match(/<button\b/g)?.length, 1);
});
