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

const { default: LobbyScreen } = await vite.ssrLoadModule("/src/components/LobbyScreen.jsx");
const { default: MultiplayerLeaderboard } = await vite.ssrLoadModule("/src/components/MultiplayerLeaderboard.jsx");
const { default: QuestionScreen } = await vite.ssrLoadModule("/src/components/QuestionScreen.jsx");
const { default: ResultScreen } = await vite.ssrLoadModule("/src/components/ResultScreen.jsx");
const { requestSingleplayerAnswer } = await vite.ssrLoadModule("/src/components/singleplayerAnswer.js");
const quizSession = { sessionId: 7, participantToken: "test-participant" };

test("the multiplayer leaderboard displays server ranks and only offers the host a continue button", () => {
  const players = [
    { name: "Anders", score: 50_000, rank: 1 }, { name: "Freja", score: 12_500, rank: 2 },
    { name: "Lea", score: 12_500, rank: 2 }, { name: "Peter", score: 900, rank: 3 },
  ];
  const progress = { current: 5, total: 10 };
  const host = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, progress, onContinue() {} }));
  const guest = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, progress }));

  assert.match(host, /Stilling efter 5\/10 spørgsmål/);
  assert.match(host, /data-rank="1">1<\/span><\/td><th scope="row">Anders<\/th><td>50\.000/);
  assert.match(host, /data-rank="2">2<\/span><\/td><th scope="row">Freja<\/th><td>12\.500/);
  assert.match(host, /data-rank="2">2<\/span><\/td><th scope="row">Lea<\/th><td>12\.500/);
  assert.match(host, /data-rank="3">3<\/span><\/td><th scope="row">Peter<\/th><td>900/);
  assert.ok(host.indexOf("Anders") < host.indexOf("Freja") && host.indexOf("Lea") < host.indexOf("Peter"));
  assert.match(host, /<button[^>]*>Fortsæt quizzen<\/button>/);
  assert.match(guest, /Venter på, at værten fortsætter quizzen…/);
  assert.doesNotMatch(guest, /<button/);
});

function renderMultiplayerResult(rows) {
  const players = rows.map(([name, score, rank]) => ({ name, score, rank }));
  return renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players }));
}

test("the multiplayer result shows one row per player and offers only the home button", () => {
  const page = renderMultiplayerResult([["Anders", 14, 1], ["Pedro", 11, 2]]);
  assert.match(page, /<h2[^>]*>Slutstilling<\/h2>/);
  assert.match(page, /<li data-rank="1" data-medal="guld">[^]*?<strong>Anders<\/strong><span[^>]*>14 point/);
  assert.match(page, /<li data-rank="2" data-medal="sølv">[^]*?<strong>Pedro<\/strong><span[^>]*>11 point/);
  assert.match(page, /<button[^>]*>Til forsiden<\/button>/);
  assert.equal(page.match(/<button\b/g)?.length, 1);
  assert.doesNotMatch(page, /data-rank="3"|<table|Antal spørgsmål|Dine point|Stilling efter|Fortsæt quizzen/);
});

test("the result gives tied players the same medal and ranks distinct scores consecutively", () => {
  const page = renderMultiplayerResult([
    ["Anders", 15, 1], ["Freja", 12, 2], ["Lea", 12, 2], ["Peter", 9, 3], ["Noah", 9, 3],
    ["Mor", 6, 4], ["Liv", 5, 5], ["Alma", 4, 6], ["Ib", 4, 6], ["Bo", 0, 7],
  ]);
  const rows = page.match(/<li [^>]+>.*?<\/li>/g);
  assert.equal(rows.length, 10);
  assert.match(rows[1], /data-rank="2" data-medal="sølv".*<strong>Freja<\/strong>/);
  assert.match(rows[2], /data-rank="2" data-medal="sølv".*<strong>Lea<\/strong>/);
  assert.match(rows[3], /data-rank="3" data-medal="bronze".*<strong>Peter<\/strong>/);
  assert.match(rows[4], /data-rank="3" data-medal="bronze".*<strong>Noah<\/strong>/);
  assert.match(rows[9], /data-rank="7">.*<strong>Bo<\/strong>/);
});

test("a third distinct score earns bronze and a third player tied for second earns silver", () => {
  const leaders = [["Gertrud", 15, 1], ["Værtus", 6, 2], ["Egon", 6, 2]];
  const bronze = renderMultiplayerResult([...leaders, ["Gunnar", 3, 3]]);
  assert.match(bronze, /<li data-rank="3" data-medal="bronze">.*<strong>Gunnar<\/strong>/);

  const silver = renderMultiplayerResult([...leaders, ["Gunnar", 6, 2]]);
  assert.equal(silver.match(/data-rank="2" data-medal="sølv"/g)?.length, 3);
  assert.doesNotMatch(silver, /data-medal="bronze"/);
});

test("the result shows bronze for a shared third place and only gold when everyone ties", () => {
  const page = renderMultiplayerResult([["Anders", 15, 1], ["Pedro", 11, 2], ["Lea", 9, 3], ["Freja", 9, 3], ["Peter", 2, 4]]);
  assert.equal(page.match(/data-rank="3" data-medal="bronze"/g)?.length, 2);
  assert.match(page, /data-rank="4">.*<strong>Peter<\/strong>/);

  const tied = renderMultiplayerResult(Array.from({ length: 10 }, (_, index) => [`Spiller ${index + 1}`, 0, 1]));
  assert.equal(tied.match(/data-rank="1" data-medal="guld"/g)?.length, 10);
  assert.equal(tied.match(/0 point/g)?.length, 10);
  assert.doesNotMatch(tied, /<table/);
});

test("the multiplayer lobby offers confirmed leave and initially disables the host's start button", () => {
  const room = { ...quizSession, roomCode: "ABC123", username: "Quizbruger" };
  const host = renderToStaticMarkup(createElement(LobbyScreen, { room: { ...room, isHost: true } }));
  const participant = renderToStaticMarkup(createElement(LobbyScreen, { room }));

  assert.match(host, /<h2>Quizlobby<\/h2>/);
  assert.match(host, /Rumkode <strong>ABC123<\/strong>/);
  assert.match(host, /Del rumkoden med dine medspillere/);
  assert.match(host, /Deltagere \(0\)/);
  assert.doesNotMatch(host, /Session ID|Venter på, at værten starter quizzen/);
  assert.match(host, /<button[^>]*disabled[^>]*>Start quiz<\/button>/);
  assert.match(host, /Der skal være mindst 2 spillere for at starte/);
  assert.match(host, /<dialog[^>]*>[\s\S]*Afbryde quiz\?/);
  assert.doesNotMatch(participant, />Start quiz<\/button>/);
  assert.doesNotMatch(participant, /Der skal være mindst 2 spillere for at starte/);
  assert.match(participant, /<div class="[^"]*lobbyStart[^"]*"><p[^>]*>Venter på, at værten starter quizzen…/);
  assert.match(participant, /<button[^>]*aria-haspopup="dialog"[^>]*disabled/);
  assert.match(participant, /<dialog[^>]*>[\s\S]*Forlade quizzen\?/);
});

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

const feedbackQuestion = {
  text: "Hovedstaden i Italien",
  difficulty: "MEDIUM",
  answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Milano" }, { id: 3, text: "Firenze" }],
};

function renderFeedback(props) {
  return renderToStaticMarkup(createElement(QuestionScreen, {
    question: feedbackQuestion,
    progress: { current: 2, total: 5 },
    ...props,
  }));
}

test("correct singleplayer feedback keeps the question and answers, and shows points and the next action", () => {
  const page = renderFeedback({
    feedback: { correct: true, correctAnswerId: 1, pointsEarned: 3 },
    selectedAnswerId: 1,
    totalScore: 7,
    onNext() {},
  });
  assert.match(page, /Spørgsmål 2 af 5<\/p><p class="[^"]*score[^"]*">7 point<\/p>/);
  assert.match(page, /<h2>Hovedstaden i Italien<\/h2>.*Rom.*Milano.*Firenze.*Korrekt!.*\+3 point.*Næste spørgsmål/);
  assert.match(page, /correctAnswer[^"]*"[^>]*disabled="" aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.equal(page.match(/<button[^>]*disabled/g)?.length, 3);
  assert.doesNotMatch(page, /Afventer vært|incorrectAnswer/);
});

test("incorrect final feedback marks the correct answer and the selected answer by id", () => {
  const page = renderFeedback({
    question: { ...feedbackQuestion, answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Rom" }, { id: 3, text: "Milano" }] },
    progress: { current: 5, total: 5 },
    selectedAnswerId: 2,
    feedback: { correct: false, correctAnswerId: 1, pointsEarned: 0 },
    onNext() {},
    isAdvancing: true,
  });
  assert.match(page, /aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.match(page, /aria-label="Rom, dit forkerte svar">Rom<span[^>]*>×<\/span>/);
  assert.match(page, /<strong>Forkert!<\/strong>/);
  assert.match(page, /<button[^>]*disabled="">Se resultatet<\/button>/);
  assert.doesNotMatch(page, /\+0 point/);
});

test("multiplayer feedback hides the timer and registration status, and a participant waits for the host", () => {
  const page = renderFeedback({
    feedback: { correct: false, correctAnswerId: 1, pointsEarned: 0 },
    timing: { duration: 30_000, endTime: performance.now() + 10_000 },
    showAnswerStatus: true,
    waitingForHost: true,
  });
  assert.match(page, /role="timer"[^>]*aria-hidden="true"/);
  assert.match(page, /role="status" aria-hidden="true"><strong>Dit svar er registreret/);
  assert.match(page, /Afventer vært/);
  assert.doesNotMatch(page, /dit forkerte svar|Næste spørgsmål|class="[^"]*score[^"]*"/);
});

test("correct multiplayer feedback displays the correct mark and no points", () => {
  const page = renderFeedback({
    feedback: { correct: true, correctAnswerId: 1 },
    selectedAnswerId: 1,
    showDifficultyPoints: false,
  });
  assert.match(page, /aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.match(page, /<strong>Korrekt!<\/strong>/);
  assert.doesNotMatch(page, /\d+ point/);
});

test("the question screen shows progress for the question being answered", () => {
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    question: { text: "Hovedstaden i Italien", difficulty: "HARD", answers: [{ id: 1, text: "Rom" }] },
    progress: { current: 3, total: 5 },
  }));
  assert.match(page, /Spørgsmål 3 af 5.*<progress[^>]*value="3"[^>]*max="5".*<h2>Hovedstaden i Italien/);
  assert.match(page, /Svær · 4 point.*<h2>Hovedstaden i Italien/);
  assert.doesNotMatch(page, /role="timer"/);
  assert.match(page, /--face-offset:-300%[^>]*><img[^>]*src="[^"]*difficulty-faces\.png"/);
});

test("the multiplayer timer displays seconds and the matching color before the difficulty", () => {
  for (const [seconds, color] of [[25, "green"], [10, "orange"], [4, "red"]]) {
    const page = renderToStaticMarkup(createElement(QuestionScreen, {
      question: { text: "Hovedstaden i Italien", difficulty: "HARD", answers: [{ id: 1, text: "Rom" }] },
      timing: { duration: 30_000, endTime: performance.now() + seconds * 1000 },
      onLeave() {},
    }));
    assert.match(page, new RegExp(`Forlad quiz.*class="[^"]*${color}[^"]*" role="timer"[^>]*><span>${seconds}</span>.*Svær`));
  }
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

test("the multiplayer question marks only the selected answer while all answers are locked", () => {
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    question: { text: "Hovedstaden i Italien", answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Milano" }] },
    hasAnswered: true,
    selectedAnswerId: 2,
  }));
  assert.match(page, /<button[^>]*disabled=""[^>]*>Rom<\/button>/);
  assert.match(page, /<button[^>]*class="[^"]*selectedAnswer[^"]*"[^>]*disabled="" aria-label="Milano, dit valg">Milano<\/button>/);
  assert.equal((page.match(/selectedAnswer/g) ?? []).length, 1);
  assert.doesNotMatch(page, /Dit svar er registreret|rigtigt svar|dit forkerte svar/);
});

test("the multiplayer question reserves space for the registered answer status before showing it", () => {
  const props = {
    question: { text: "Hovedstaden i Italien", answers: [{ id: 1, text: "Rom" }] },
    hasAnswered: true,
  };
  const page = renderToStaticMarkup(createElement(QuestionScreen, { ...props, showAnswerStatus: true }));
  const waiting = renderToStaticMarkup(createElement(QuestionScreen, { ...props, showAnswerStatus: false }));
  assert.match(page, /Rom<\/button><\/div><div[^>]*questionFooter[^>]*><p[^>]*role="status"><strong>Dit svar er registreret\.<\/strong><br\/>Venter på de øvrige spillere…<\/p>/);
  assert.equal(waiting, page.replace('role="status"', 'role="status" aria-hidden="true"'));
});

test("the multiplayer leave dialog describes what happens to the other players", () => {
  const props = {
    question: { text: "Hovedstaden i Italien", answers: [{ id: 1, text: "Rom" }] },
    progress: { current: 1, total: 5 },
    onLeave() {},
  };
  const participant = renderToStaticMarkup(createElement(QuestionScreen, { ...props, leaveRole: "participant" }));
  const host = renderToStaticMarkup(createElement(QuestionScreen, { ...props, leaveRole: "host" }));
  assert.match(participant, /Forlade quizzen\?.*Quizzen fortsætter, hvis mindst to spillere bliver tilbage\..*>Forlad quiz<\/button>/);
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
