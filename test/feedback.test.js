import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { difficulties } from "../src/quiz/quizSettings.js";

const vite = await createServer({
  appType: "custom",
  cacheDir: "node_modules/.vite-feedback-tests",
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { default: MultiplayerFlow, LobbyWaitingRoom } = await vite.ssrLoadModule("/src/quiz/multiplayer/MultiplayerFlow.jsx");
const { default: MultiplayerLeaderboard } = await vite.ssrLoadModule("/src/quiz/results/MultiplayerLeaderboard.jsx");
const { default: QuestionScreen } = await vite.ssrLoadModule("/src/quiz/question/QuestionScreen.jsx");
const { API_URL } = await vite.ssrLoadModule("/src/backendConfig.js");
const { default: SingleplayerResultScreen } = await vite.ssrLoadModule("/src/quiz/results/SingleplayerResultScreen.jsx");
const { avatarIds } = await vite.ssrLoadModule("/src/player/avatarCatalog.js");
const { default: DisplayNameField } = await vite.ssrLoadModule("/src/player/DisplayNameField.jsx");
const { readGame, readFeedback } = await vite.ssrLoadModule("/src/quiz/multiplayer/quizConnectionData.js");
const { teamColors } = await vite.ssrLoadModule("/src/theme/index.js");
const { default: ConnectionNotice } = await vite.ssrLoadModule("/src/quiz/multiplayer/ConnectionNotice.jsx");
const quizSession = { sessionId: 7, participantToken: "test-participant" };

test("the neutral avatar catalog contains exactly 36 optional choices", () => {
  assert.deepEqual([...avatarIds].sort(), Array.from({ length: 36 }, (_, index) => `avatar-${String(index + 1).padStart(2, "0")}`));
  assert.deepEqual(avatarIds.slice(0, 5), ["avatar-35", "avatar-17", "avatar-29", "avatar-16", "avatar-01"]);
  const empty = renderToStaticMarkup(createElement(DisplayNameField, { prominent: true }));
  assert.match(empty, /aria-label="Vælg avatar"/);
  assert.match(empty, /maxLength="15"/i);
  assert.match(empty, />0\/15<\/span>/);
  assert.doesNotMatch(empty, /name="avatarId"/);
  const selected = renderToStaticMarkup(createElement(DisplayNameField, { defaultValue: "Peter", avatarId: "avatar-36" }));
  assert.match(selected, /aria-label="Skift avatar"/);
  assert.match(selected, /name="avatarId" value="avatar-36"/);
  assert.match(selected, /avatar-36\.webp/);
  assert.match(selected, />5\/15<\/span>/);
  assert.doesNotMatch(selected, /Fjern avatar/);
});

test("the guest name field uses the profile refresh icon for a selected avatar", () => {
  const field = renderToStaticMarkup(createElement(DisplayNameField, { joinLayout: true, avatarId: "avatar-36", defaultValue: "Peter" }));
  assert.match(field, /aria-label="Skift avatar"[^>]*>.*?refresh\.svg/);
  assert.doesNotMatch(field, /id="display-name-(?:avatar-)?error"/);
});

test("the guest name field shows only the missing avatar after a join attempt with a valid name", () => {
  const field = renderToStaticMarkup(createElement(DisplayNameField, {
    joinLayout: true, showValidation: true, defaultValue: "Peter",
  }));
  assert.match(field, /aria-describedby="display-name-avatar-error"/);
  assert.match(field, /id="display-name-avatar-error"[^>]*role="alert">Vælg avatar<\/p>/);
  assert.doesNotMatch(field, /Vælg et navn/);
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
  const final = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players }));

  assert.match(host, /<h2>Stilling efter 5\/10 spørgsmål<\/h2>/);
  assert.doesNotMatch(host, /Pointtavle|trophy\.svg/);
  const standingsPattern = /<ol[^>]*role="list">.*?<\/ol>/;
  const standings = host.match(standingsPattern)?.[0];
  assert.ok(standings);
  assert.equal(standings, guest.match(standingsPattern)?.[0]);
  assert.equal(standings, final.match(standingsPattern)?.[0]);
  for (const { name, rank, score } of players) {
    assert.match(standings, new RegExp(`data-rank="${rank}"[^>]*>(?:(?!</li>).)*<strong[^>]*><span>${name}</span></strong><span[^>]*>${score} point</span>`));
  }
  assert.ok(host.indexOf("Anders") < host.indexOf("Freja") && host.indexOf("Lea") < host.indexOf("Peter"));
  assert.match(host, /<button[^>]*>(?:(?!<\/button>).)*>Fortsæt quizzen<\/span><\/span><\/button>/);
  assert.match(guest, /<span>Venter på værten\.\.\.<\/span>/);
  assert.doesNotMatch(guest, /<button/);
  const activeGuest = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, progress, onHome() {}, leaveRole: "participant" }));
  assert.match(activeGuest, /aria-haspopup="dialog"[^>]*>.*Forlad quiz<\/button>/);
  assert.match(activeGuest, /<header class="[^"]*quizToolbar[^"]*"><button[^>]*aria-haspopup="dialog"[^>]*>.*Forlad quiz<\/button>/);
  assert.ok(activeGuest.indexOf("Forlad quiz") < activeGuest.indexOf("Stilling efter"));
  assert.doesNotMatch(activeGuest, />Fortsæt quizzen<\/span><\/span><\/button>/);
});

const teamRows = [
  { teamNumber: 3, name: "WWWWWWWWWWWWWWW", rank: 1, score: 1575, members: [
    { name: "WWWWWWWWWWWWWW1", score: 1925, avatarId: "avatar-03", leftGame: true },
    { name: "Anna", score: 1225, avatarId: null, leftGame: false },
  ] },
  { teamNumber: 1, name: "Øst", rank: 1, score: 1575, members: [
    { name: "Bo", score: 1575, avatarId: "avatar-01", leftGame: false },
  ] },
  { teamNumber: 2, name: "Nord", rank: 2, score: 800, members: [
    { name: "Ida", score: 800, avatarId: null, leftGame: true },
  ] },
];

test("team standings keep server order, tied ranks and all members in both phases and replay", () => {
  const progress = { current: 5, total: 10 };
  const interim = readGame("LEADERBOARD", { rows: teamRows, progress });
  const final = readGame("QUIZ_FINISHED", { rows: teamRows });
  const render = (game, actions) => renderToStaticMarkup(createElement(MultiplayerLeaderboard, {
    players: game.rows, progress: game.progress, ...actions,
  }));
  const host = render(interim, { onContinue() {} });
  const guest = render(interim);
  const result = render(final, { onReplay() {} });
  const invitation = render(final, { onAcceptReplay() {}, onDeclineReplay() {} });
  assert.match(host, /Stilling efter 5\/10 spørgsmål.*Fortsæt quizzen/);
  assert.match(guest, /Venter på værten/);
  assert.doesNotMatch(guest, /Fortsæt quizzen/);
  assert.match(result, /Slutstilling.*>Spil igen</);
  assert.match(invitation, /Spil igen\?.*>Ja<.*>Nej</);

  const standings = host.match(/<ol\b.*?<\/ol>/)[0];
  for (const page of [guest, result, invitation]) assert.ok(page.includes(standings));
  assert.doesNotMatch(standings, /<details|aria-expanded/);
  const rows = standings.match(/<li[^>]*data-rank="\d+">.*?<\/ul><\/li>/g);
  assert.equal(rows.length, teamRows.length);
  for (const [i, team] of teamRows.entries()) {
    const row = rows[i];
    assert.ok(row.includes(`data-rank="${team.rank}"`));
    assert.ok(row.includes(teamColors[team.teamNumber - 1]));
    assert.ok(row.includes(`<strong>${team.name}</strong>`));
    const scores = [...row.matchAll(/>(\d+) point</g)].map(match => Number(match[1]));
    assert.deepEqual(scores, [team.score, ...team.members.map(member => member.score)]);
    const members = row.match(/<li>.*?<\/li>/g);
    assert.equal(members.length, team.members.length);
    for (const [j, member] of team.members.entries()) {
      assert.ok(members[j].includes(member.name));
      assert.equal(members[j].includes("Udtrådt"), member.leftGame);
      assert.equal(members[j].includes("<img"), Boolean(member.avatarId));
      if (member.avatarId) assert.ok(members[j].includes(member.avatarId + ".webp"));
    }
  }
});

function renderMultiplayerResult(rows) {
  const players = rows.map(([name, score, rank]) => ({ name, score, rank }));
  return renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players }));
}

test("the multiplayer result shows one row per player and offers only the home button", () => {
  const page = renderMultiplayerResult([["Anders", 3871.2, 1], ["Pedro", 11, 2]]);
  assert.match(page, /<h2[^>]*>Slutstilling<\/h2>/);
  assert.match(page, /aria-hidden="true">1\.<\/span><span[^>]*>1\. plads<\/span>/);
  assert.match(page, /aria-hidden="true">2\.<\/span><span[^>]*>2\. plads<\/span>/);
  assert.doesNotMatch(page, /medal-(?:gold|silver|bronze)/);
  assert.match(page, /<li[^>]*data-rank="1">.*?<strong[^>]*><span>Anders<\/span><\/strong><span[^>]*>3871 point<\/span>/);
  assert.match(page, /<li[^>]*data-rank="2">.*?<strong[^>]*><span>Pedro<\/span><\/strong><span[^>]*>11 point<\/span>/);
  assert.match(page, /hourglass\.svg[^]*?Bliv her, hvis I spiller igen/);
  assert.doesNotMatch(page, /Du behøver ikke indtaste rumkoden igen\./);
  assert.match(page, /<button[^>]*class="[^"]*returnLink[^"]*"[^>]*>(?:(?!<\/button>).)*>Forlad rummet<\/span><\/span><\/button>/);
  assert.equal(page.match(/<button\b/g)?.length, 1);
  assert.doesNotMatch(page, /data-rank="3"|<table|Antal spørgsmål|Dine point|Stilling efter|Fortsæt quizzen/);
});

test("the standings preserve the complete text of long names", () => {
  const page = renderMultiplayerResult([
    ["Alexander Kristensen", 12345, 1],
    ["Supercalifragilisticexpialidocious", 3662, 2],
  ]);
  assert.match(page, /<strong[^>]*><span>Alexander Kristensen<\/span><\/strong><span[^>]*>12345 point<\/span>/);
  assert.match(page, /<strong[^>]*><span>Supercalifragilisticexpialidocious<\/span><\/strong><span[^>]*>3662 point<\/span>/);
});

test("the final leaderboard offers the host a replay and lets invited participants answer", () => {
  const players = [{ name: "Vært", rank: 1, score: 10 }, { name: "Peter", rank: 2, score: 8 }];
  const host = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, onReplay() {} }));
  assert.match(host, />Spil igen<\/span><\/span><\/button>/);
  assert.match(host, /<button[^>]*class="[^"]*returnLink[^"]*"[^>]*>(?:(?!<\/button>).)*>Forlad rummet<\/span><\/span><\/button>/);
  assert.doesNotMatch(host, /Bliv her|>(?:Ja|Nej)<\/span><\/span><\/button>/);
  const guest = renderToStaticMarkup(createElement(MultiplayerLeaderboard, {
    players, onAcceptReplay() {}, onDeclineReplay() {},
  }));
  assert.match(guest, /<h3>Spil igen\?<\/h3>/);
  assert.match(guest, />Ja<\/span><\/span><\/button>/);
  assert.match(guest, />Nej<\/span><\/span><\/button>/);
  assert.doesNotMatch(guest, /Bliv her|>Spil igen<\/span><\/span><\/button>/);
  const disconnected = renderToStaticMarkup(createElement(MultiplayerLeaderboard, { players, actionsDisabled: true }));
  assert.doesNotMatch(disconnected, /Bliv her/);
});

test("the result gives tied players the same rank and ranks distinct scores consecutively", () => {
  const page = renderMultiplayerResult([
    ["Anders", 15, 1], ["Freja", 12, 2], ["Lea", 12, 2], ["Peter", 9, 3], ["Noah", 9, 3],
    ["Mor", 6, 4], ["Liv", 5, 5], ["Alma", 4, 6], ["Ib", 4, 6], ["Bo", 0, 7],
  ]);
  const rows = page.match(/<li [^>]+>.*?<\/li>/g);
  assert.equal(rows.length, 10);
  assert.match(rows[1], /data-rank="2".*<strong[^>]*><span>Freja<\/span><\/strong>/);
  assert.match(rows[2], /data-rank="2".*<strong[^>]*><span>Lea<\/span><\/strong>/);
  assert.match(rows[3], /data-rank="3".*<strong[^>]*><span>Peter<\/span><\/strong>/);
  assert.match(rows[4], /data-rank="3".*<strong[^>]*><span>Noah<\/span><\/strong>/);
  assert.match(rows[9], /data-rank="7">.*<strong[^>]*><span>Bo<\/span><\/strong>/);
});

test("third place follows a tie for second when the score is distinct", () => {
  const leaders = [["Gertrud", 15, 1], ["Værtus", 6, 2], ["Egon", 6, 2]];
  const bronze = renderMultiplayerResult([...leaders, ["Gunnar", 3, 3]]);
  assert.match(bronze, /<li[^>]*data-rank="3">(?:(?!<\/li>).)*<strong[^>]*><span>Gunnar<\/span><\/strong>/);

  const silver = renderMultiplayerResult([...leaders, ["Gunnar", 6, 2]]);
  assert.equal(silver.match(/data-rank="2"/g)?.length, 3);
  assert.doesNotMatch(silver, /data-rank="3"/);
});

test("the result shows shared third place and only first place when everyone ties", () => {
  const page = renderMultiplayerResult([["Anders", 15, 1], ["Pedro", 11, 2], ["Lea", 9, 3], ["Freja", 9, 3], ["Peter", 2, 4]]);
  assert.equal(page.match(/data-rank="3"/g)?.length, 2);
  assert.match(page, /data-rank="4">(?:(?!<\/li>).)*<strong[^>]*><span>Peter<\/span><\/strong>/);

  const tied = renderMultiplayerResult(Array.from({ length: 10 }, (_, index) => [`Spiller ${index + 1}`, 0, 1]));
  assert.equal(tied.match(/data-rank="1"/g)?.length, 10);
  assert.equal(tied.match(/>0 point<\/span>/g)?.length, 10);
  assert.doesNotMatch(tied, /<table/);
});

test("the multiplayer lobby offers confirmed leave and initially disables the host's start button", () => {
  const room = { ...quizSession, roomCode: "0123", numberOfQuestions: 10 };
  const host = renderToStaticMarkup(createElement(MultiplayerFlow, { room: { ...room, isHost: true } }));
  const participant = renderToStaticMarkup(createElement(MultiplayerFlow, { room }));

  assert.doesNotMatch(host + participant, /Er alle klar\?|Del koden med de andre/);
  assert.match(host, /Rumkode <strong><span>0<\/span><span>1<\/span><span>2<\/span><span>3<\/span><\/strong>/);
  assert.match(host, /<img[^>]*question\.svg[^>]*\/><span>10 spørgsmål<\/span>/);
  assert.match(host, /Deltagere \(0\)/);
  assert.doesNotMatch(host, /Session ID|Venter på, at værten starter quizzen/);
  assert.match(host, /<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*>Start quiz<\/span><\/span><\/button>/);
  assert.match(host, /Genopretter forbindelsen/);
  assert.match(host, /<button[^>]*aria-haspopup="dialog"[^>]*>.*Forlad rum<\/button>/);
  assert.match(host, /<dialog[^>]*>[\s\S]*Forlade rummet\?/);
  assert.doesNotMatch(participant, />Start quiz<\/span><\/span><\/button>/);
  assert.doesNotMatch(host, /Vis kategorier/);
  assert.match(participant, /<button[^>]*aria-haspopup="dialog"[^>]*>(?:(?!<\/button>).)*>Vis kategorier<\/span>/);
  assert.doesNotMatch(participant, /Vi venter på flere/);
  assert.match(participant, /<img[^>]*question\.svg[^>]*\/><span>10 spørgsmål<\/span>/);
  assert.doesNotMatch(participant, /Venter på, at værten starter quizzen…/);
  assert.match(participant, /<button[^>]*aria-haspopup="dialog"[^>]*>.*Forlad rum<\/button>/);
  assert.match(participant, /Genopretter forbindelsen/);
  assert.match(participant, /<dialog[^>]*>[\s\S]*Forlade rummet\?/);
  assert.doesNotMatch(host + participant, /Forlad quiz|Tænk hurtigt|Stille og roligt|classic\.svg|speed\.svg/);
});

test("lobby shows the correct waiting state and enables start only when allowed by the server", () => {
  const props = { roomCode: "0123", isHost: true, participants: ["Anders", "Freja"], numberOfQuestions: 5 };
  const ready = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, canStart: true }));
  assert.match(ready, /Deltagere \(2\)/);
  assert.match(ready, /<img[^>]*question\.svg[^>]*\/><span>5 spørgsmål<\/span>/);
  assert.match(ready, /<ul[^>]*><li[^>]*><span>Anders<\/span><img[^>]*crown\.svg[^>]*alt="Vært"[^>]*\/><\/li><li[^>]*><span>Freja<\/span><\/li>/);
  assert.match(ready, /<button(?:(?!disabled)[^>])*?>(?:(?!<\/button>).)*>Start quiz<\/span><\/span><\/button>/);
  assert.doesNotMatch(ready, /Vi venter på flere/);
  const waiting = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, canStart: false }));
  assert.match(waiting, /<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*>Start quiz<\/span><\/span><\/button>/);
  assert.doesNotMatch(waiting, /Vi venter på flere/);
  const participant = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, isHost: false, canStart: true }));
  assert.match(participant, /<img[^>]*question\.svg[^>]*\/><span>5 spørgsmål<\/span>/);
  assert.match(participant, /Deltagere \(2\)/);
  assert.match(participant, /<ul[^>]*><li[^>]*><span>Anders<\/span><img[^>]*crown\.svg[^>]*alt="Vært"[^>]*\/><\/li><li[^>]*><span>Freja<\/span><\/li>/);
  assert.match(participant, /Venter på, at værten starter quizzen…/);
  assert.doesNotMatch(participant, /Start quiz<\/span><\/span><\/button>/);
});

test("the replay lobby identifies unanswered invitations and displays the start confirmation", () => {
  const props = {
    roomCode: "0123", participants: ["Vært", "Bo", "Peter", "Freja"],
    pendingNames: ["Peter", "Freja"], numberOfQuestions: 5,
  };
  const host = renderToStaticMarkup(createElement(LobbyWaitingRoom, {
    ...props, isHost: true, canStart: true, confirmation: props.pendingNames,
  }));
  assert.equal((host.match(/Afventer svar/g) ?? []).length, 2);
  assert.match(host, /<button(?:(?!disabled)[^>])*?>(?:(?!<\/button>).)*>Start quiz<\/span><\/span><\/button>/);
  assert.match(host, /Ikke alle har svaret endnu/);
  assert.match(host, /Peter og Freja har endnu ikke svaret på invitationen\./);
  assert.match(host, />Vent<\/span><\/span><\/button>/);
  assert.match(host, />Start alligevel<\/span><\/span><\/button>/);

  const participant = renderToStaticMarkup(createElement(LobbyWaitingRoom, { ...props, configuring: true }));
  assert.match(participant, /Værten gør en ny quiz klar …/);
  assert.doesNotMatch(participant, /5 spørgsmål|Start quiz<\/span><\/span><\/button>/);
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

const teamQuestion = {
  question: { ...feedbackQuestion, id: 8 }, progress: { current: 2, total: 5 },
  serverTime: 50_000, answerStart: 35_000, deadline: 65_000,
  teamNumber: 8, teamName: "WWWWWWWWWWWWWWW",
};

test("a team question shows the player's colour, progress and timer without points", () => {
  const game = readGame("QUESTION", teamQuestion);
  const page = renderFeedback({ ...game, multiplayer: true, totalScore: 875 });
  assert.ok(page.includes(`style="color:${teamColors[7]}">${teamQuestion.teamName}</p>`));
  assert.match(page, /Spørgsmål .*2\/5.*<progress[^>]*value="2"[^>]*max="5".*role="timer"/);
  assert.doesNotMatch(page, /\d+ point|trophy\.svg|opponentName/);
});

test("live and restored team feedback show all 15 other players on one answer with their own colours", t => {
  t.mock.method(performance, "now", () => 5000);
  const opponentAnswers = Array.from({ length: 15 }, (_, i) => ({
    name: "WWWWWWWWWWWWW" + String(i + 1).padStart(2, "0"), answerId: 1, teamNumber: i % 8 + 1,
  }));
  const feedback = { correct: false, correctAnswerId: 1, nextAction: "NEXT_QUESTION", opponentAnswers };
  const question = { ...teamQuestion, selectedAnswerId: 2, answerRegistered: true };
  const live = { ...readGame("QUESTION", question), ...readFeedback(feedback) };
  const restored = readGame("QUESTION", { ...question, feedback });
  assert.deepEqual(restored, live);
  const page = renderFeedback({ ...restored, multiplayer: true, onNext() {} });
  const correct = page.match(/<button[^>]*aria-label="Rom, rigtigt svar[^"]*">.*?<\/button>/)[0];
  assert.match(correct, /answerMark[^>]*correct\.svg/);
  assert.equal(page.match(/opponentName/g).length, 15);
  for (const { name, teamNumber } of opponentAnswers) {
    assert.ok(correct.includes(`--color-name-surface:${teamColors[teamNumber - 1]}">${name}</span>`));
  }
  assert.match(page, /Milano, dit forkerte svar.*answerMark[^>]*close\.svg.*>Næste</);
  assert.doesNotMatch(page, /\d+ point|\[object Object\]/);
});

test("invalid team metadata is rejected in questions, feedback and standings", () => {
  for (const changes of [{ teamName: undefined }, { teamNumber: undefined }, { teamNumber: 9 }]) {
    assert.throws(() => readGame("QUESTION", { ...teamQuestion, ...changes }), /Invalid question/);
  }
  assert.throws(() => readFeedback({
    correct: true, correctAnswerId: 1, nextAction: "NEXT_QUESTION",
    opponentAnswers: [{ name: "Bo", answerId: 1, teamNumber: 0 }],
  }), /Invalid feedback/);
  const member = teamRows[0].members[0];
  for (const changes of [{ teamNumber: 9 }, { members: [] }, { members: [{ ...member, score: "925" }] },
    { members: [{ ...member, leftGame: "true" }] }]) {
    assert.throws(() => readGame("QUIZ_FINISHED", { rows: [{ ...teamRows[0], ...changes }] }), /Invalid standings/);
  }
});

test("server snapshots restore a registered answer without restarting the current deadline", () => {
  const state = readGame("QUESTION", {
    question: { ...feedbackQuestion, id: 8 }, progress: { current: 2, total: 5 },
    serverTime: 50_000, answerStart: 35_000, deadline: 65_000,
    selectedAnswerId: 2, answerRegistered: true,
    feedback: { correct: false, correctAnswerId: 1, nextAction: "NEXT_QUESTION" },
  }, 45_000);
  assert.deepEqual(state.timing, { duration: 30_000, startTime: -10_000, endTime: 20_000 });
  const page = renderFeedback(state);
  assert.match(page, /Milano, dit forkerte svar/);
  assert.doesNotMatch(page, /For langsom!/);
  assert.equal(state.nextLabel, "Næste");
});

test("late team snapshots preserve large answer IDs, progress and the final action", () => {
  const answers = feedbackQuestion.answers.map((answer, i) => ({ ...answer, id: 2 ** 52 + 50 + i }));
  for (const [current, total] of [[21, 30], [30, 30], [33, 50], [50, 50]]) {
    const snapshot = {
      ...teamQuestion, progress: { current, total }, question: { ...teamQuestion.question, answers },
      selectedAnswerId: answers[1].id, answerRegistered: true,
      feedback: { correct: false, correctAnswerId: answers[0].id,
        nextAction: current === total ? "SHOW_RESULT" : "NEXT_QUESTION" },
    };
    const restored = readGame("QUESTION", JSON.parse(JSON.stringify(snapshot)), 45_000);
    const page = renderFeedback({ ...restored, multiplayer: true, onNext() {} });
    assert.ok(page.includes(`${current}/${total}`));
    assert.match(page, /Rom, rigtigt svar/);
    assert.match(page, /Milano, dit forkerte svar/);
    assert.equal(restored.nextLabel, current === total ? "Se resultatet" : "Næste");
  }
});

test("a restored active question does not contain feedback or an unregistered selection", () => {
  const state = readGame("QUESTION", {
    question: { ...feedbackQuestion, id: 8 }, progress: { current: 2, total: 5 },
    serverTime: 50_000, answerStart: 35_000, deadline: 65_000, answerRegistered: false,
  }, 45_000);
  assert.equal(state.feedback, undefined);
  assert.equal(state.selectedAnswerId, undefined);
  assert.equal(state.answerRegistered, false);
});

test("a registered answer locks the available options even if its local selection was replaced", () => {
  const page = renderFeedback({ multiplayer: true, timing: multiplayerTiming, answerRegistered: true });
  assert.equal(page.match(/<button[^>]*disabled/g)?.length, 3);
  assert.match(page, /Dit svar er registreret/);
});

test("connection notices use server status, preserve the hourglass and offer the solo choice", () => {
  const wait = renderToStaticMarkup(createElement(ConnectionNotice, { connected: true,
    presence: { hostDeadline: performance.now() + 60_000 } }));
  assert.match(wait, /Værten har mistet forbindelsen/);
  assert.match(wait, /hourglass\.svg/);
  assert.match(wait, /60 s/);
  const transfer = renderToStaticMarkup(createElement(ConnectionNotice, { connected: true,
    presence: { newHost: "Freja" } }));
  assert.match(transfer, /Freja er ny vært/);
  assert.doesNotMatch(transfer, /<button/);
  const solo = renderToStaticMarkup(createElement(ConnectionNotice, { connected: true,
    presence: { soloChoice: true, newHost: "Freja" } }));
  assert.match(solo, /Freja er ny vært/);
  assert.match(solo, /Fortsæt alene/);
  assert.match(solo, /Afslut quiz/);
  assert.equal(renderToStaticMarkup(createElement(ConnectionNotice, { connected: true })), "");
});

test("correct singleplayer feedback keeps the question and answers, and shows points and the next action", () => {
  const page = renderFeedback({
    timing: multiplayerTiming,
    answerRegistered: true,
    feedback: { correct: true, correctAnswerId: 1, pointsEarned: 3 },
    selectedAnswerId: 1,
    totalScore: 7,
    onNext() {},
    nextLabel: "Næste",
  });
  assert.match(page, /Spørgsmål <span class="[^"]*gameCounterNumber[^"]*">2\/5<\/span><\/p><p class="[^"]*gameScore[^"]*"><img[^>]*trophy\.svg[^>]*\/>7 point<\/p>/);
  assert.match(page, /<h2>Hovedstaden i Italien<\/h2>.*Rom.*Milano.*Firenze.*class="[^"]*roundFeedback[^"]*" role="status"><strong class="[^"]*visuallyHidden[^"]*">Korrekt!<\/strong><span>\+3 point<\/span>.*>Næste<\/span>/);
  assert.match(page, /class="[^"]*\b_correct_[^"]*"[^>]*disabled="" aria-label="Rom, rigtigt svar">[^]*?Rom<\/span><img[^>]*answerMark[^>]*correct\.svg[^>]*\/>/);
  assert.equal(page.match(/<button[^>]*disabled/g)?.length, 3);
  assert.doesNotMatch(page, /Venter på værten|\b_incorrect_/);
});

test("incorrect final feedback marks the correct answer and the selected answer by id", () => {
  const page = renderFeedback({
    timing: multiplayerTiming,
    answerRegistered: true,
    question: { ...feedbackQuestion, answers: [{ id: 1, text: "Rom" }, { id: 2, text: "Rom" }, { id: 3, text: "Milano" }] },
    progress: { current: 5, total: 5 },
    selectedAnswerId: 2,
    feedback: { correct: false, correctAnswerId: 1, pointsEarned: 0 },
    onNext() {},
    nextLabel: "Se resultatet",
  });
  assert.match(page, /aria-label="Rom, rigtigt svar">[^]*?Rom<\/span><img[^>]*answerMark[^>]*correct\.svg[^>]*\/>/);
  assert.match(page, /aria-label="Rom, dit forkerte svar">[^]*?Rom<\/span><img[^>]*answerMark[^>]*close\.svg[^>]*\/>/);
  assert.match(page, /role="status"><strong class="[^"]*visuallyHidden[^"]*">Forkert!<\/strong>/);
  assert.match(page, /<button[^>]*>(?:(?!<\/button>).)*Se resultatet<\/span><\/span><\/button>/);
  assert.doesNotMatch(page, /<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*Se resultatet/);
  assert.doesNotMatch(page, /\+0 point/);
});

test("singleplayer timeout shows the correct answer and lets the player continue", () => {
  const page = renderFeedback({
    timing: multiplayerTiming,
    selectedAnswerId: 2,
    feedback: { correct: false, timedOut: true, correctAnswerId: 1, pointsEarned: 0 },
    onNext() {},
  });
  assert.match(page, /role="status"[^>]*>.*For langsom!/);
  assert.match(page, /aria-label="Rom, rigtigt svar"/);
  assert.match(page, />Næste<\/span>/);
  assert.doesNotMatch(page, /dit forkerte svar|Venter på værten|Venter på de øvrige spillere/);
});

test("multiplayer feedback hides the timer and registration status, and a participant waits for the host", () => {
  const page = renderFeedback({
    feedback: { correct: false, correctAnswerId: 1, pointsEarned: 0 },
    multiplayer: true,
    timing: multiplayerTiming,
    answerRegistered: true,
  });
  assert.match(page, /role="timer"[^>]*aria-hidden="true"/);
  assert.match(page, /role="status" aria-hidden="true"><strong>Dit svar er registreret/);
  assert.match(page, /class="[^"]*hostWaiting[^"]*"><img[^>]*waitingIcon[^>]*hourglass\.svg[^>]*alt=""[^>]*\/><span>Venter på værten\.\.\.<\/span>/);
  assert.doesNotMatch(page, /dit forkerte svar|>Næste<\/span>|class="[^"]*score[^"]*"/);
});

test("correct multiplayer feedback displays the correct mark and no points", () => {
  const page = renderFeedback({
    feedback: { correct: true, correctAnswerId: 1 },
    selectedAnswerId: 1,
    multiplayer: true,
    timing: multiplayerTiming,
  });
  assert.match(page, /aria-label="Rom, rigtigt svar">(?:(?!<\/button>).)*<img[^>]*answerMark[^>]*correct\.svg[^>]*\/>/);
  assert.match(page, /<strong class="[^"]*visuallyHidden[^"]*">Korrekt!<\/strong>/);
  assert.match(page, /class="[^"]*feedbackMessage[^"]*visuallyHidden[^"]*"/);
  assert.doesNotMatch(page, /\d+ point/);
});

test("multiplayer feedback marks a wrong answer only when it was registered", () => {
  const props = {
    feedback: { correct: false, correctAnswerId: 1 },
    selectedAnswerId: 2,
    multiplayer: true,
    timing: multiplayerTiming,
  };
  const registered = renderFeedback({ ...props, answerRegistered: true });
  assert.match(registered, /feedbackIncorrect[^>]*>.*<strong class="[^"]*visuallyHidden[^"]*">Forkert!<\/strong>/);
  assert.match(registered, /aria-label="Milano, dit forkerte svar">(?:(?!<\/button>).)*<img[^>]*answerMark[^>]*close\.svg[^>]*\/>/);
  assert.doesNotMatch(registered, /For langsom!/);
  const timedOut = renderFeedback(props);
  assert.match(timedOut, /timerSpace[^>]*><p class="[^"]*timeoutBanner[^"]*" role="status"><img[^>]*timer\.svg[^>]*\/><span>For langsom!<\/span><\/p><\/div>/);
  assert.doesNotMatch(timedOut, /role="timer"|Tiden er gået!|missedAnswers/);
  assert.match(timedOut, /class="[^"]*feedbackMessage[^"]*visuallyHidden[^"]*"/);
  assert.match(timedOut, /aria-label="Rom, rigtigt svar">(?:(?!<\/button>).)*<img[^>]*answerMark[^>]*correct\.svg[^>]*\/>/);
  assert.doesNotMatch(timedOut, /\b_incorrect_|dit forkerte svar/);
});

test("multiplayer feedback shows opponents under their selected answers and lists missed answers separately", () => {
  const page = renderFeedback({
    multiplayer: true,
    timing: multiplayerTiming,
    selectedAnswerId: 1,
    answerRegistered: true,
    feedback: { correct: true, correctAnswerId: 1, opponentAnswers: [
      { name: "Freja", answerId: 1 }, { name: "Lea", answerId: 2 },
      { name: "Peter", answerId: 2 }, { name: "Bo", answerId: null },
    ] },
  });
  assert.match(page, />Rom<\/span><span class="[^"]*opponentAnswers[^"]*">.*>Freja<\/span>/);
  assert.match(page, />Milano<\/span><span class="[^"]*opponentAnswers[^"]*">.*>Lea<\/span>.*>Peter<\/span>/);
  assert.match(page, /<footer[^>]*><p class="[^"]*missedAnswers[^"]*"><img[^>]*timer\.svg[^>]*\/><span>Bo nåede ikke at svare<\/span><\/p>/);
  assert.doesNotMatch(page, /For langsom!/);
  assert.doesNotMatch(renderFeedback({ multiplayer: true, timing: multiplayerTiming }), /opponentAnswers|opponentName|missedAnswers/);
});

test("a timeout retains one message about missed opponents and avoids repeating the player's deadline error", () => {
  const page = renderFeedback({
    multiplayer: true,
    timing: multiplayerTiming,
    answerRegistered: false,
    error: "Dit svar blev ikke registreret, fordi svartiden er udløbet.",
    feedback: { correct: false, correctAnswerId: 1, opponentAnswers: [
      { name: "Pedro", answerId: null },
      { name: "Lea", answerId: null },
      { name: "Freja", answerId: null },
    ] },
  });
  assert.match(page, /Pedro, Lea og Freja nåede ikke at svare/);
  assert.equal((page.match(/nåede ikke at svare/g) ?? []).length, 1);
  assert.equal((page.match(/For langsom!/g) ?? []).length, 1);
  assert.doesNotMatch(page, /Tiden er gået!|role="alert"|Dit svar blev ikke registreret/);

  const otherError = renderFeedback({
    multiplayer: true,
    timing: multiplayerTiming,
    error: "Ugyldig runde.",
    feedback: { correct: false, correctAnswerId: 1 },
  });
  assert.match(otherError, /role="alert">Ugyldig runde\./);
});

test("the timeout banner requires server feedback and does not replace a registered late answer", (t) => {
  t.mock.method(performance, "now", () => 30_001);
  const timing = { duration: 30_000, endTime: 30_000 };
  const props = { timing, selectedAnswerId: 2, onNext() {} };
  const awaitingFeedback = renderFeedback(props);
  assert.match(awaitingFeedback, /role="timer"[^>]*><span>0<\/span>/);
  assert.doesNotMatch(awaitingFeedback, /For langsom!/);

  const registered = renderFeedback({ ...props, answerRegistered: true,
    feedback: { correct: false, correctAnswerId: 1, opponentAnswers: [{ name: "Napoleon", answerId: null }] } });
  assert.doesNotMatch(registered, /For langsom!/);
  assert.match(registered, /Napoleon nåede ikke at svare/);
  assert.match(registered, /aria-label="Milano, dit forkerte svar"/);
  assert.match(registered, />Næste<\/span>/);

  const nextQuestion = renderFeedback({ timing: { duration: 30_000, endTime: 60_001 } });
  assert.match(nextQuestion, /role="timer"[^>]*><span>30<\/span>/);
  assert.doesNotMatch(nextQuestion, /For langsom!|missedAnswers/);
});

test("the multiplayer presentation shows the category and begins revealing difficulty immediately", (t) => {
  let now = -100;
  t.mock.method(performance, "now", () => now);
  const question = { ...feedbackQuestion, category: "Natur" };
  const presentation = {
    difficultyOffset: 0, questionOffset: 1200, metadataCharacterMillis: 150,
    questionCharacterMillis: 55, difficultyLabel: "Middel",
    duration: 1200 + question.text.length * 55 + 1200,
  };
  const timing = { startTime: presentation.duration, endTime: presentation.duration + 30_000, duration: 30_000 };
  const render = () => renderFeedback({ question, timing, presentation });

  const category = render();
  const categoryMarkup = /<p class="[^"]*questionCategory[^"]*">.*?<\/p>/;
  assert.match(category, /<p class="[^"]*questionCategory[^"]*"><img[^>]*src="[^"]+"[^>]*alt=""[^>]*\/><span>Natur<\/span><\/p>/);
  assert.doesNotMatch(category.match(categoryMarkup)[0], /textReveal|presentationHidden|aria-hidden="true"/);
  assert.doesNotMatch(category, /class="[^"]*difficulty[^"]*presentationHidden/);
  const initialDifficultyReveal = category.match(/<span class="[^"]*textReveal[^"]*" style="--reveal-end:([\d.]+)%;--reveal-width:[\d.]+%">Middel<\/span>/);
  assert.ok(Number(initialDifficultyReveal?.[1]) > 0);
  assert.match(category, /<h2><span class="[^"]*presentationHidden[^"]*" aria-hidden="true">Hovedstaden i Italien/);
  assert.match(category, /class="[^"]*answers[^"]*presentationHidden/);
  assert.doesNotMatch(category, /role="timer"/);
  assert.equal(category.match(/<button[^>]*disabled/g)?.length, 3);

  now = 300;
  assert.equal(render().match(categoryMarkup)[0], category.match(categoryMarkup)[0]);
  assert.ok(Number(render().match(/--reveal-end:([\d.]+)%/)?.[1]) > Number(initialDifficultyReveal[1]));
  now = 900;
  assert.match(render(), /<span>Middel<\/span>/);
  assert.match(render(), /<h2><span class="[^"]*presentationHidden[^" ]*" aria-hidden="true">Hovedstaden i Italien/);
  now = 1200;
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
  assert.equal(revealed.match(categoryMarkup)[0], category.match(categoryMarkup)[0]);
  assert.match(revealed, /role="timer"[^>]*><span>30<\/span>/);
  assert.match(revealed, /class="[^"]*answers[^"]*answersReveal/);
  assert.doesNotMatch(revealed, /presentationHidden|<button[^>]*disabled/);
  assert.doesNotMatch(renderFeedback({ multiplayer: true, timing: multiplayerTiming }), /answersReveal/);
  assert.doesNotMatch(renderFeedback({}), /answersReveal/);
});

test("the question screen shows progress for the question being answered", () => {
  const page = renderToStaticMarkup(createElement(QuestionScreen, {
    question: { ...feedbackQuestion, difficulty: "HARD", basePoints: 2_000, category: "Geografi" },
    progress: { current: 3, total: 5 },
    timing: multiplayerTiming,
  }));
  assert.match(page, /Spørgsmål <span[^>]*>3\/5.*<progress[^>]*value="3"[^>]*max="5".*<h2>Hovedstaden i Italien/);
  assert.match(page, /Svær<\/span>.*<h2>Hovedstaden i Italien/);
  assert.doesNotMatch(page, /Op til|\/point\.svg/);
  assert.match(page, /questionCategoryIcon[^>]*icons\/geography\.svg[^>]*>\s*<span>Geografi<\/span>/);
  assert.match(page, /role="timer"/);
  assert.doesNotMatch(page, /Venter på de øvrige spillere/);
  const difficulty = page.match(/class="[^"]*difficultyIndicator[^"]*" aria-hidden="true"[^>]*>.*?<\/span>/)[0];
  assert.match(difficulty, /--face-offset:-300%[^>]*><img[^>]*difficulty-faces\.png/);
  assert.equal((page.match(/class="[^"]*segments[^"]*"/g) ?? []).length, 1);
});

test("both quiz modes group the category and difficulty badges above the question", () => {
  for (const multiplayer of [false, true]) {
    for (const { value, label } of difficulties) {
      const question = { ...feedbackQuestion, category: "Geografi", difficulty: value };
      const page = renderFeedback({ multiplayer, question, timing: multiplayerTiming });
      const badges = page.match(/<div class="[^"]*questionMeta[^"]*">(.*?)<\/div><h2>/)[1];
      assert.match(badges, /questionCategory.*Geografi<\/span><\/p><p class="[^"]*difficultyBadge/);
      assert.ok(badges.includes(`data-difficulty="${value}"`));
      assert.ok(badges.includes(`<span>${label}</span>`));
    }
  }
});

test("both quiz modes show the stored question image only when the server includes it", () => {
  const imagePath = "/questions/images/0788574a-bc20-4dd1-9c2a-6370dbdf7849";
  for (const multiplayer of [false, true]) {
    const props = { multiplayer, timing: multiplayerTiming };
    const page = renderFeedback({ ...props, question: { ...feedbackQuestion, imagePath } });
    assert.ok(page.includes(`src="${API_URL}${imagePath}"`));
    assert.match(page, /alt="Billede til spørgsmålet"/);
    assert.doesNotMatch(renderFeedback(props), /Billede til spørgsmålet/);
  }
});

test("the question screen renders the stored category icon key", () => {
  const uploaded = "0788574a-bc20-4dd1-9c2a-6370dbdf7849";
  const render = categoryIconKey => renderFeedback({
    question: { ...feedbackQuestion, category: "Ny kategorititel", categoryIconKey },
  });
  assert.match(render("geography"), /questionCategoryIcon[^>]*icons\/geography\.svg[^>]*>\s*<span>Ny kategorititel<\/span>/);
  assert.ok(render(uploaded).includes(`src="${API_URL}/categories/icons/${uploaded}"`));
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
  assert.match(page, /<button[^>]*aria-haspopup="dialog".*logout\.svg.*Forlad quiz<\/button>/);
  assert.match(page, /<dialog[^>]*aria-labelledby="[^"]+"[^>]*aria-describedby="[^"]+"/);
  assert.doesNotMatch(page, /<dialog[^>]*\bopen(?:=|\s|>)/);
  assert.match(page, /Afbryd quiz\?.*Din nuværende quiz afsluttes.*>Bliv<\/span><\/span><\/button>.*>Afbryd quiz<\/span><\/span><\/button>/);
});

test("the multiplayer question marks only the selected answer while all answers are locked", () => {
  const page = renderFeedback({
    multiplayer: true,
    timing: multiplayerTiming,
    selectedAnswerId: 2,
  });
  assert.match(page, /<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*>Rom<\/span>/);
  assert.match(page, /<button[^>]*class="[^"]*\b_selected_[^"]*"[^>]*disabled="" aria-label="Milano, dit valg">.*?Milano<\/span><\/span><\/span><\/button>/);
  assert.doesNotMatch(page, /opponentAnswers/);
  assert.equal((page.match(/\b_selected_/g) ?? []).length, 1);
  assert.match(page, /aria-hidden="true"><strong>Dit svar er registreret/);
  assert.doesNotMatch(page, /rigtigt svar|dit forkerte svar/);
});

test("the multiplayer question reserves space for the registered answer status before showing it", (t) => {
  t.mock.method(performance, "now", () => 1000);
  const props = {
    multiplayer: true,
    question: { ...feedbackQuestion, answers: [{ id: 1, text: "Rom" }] },
    timing: { duration: 30_000, endTime: 11_000 },
    selectedAnswerId: 1,
  };
  const page = renderFeedback({ ...props, answerRegistered: true });
  const waiting = renderFeedback(props);
  assert.match(page, /<footer[^>]*questionFooter[^>]*>.*<p[^>]*role="status"><strong>Dit svar er registreret\.<\/strong><br\/>Venter på de øvrige spillere…<\/p>/);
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
  assert.match(participant, /Forlade quizzen\?.*De øvrige spillere kan fortsætte quizzen\..*>Forlad quiz<\/span><\/span><\/button>/);
  assert.match(host, /Forlade quizzen\?.*overtager en anden tilsluttet spiller værtsrollen\..*>Forlad quiz<\/span><\/span><\/button>/);
});

test("the singleplayer result shows the exact point share and the earned and maximum points", () => {
  const page = renderToStaticMarkup(createElement(SingleplayerResultScreen, {
    result: { score: 6_000, maxScore: 14_000 },
  }));
  assert.match(page, /<h2>Quiz gennemført!<\/h2>/);
  assert.match(page, /<progress[^>]*value="0\.42857142857142855"[^>]*max="1"/);
  assert.match(page, /6\.000 af 14\.000 point/);
  assert.doesNotMatch(page, /Din score|>\s*\d+\s?%/);
  assert.match(page, /<button[^>]*>(?:(?!<\/button>).)*>Til forsiden<\/span><\/span><\/button>/);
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
        const page = renderToStaticMarkup(createElement(SingleplayerResultScreen, {
          result: { score, maxScore: 1000 },
        }));
        assert.ok(page.includes(`<h3>${title}</h3>`));
        assert.match(page, new RegExp(`<img[^>]*src="[^"]*${illustration}\\.svg(?:\\?[^"]*)?"`));
      });
    }
  }
});
