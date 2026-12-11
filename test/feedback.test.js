import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-feedback-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: FeedbackScreen } = await vite.ssrLoadModule("/src/components/FeedbackScreen.jsx");
const { default: QuestionScreen } = await vite.ssrLoadModule("/src/components/QuestionScreen.jsx");
const { default: ResultScreen } = await vite.ssrLoadModule("/src/components/ResultScreen.jsx");
const { requestSingleplayerAnswer } = await vite.ssrLoadModule("/src/components/singleplayerAnswer.js");
const quizSession = { sessionId: 7, participantToken: "test-participant" };

test("a lost connection interrupts the singleplayer answer without retrying", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Failed to fetch");
  });

  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42), { status: "interrupted" });
  assert.equal(fetch.mock.callCount(), 1);
});

test("singleplayer aborts an unanswered request at the timeout without retrying", { timeout: 2000 }, async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));

  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42, 20), { status: "interrupted" });
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted, true);
});

test("singleplayer times out while waiting for the accepted answer body without resending",
  { timeout: 2000 }, async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", async (_url, { signal }) => {
      const body = new ReadableStream({
        start(controller) {
          signal.addEventListener("abort", () => controller.error(signal.reason), { once: true });
        },
      });
      return new Response(body, { status: 200 });
    });

    assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42, 20), { status: "interrupted" });
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted, true);
  });

test("singleplayer still uses accepted feedback and treats HTTP rejection separately", async (t) => {
  const feedback = { correct: true, pointsEarned: 3, totalScore: 3 };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(feedback));
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 400 }));

  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42), { status: "rejected" });
  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42), { status: "accepted", feedback });
  assert.equal(fetch.mock.callCount(), 2);
});

test("the singleplayer answer sends its token only in the header and reports denied access", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 403 }));

  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42), { status: "denied" });
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.match(url, /\/quizzes\/7\/answer$/);
  assert.equal(options.headers["X-Quiz-Token"], quizSession.participantToken);
  assert.deepEqual(JSON.parse(options.body), { answerId: 42 });
});

test("HTTP timeout responses also interrupt the singleplayer answer without retrying", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 504 }));
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 408 }));

  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42), { status: "interrupted" });
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(await requestSingleplayerAnswer(quizSession, 42), { status: "interrupted" });
  assert.equal(fetch.mock.callCount(), 2);
});

function renderFeedback(feedback, current, onNext = () => {}) {
  return renderToStaticMarkup(createElement(FeedbackScreen, {
    feedback,
    progress: { current, total: 5 },
    onNext,
  }));
}

test("singleplayer feedback disables progression during the transition", () => {
  for (const [current, label] of [[2, "Næste spørgsmål"], [5, "Se resultatet"]]) {
    const page = renderToStaticMarkup(createElement(FeedbackScreen, {
      feedback: { correct: true },
      progress: { current, total: 5 },
      onNext() {},
      isAdvancing: true,
    }));
    assert.match(page, new RegExp(`<button[^>]* disabled=""[^>]*>${label}</button>`));
  }
});

test("correct singleplayer feedback uses the score and progress provided by the game", () => {
  const page = renderFeedback({ correct: true, correctAnswer: "Rom", pointsEarned: 3, totalScore: 7 }, 3);
  assert.match(page, /Spørgsmål 3 af 5/);
  assert.match(page, /<progress[^>]*value="3"[^>]*max="5"/);
  assert.match(page, /<h2>Korrekt!<\/h2><p class="[^"]*correctPoints[^"]*">\+3 point<\/p>/);
  assert.doesNotMatch(page, /Point for spørgsmålet|Rigtigt svar:|Rom/);
  assert.match(page, /Spørgsmål 3 af 5<\/p><p class="[^"]*score[^"]*">7 point<\/p>/);
  assert.match(page, /Næste spørgsmål/);
});

test("incorrect final feedback shows the right answer and the results action without round points", () => {
  const page = renderFeedback({ correct: false, correctAnswer: "Rom", pointsEarned: 0, totalScore: 0 }, 5);
  assert.match(page, /Forkert!/);
  assert.match(page, /Rigtigt svar:<strong class="[^"]*revealedAnswer[^"]*">Rom<\/strong>/);
  assert.doesNotMatch(page, /Point for spørgsmålet/);
  assert.match(page, /Spørgsmål 5 af 5<\/p><p class="[^"]*score[^"]*">0 point<\/p>/);
  assert.match(page, /Se resultatet/);
});

test("multiplayer feedback can omit totals and withhold the host action from participants", () => {
  const page = renderFeedback({ correct: null, correctAnswer: "Rom", pointsEarned: 0 }, 2, null);
  assert.match(page, /Runden er afsluttet/);
  assert.match(page, /Point for spørgsmålet<\/dt><dd class="[^"]*zeroPoints[^"]*">0<\/dd>/);
  assert.doesNotMatch(page, /class="[^"]*score[^"]*"|<button/);
});

test("the question screen shows progress for the question being answered", () => {
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    question: { text: "Hovedstaden i Italien", difficulty: "HARD", answers: [{ id: 1, text: "Rom" }] },
    progress: { current: 3, total: 5 },
  }));
  assert.match(page, /Spørgsmål 3 af 5.*<progress[^>]*value="3"[^>]*max="5".*<h2>Hovedstaden i Italien/);
  assert.match(page, /Svær · 4 point.*<h2>Hovedstaden i Italien/);
  assert.match(page, /--face-offset:-300%[^>]*><img[^>]*src="[^"]*difficulty-faces\.png"/);
});

test("the question screen offers a confirmation dialog when it can leave the quiz", () => {
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    question: { text: "Hovedstaden i Italien", answers: [{ id: 1, text: "Rom" }] },
    progress: { current: 1, total: 5 },
    onLeave() {},
  }));
  assert.match(page, /<\/progress><button[^>]*aria-haspopup="dialog".*Forlad quiz<\/button>/);
  assert.match(page, /<dialog[^>]*aria-labelledby="[^"]+"[^>]*aria-describedby="[^"]+"/);
  assert.doesNotMatch(page, /<dialog[^>]*\bopen(?:=|\s|>)/);
  assert.match(page, /Afbryd quiz\?.*Din nuværende quiz afsluttes.*>Bliv<\/button>.*>Afbryd quiz<\/button>/);
});

test("the multiplayer leave dialog describes what happens to the other players", () => {
  const props = {
    question: { text: "Hovedstaden i Italien", answers: [{ id: 1, text: "Rom" }] },
    progress: { current: 1, total: 5 },
    onLeave() {},
  };
  const participant = renderToStaticMarkup(createElement(QuestionScreen, { ...props, leaveRole: "participant" }));
  const host = renderToStaticMarkup(createElement(QuestionScreen, { ...props, leaveRole: "host" }));
  assert.match(participant, /Forlade quizzen\?.*De øvrige deltagere spiller videre\..*>Forlad quiz<\/button>/);
  assert.match(host, /Afbryde quiz\?.*afsluttes quizzen for alle deltagere\..*>Afbryd quiz<\/button>/);
});

test("the singleplayer result shows the exact point share as a bar and the separate correct-answer count", () => {
  const page = renderToStaticMarkup(createElement(ResultScreen, {
    result: { score: 6, maxScore: 14, totalQuestions: 5 },
    correctCount: 2,
  }));
  assert.match(page, /<h2>Quiz gennemført!<\/h2>/);
  assert.match(page, /<progress[^>]*value="0\.42857142857142855"[^>]*max="1"/);
  assert.match(page, /2 af 5 rigtige/);
  assert.doesNotMatch(page, /Din score|>\s*\d+\s?%/);
  assert.match(page, /<button[^>]*>Til forsiden<\/button>/);
  assert.equal(page.match(/<button\b/g)?.length, 1);
});

test("singleplayer result titles and illustrations follow the unrounded point share", async (t) => {
  const cases = [
    { scores: [0, 199], title: "Den uheldige gætter", illustration: "unlucky-guesser" },
    { scores: [200, 399], title: "Den rustne quizzer", illustration: "rusty-quizzer" },
    { scores: [400, 599], title: "Sofaprofessoren", illustration: "sofa-professor" },
    { scores: [600, 799], title: "Quiznørden", illustration: "quiz-nerd" },
    { scores: [800, 999], title: "Det omvandrende leksikon", illustration: "walking-lexicon" },
    { scores: [1000], title: "Quizguden", illustration: "quiz-god" },
  ];

  for (const { scores, title, illustration } of cases) {
    for (const score of scores) {
      await t.test(`${score}/1000 points shows ${title}`, () => {
        const page = renderToStaticMarkup(createElement(ResultScreen, {
          result: { score, maxScore: 1000, totalQuestions: 5 },
          correctCount: 0,
        }));
        assert.ok(page.includes(`<h3>${title}</h3>`));
        assert.match(page, new RegExp(`<img[^>]*src="[^"]*${illustration}\\.svg(?:\\?[^"]*)?"`));
      });
    }
  }
});
