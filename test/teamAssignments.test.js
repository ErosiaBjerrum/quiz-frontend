import assert from "node:assert/strict";
import { test } from "node:test";
import { prepareTeams, startCommand } from "../src/quiz/multiplayer/teamAssignments.js";

const ids = { Ida: 51, Lars: 17, Bo: 23, Liv: 42 };
const draft = { names: [" Nord ", "Syd"], assignments: { 51: 1, 17: 2, 23: 1, 42: 2 } };

function setup(changes = {}, roster = ids, pending = [], disconnected = []) {
  return prepareTeams({ ...draft, ...changes }, Object.keys(roster), roster, pending, disconnected);
}

test("2 vs 2 and 2 vs 1 both start with trimmed names and the current participant IDs", () => {
  const full = setup();
  assert.deepEqual(full.teams, [
    { number: 1, name: "Nord", participantIds: [51, 23] },
    { number: 2, name: "Syd", participantIds: [17, 42] },
  ]);
  assert.equal(startCommand(full.teams), "START:" + JSON.stringify(full));
  const smaller = setup({}, { Ida: 51, Lars: 17, Bo: 23 });
  assert.deepEqual(smaller.teams[1].participantIds, [17]);
  assert.equal(smaller.problem, undefined);
});

test("eight teams support sixteen players and preserve team numbers after renaming", () => {
  const names = Array.from({ length: 8 }, (_, i) => `Hold ${i + 1}`);
  const players = Array.from({ length: 16 }, (_, i) => [`Spiller ${i + 1}`, i + 21]);
  const assignments = Object.fromEntries(players.map(([, id], i) => [id, i % 8 + 1]));
  names[7] = "Finalister";
  const { teams } = setup({ names, assignments }, Object.fromEntries(players));
  assert.equal(teams.length, 8);
  assert.deepEqual(teams[7], { number: 8, name: "Finalister", participantIds: [28, 36] });
  assert.equal(new Set(teams.flatMap(team => team.participantIds)).size, 16);
});

test("team names use trimmed Unicode lengths and ignore case for duplicates", () => {
  for (const name of ["  ", "\u00a0", "a".repeat(16), " RØD ", "A\tB"]) {
    assert.ok(setup({ names: ["rød", name] }).problem);
  }
  const max = "🏆".repeat(15);
  assert.equal(setup({ names: [" A ", " " + max + " "] }).teams[1].name, max);
});

test("empty teams, missing choices, new arrivals and reused names cannot start", () => {
  assert.ok(setup({ assignments: { 51: 1, 17: 1, 23: 1, 42: 1 } }).problem);
  assert.ok(setup({ assignments: { ...draft.assignments, 42: 0 } }).problem);
  assert.ok(setup({}, { ...ids, Ny: 90 }).problem);
  assert.ok(setup({}, { ...ids, Bo: 99 }).problem);
  assert.ok(setup({}, { Ida: 51 }).problem);
});

test("a reserved place blocks start until the player returns or the place expires", () => {
  const remaining = { Ida: 51, Lars: 17, Bo: 23 };
  assert.ok(setup({}, remaining, [], ["Liv"]).problem);
  assert.deepEqual(setup().teams[1].participantIds, [17, 42]);
  assert.deepEqual(setup({}, remaining).teams[1].participantIds, [17]);
});

test("replay includes only confirmed players and ordinary multiplayer keeps bare commands", () => {
  const replay = setup({}, ids, ["Lars"]);
  assert.deepEqual(replay.teams[1].participantIds, [42]);
  assert.ok(setup({}, ids, ["Lars", "Liv"]).problem);
  assert.equal(startCommand(replay.teams, true), "START_WITHOUT_PENDING:" + JSON.stringify(replay));
  assert.equal(startCommand(), "START");
  assert.equal(startCommand(undefined, true), "START_WITHOUT_PENDING");
});
