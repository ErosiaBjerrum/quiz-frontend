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

const { default: LobbyScreen, LobbyWaitingRoom } = await vite.ssrLoadModule("/src/components/LobbyScreen.jsx");
const { default: MultiplayerLeaderboard } = await vite.ssrLoadModule("/src/components/MultiplayerLeaderboard.jsx");
const { default: QuestionScreen } = await vite.ssrLoadModule("/src/components/QuestionScreen.jsx");
const { default: ResultScreen } = await vite.ssrLoadModule("/src/components/ResultScreen.jsx");
const { avatarIds } = await vite.ssrLoadModule("/src/components/avatarCatalog.js");
const { default: DisplayNameField } = await vite.ssrLoadModule("/src/components/DisplayNameField.jsx");
const quizSession = { sessionId: 7, participantToken: "test-participant" };

test("the neutral avatar catalog contains exactly 36 optional choices", () => {
  assert.deepEqual([...avatarIds].sort(), Array.from({ length: 36 }, (_, index) => `avatar-${String(index + 1).padStart(2, "0")}`));
  assert.deepEqual(avatarIds.slice(0, 5), ["avatar-35", "avatar-17", "avatar-29", "avatar-16", "avatar-01"]);
  const empty = renderToStaticMarkup(createElement(DisplayNameField, { prominent: true }));
  assert.match(empty, /aria-label="Vælg avatar"/);
  assert.doesNotMatch(empty, /name="avatarId"/);
  const selected = renderToStaticMarkup(createElement(DisplayNameField, { defaultValue: "Peter", avatarId: "avatar-36" }));
  assert.match(selected, /aria-label="Skift avatar"/);
  assert.match(selected, /name="avatarId" value="avatar-36"/);
  assert.match(selected, /avatar-36\.webp/);
});

test("lobby, both scoreboards and replay invitation show selected avatars without empty image slots", () => {
  const players = [
    { name: "Vært", score: 10, rank: 1, avatarId: "avatar-03" },
    { name: "Peter", score: 8, rank: 2, avatarId: "avatar-03" },
    { name: "Bo", score: 0, rank: 3 },
  ];
  const lobby = renderToStaticMarkup(createElement(LobbyWaitingRoom, {
    roomCode: "0123", participants: players.map(player => player.name),
    avatarIds: { Vært: "avatar-03", Peter: "avatar-03" }, pendingNames: ["Peter"],
  }));
  assert.equal((lobby.match(/<img[^>]*avatar-03\.webp/g) ?? []).length, 2);
  assert.match(lobby, /<span>Bo<\/span>/);
  for (const props of [{ progress: { current: 5, total: 10 } }, {}, { onAcceptReplay() {} }]) {
    const table = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, ...props }));
    assert.equal((table.match(/<img[^>]*avatar-03\.webp/g) ?? []).length, 2);
    assert.match(table, />Bo<\//);
  }
});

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

test("the final leaderboard offers the host a replay and lets invited participants answer", () => {
  const players = [{ name: "Vært", rank: 1, score: 10 }, { name: "Peter", rank: 2, score: 8 }];
  const host = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, onReplay() {} }));
  assert.match(host, />Spil igen<\/button>/);
  assert.match(host, />Til forsiden<\/button>/);
  assert.doesNotMatch(host, />Ja<\/button>|>Nej<\/button>/);
  const guest = renderToStaticMarkup(createElement(MultiplayerLeaderboard, {
    players, onAcceptReplay() {}, onDeclineReplay() {},
  }));
  assert.match(guest, /<h3>Spil igen\?<\/h3>/);
  assert.match(guest, />Ja<\/button>/);
  assert.match(guest, />Nej<\/button>/);
  assert.doesNotMatch(guest, />Spil igen<\/button>/);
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
  const room = { ...quizSession, roomCode: "0123", numberOfQuestions: 10, scoringMode: "SPEED_BONUS" };
  const host = renderToStaticMarkup(createElement(LobbyScreen, { room: { ...room, isHost: true } }));
  const participant = renderToStaticMarkup(createElement(LobbyScreen, { room }));

  assert.match(host, /<h2>Er alle klar\?<\/h2>/);
  assert.match(host, /Rumkode <strong><span>0<\/span><span>1<\/span><span>2<\/span><span>3<\/span><\/strong>/);
  assert.match(host, /📝<\/span><span>10 spørgsmål<\/span>.*⚡<\/span><span>Tænk hurtigt!/u);
  assert.match(host, /Del koden med de andre/);
  assert.match(host, /Deltagere \(0\)/);
  assert.doesNotMatch(host, /Session ID|Venter på, at værten starter quizzen/);
  assert.match(host, /<button[^>]*disabled[^>]*>Start quiz<\/button>/);
  assert.match(host, /Vi venter på flere <span[^>]*>spillere/);
  assert.match(host, /<button[^>]*aria-haspopup="dialog"[^>]*>.*Forlad rum<\/button>/);
  assert.match(host, /<dialog[^>]*>[\s\S]*Forlade rummet\?/);
  assert.doesNotMatch(participant, />Start quiz<\/button>/);
  assert.doesNotMatch(participant, /Vi venter på flere/);
  assert.match(participant, /📝<\/span><span>10 spørgsmål<\/span>.*⚡<\/span><span>Tænk hurtigt!/u);
  assert.match(participant, /<div class="[^"]*lobbyStart[^"]*"><p[^>]*>Venter på, at værten starter quizzen…/);
  assert.match(participant, /<button[^>]*aria-haspopup="dialog"[^>]*disabled/);
  assert.match(participant, /<dialog[^>]*>[\s\S]*Forlade rummet\?/);
  assert.doesNotMatch(host + participant, /Forlad quiz/);
});

test("lobby shows the correct waiting state and enables start only when allowed by the server", () => {
  const props = { roomCode: "0123", isHost: true, participants: ["Anders", "Freja"], numberOfQuestions: 5, scoringMode: "CLASSIC" };
  const ready = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, canStart: true }));
  assert.match(ready, /Deltagere \(2\)/);
  assert.match(ready, /📝<\/span><span>5 spørgsmål<\/span>.*🐢<\/span><span>Stille og roligt/u);
  assert.match(ready, /<li><span>Anders<\/span><svg[^>]*aria-label="Vært"/);
  assert.match(ready, /<button>Start quiz<\/button>/);
  assert.doesNotMatch(ready, /Vi venter på flere/);
  const waiting = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, canStart: false }));
  assert.match(waiting, /<button disabled="">Start quiz<\/button>/);
  assert.doesNotMatch(waiting, /Vi venter på flere/);
  const participant = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, isHost: false, canStart: true }));
  assert.match(participant, /📝<\/span><span>5 spørgsmål<\/span>.*🐢<\/span><span>Stille og roligt/u);
  assert.match(participant, /Deltagere \(2\)/);
  assert.match(participant, /Venter på, at værten starter quizzen…/);
  assert.doesNotMatch(participant, /Start quiz<\/button>/);
});

test("the replay lobby identifies unanswered invitations and displays the start confirmation", () => {
  const props = {
    roomCode: "0123", participants: ["Vært", "Bo", "Peter", "Freja"],
    pendingNames: ["Peter", "Freja"], numberOfQuestions: 5, scoringMode: "CLASSIC",
  };
  const host = renderToStaticMarkup(createElement(LobbyWaitingRoom, {
    ...props, isHost: true, canStart: true, confirmation: props.pendingNames,
  }));
  assert.equal((host.match(/Afventer svar/g) ?? []).length, 2);
  assert.match(host, /<button>Start quiz<\/button>/);
  assert.match(host, /Ikke alle har svaret endnu/);
  assert.match(host, /Peter og Freja har endnu ikke svaret på invitationen\./);
  assert.match(host, />Vent<\/button>/);
  assert.match(host, />Start alligevel<\/button>/);

  const participant = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, configuring: true }));
  assert.match(participant, /Værten gør en ny quiz klar …/);
  assert.doesNotMatch(participant, /5 spørgsmål|Start quiz<\/button>/);
});

const feedbackQuestion = {
  text: "Hovedstaden i Italien",
  difficulty: "MEDIUM",
  basePoints: 3,
  answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Milano" }, { id: 3, text: "Firenze" }],
};
const multiplayerTiming = { duration: 30_000, endTime: performance.now() + 10_000 };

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
    nextLabel: "Næste spørgsmål",
  });
  assert.match(page, /Spørgsmål 2 af 5<\/p><p class="[^"]*score[^"]*">7 point<\/p>/);
  assert.match(page, /class="[^"]*roundFeedback[^"]*" role="status">.*Korrekt!.*\+3 point.*<h2>Hovedstaden i Italien<\/h2>.*Rom.*Milano.*Firenze.*Næste spørgsmål/);
  assert.match(page, /correctAnswer[^"]*"[^>]*disabled="" aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.equal(page.match(/<button[^>]*disabled/g)?.length, 3);
  assert.doesNotMatch(page, /Vi venter på værten|incorrectAnswer/);
});

test("incorrect final feedback marks the correct answer and the selected answer by id", () => {
  const page = renderFeedback({
    question: { ...feedbackQuestion, answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Rom" }, { id: 3, text: "Milano" }] },
    progress: { current: 5, total: 5 },
    selectedAnswerId: 2,
    feedback: { correct: false, correctAnswerId: 1, pointsEarned: 0 },
    onNext() {},
    nextLabel: "Se resultatet",
  });
  assert.match(page, /aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.match(page, /aria-label="Rom, dit forkerte svar">Rom<span[^>]*>×<\/span>/);
  assert.match(page, /<strong>Forkert!<\/strong>/);
  assert.match(page, /<button[^>]*>Se resultatet<\/button>/);
  assert.doesNotMatch(page, /<button[^>]*disabled[^>]*>Se resultatet<\/button>/);
  assert.doesNotMatch(page, /\+0 point/);
});

test("multiplayer feedback hides the timer and registration status, and a participant waits for the host", () => {
  const page = renderFeedback({
    feedback: { correct: false, correctAnswerId: 1, pointsEarned: 0 },
    timing: multiplayerTiming,
    answerRegistered: true,
  });
  assert.match(page, /role="timer"[^>]*aria-hidden="true"/);
  assert.match(page, /role="status" aria-hidden="true"><strong>Dit svar er registreret/);
  assert.match(page, /Vi venter på værten \.\.\./);
  assert.doesNotMatch(page, /dit forkerte svar|Næste spørgsmål|class="[^"]*score[^"]*"/);
});

test("correct multiplayer feedback displays the correct mark and no points", () => {
  const page = renderFeedback({
    feedback: { correct: true, correctAnswerId: 1 },
    selectedAnswerId: 1,
    timing: multiplayerTiming,
  });
  assert.match(page, /aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.match(page, /<strong>Korrekt!<\/strong>/);
  assert.doesNotMatch(page, /\d+ point/);
});

test("multiplayer feedback marks a wrong answer only when it was registered", () => {
  const props = {
    feedback: { correct: false, correctAnswerId: 1 },
    selectedAnswerId: 2,
    timing: multiplayerTiming,
  };
  const registered = renderFeedback({ ...props, answerRegistered: true });
  assert.match(registered, /feedbackIncorrect[^>]*>.*Forkert!/);
  assert.match(registered, /aria-label="Milano, dit forkerte svar">Milano<span[^>]*>×<\/span>/);
  const timedOut = renderFeedback(props);
  assert.match(timedOut, /feedbackTimeout[^>]*>.*Tiden er gået!/);
  assert.match(timedOut, /aria-label="Rom, rigtigt svar">Rom<span[^>]*>✓<\/span>/);
  assert.doesNotMatch(timedOut, /incorrectAnswer|dit forkerte svar/);
});

test("multiplayer feedback shows opponents under their selected answers and lists missed answers separately", () => {
  const page = renderFeedback({
    timing: multiplayerTiming,
    selectedAnswerId: 1,
    answerRegistered: true,
    feedback: { correct: true, correctAnswerId: 1, opponentAnswers: [
      { name: "Freja", answerId: 1 }, { name: "Lea", answerId: 2 },
      { name: "Peter", answerId: 2 }, { name: "Bo", answerId: null },
    ] },
  });
  assert.match(page, />Rom<span class="[^"]*opponentAnswers[^"]*">.*>Freja<\/span>/);
  assert.match(page, />Milano<span class="[^"]*opponentAnswers[^"]*">.*>Lea<\/span>.*>Peter<\/span>/);
  assert.match(page, /<\/button><\/div><p class="[^"]*missedAnswers[^"]*">.*Nåede ikke at svare: Bo<\/p>/);
  assert.doesNotMatch(renderFeedback({ timing: multiplayerTiming }), /opponentName|missedAnswers/);
});

test("the speed presentation follows the server timeline and reveals all answers with the timer", (t) => {
  let now = 300;
  t.mock.method(performance, "now", () => now);
  const question = { ...feedbackQuestion, category: "Natur" };
  const presentation = {
    difficultyOffset: 1050, questionOffset: 2250, metadataCharacterMillis: 150,
    questionCharacterMillis: 55, difficultyLabel: "Middel",
    duration: 2250 + question.text.length * 55 + 1200,
  };
  const timing = { startTime: presentation.duration, endTime: presentation.duration + 30_000, duration: 30_000 };
  const render = () => renderFeedback({ question, timing, presentation });

  const category = render();
  assert.match(category, /<span class="[^"]*textReveal[^"]*" style="--reveal-end:[\d.]+%;--reveal-width:[\d.]+%">Natur<\/span>/);
  assert.match(category, /class="[^"]*difficulty[^"]*presentationHidden/);
  assert.match(category, /<h2><span class="[^"]*presentationHidden[^"]*" aria-hidden="true">Hovedstaden i Italien/);
  assert.match(category, /class="[^"]*answers[^"]*presentationHidden/);
  assert.doesNotMatch(category, /role="timer"/);
  assert.equal(category.match(/<button[^>]*disabled/g)?.length, 3);

  now = 1350;
  assert.match(render(), /<span class="[^"]*textReveal[^"]*" style="--reveal-end:[\d.]+%;--reveal-width:[\d.]+%">Middel<\/span>/);
  now = 2360;
  const revealing = render();
  assert.match(revealing, /<h2><span class="[^"]*textReveal[^"]*" style="--reveal-end:[\d.]+%;--reveal-width:[\d.]+%">Hovedstaden i Italien<\/span><\/h2>/);
  const revealEnd = Number(revealing.match(/--reveal-end:([\d.]+)%/)[1]);
  now += 110;
  assert.ok(Number(render().match(/--reveal-end:([\d.]+)%/)[1]) > revealEnd);
  assert.doesNotMatch(revealing, /role="timer"/);
  now = timing.startTime - 1000;
  assert.match(render(), /<h2>Hovedstaden i Italien<\/h2>/);
  assert.doesNotMatch(render(), /role="timer"/);
  assert.match(render(), /class="[^"]*answers[^"]*presentationHidden/);
  now = timing.startTime;
  const revealed = render();
  assert.match(revealed, /role="timer"[^>]*><span>30<\/span>/);
  assert.match(revealed, /class="[^"]*answers[^"]*answersReveal/);
  assert.doesNotMatch(revealed, /presentationHidden|<button[^>]*disabled/);
  assert.doesNotMatch(renderFeedback({ timing: multiplayerTiming }), /answersReveal/);
  assert.doesNotMatch(renderFeedback({}), /answersReveal/);
});

test("the question screen shows progress for the question being answered", () => {
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    question: { ...feedbackQuestion, difficulty: "HARD", basePoints: 5, category: "Geografi" },
    progress: { current: 3, total: 5 },
  }));
  assert.match(page, /Spørgsmål 3 af 5.*<progress[^>]*value="3"[^>]*max="5".*<h2>Hovedstaden i Italien/);
  assert.match(page, /Svær<\/span>.*🪙<\/span><span>5 point<\/span>.*<h2>Hovedstaden i Italien/u);
  assert.match(page, /questionCategoryIcon[^>]*>\s*<span>Geografi<\/span>/);
  assert.match(page, /class="[^"]*timerSpace[^"]*"><\/div>/);
  assert.doesNotMatch(page, /role="timer"/);
  assert.match(page, /--face-offset:-300%[^>]*><img[^>]*src="[^"]*difficulty-faces\.png"/);
});

test("the multiplayer timer displays the ring and matching color before the difficulty", (t) => {
  t.mock.method(performance, "now", () => 1000);
  for (const [seconds, color] of [[25, "green"], [15, "orange"], [10, "orange"], [7.5, "red"], [0, "red"]]) {
    const page = renderFeedback({
      question: { ...feedbackQuestion, difficulty: "HARD", basePoints: 4 },
      timing: { duration: 30_000, endTime: performance.now() + seconds * 1000 },
      onLeave() {},
    });
    assert.match(page, new RegExp(`Forlad quiz.*class="[^"]*${color}[^"]*" role="timer"[^>]*><span>${Math.ceil(seconds)}</span>.*Svær`));
    assert.match(page, /<circle[^>]*pathLength="100"/i);
    assert.equal(page.includes("edgeGlow"), seconds > 0 && seconds <= 10);
  }
  const answered = renderFeedback({ timing: { duration: 30_000, endTime: 11_000 }, selectedAnswerId: 2 });
  assert.doesNotMatch(answered, /edgeGlow/);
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
  const page = renderFeedback({
    timing: multiplayerTiming,
    selectedAnswerId: 2,
  });
  assert.match(page, /<button[^>]*disabled=""[^>]*>Rom<\/button>/);
  assert.match(page, /<button[^>]*class="[^"]*selectedAnswer[^"]*"[^>]*disabled="" aria-label="Milano, dit valg">Milano<\/button>/);
  assert.equal((page.match(/selectedAnswer/g) ?? []).length, 1);
  assert.match(page, /aria-hidden="true"><strong>Dit svar er registreret/);
  assert.doesNotMatch(page, /rigtigt svar|dit forkerte svar/);
});

test("the multiplayer question reserves space for the registered answer status before showing it", (t) => {
  t.mock.method(performance, "now", () => 1000);
  const props = {
    question: { ...feedbackQuestion, answers: [{ id: 1, text: "Rom" }] },
    timing: { duration: 30_000, endTime: 11_000 },
    selectedAnswerId: 1,
  };
  const page = renderFeedback({ ...props, answerRegistered: true });
  const waiting = renderFeedback(props);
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
