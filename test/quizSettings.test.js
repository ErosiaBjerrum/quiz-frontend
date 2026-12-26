import assert from "node:assert/strict";
import { test } from "node:test";
import { isMultiplayerNameValid, quizRequest, selectGameMode } from "../src/components/quizSettings.js";

const settings = {
  guestName: "  Ida  ", guestAvatarId: "avatar-03", numberOfQuestions: 5,
  difficultyLevels: ["EASY"], categoryIds: [9], questionOrder: "ASCENDING",
};
const filters = { numberOfQuestions: 5, difficulties: ["EASY"], categoryIds: [9], questionOrder: "ASCENDING" };
const guest = { username: "Ida", avatarId: "avatar-03" };

test("only team creation includes the team count, for both guests and registered hosts", () => {
  const teams = selectGameMode(settings, "teams");
  assert.equal(teams.teamCount, 2);
  for (const teamCount of [2, 8]) {
    const selection = { ...teams, teamCount };
    assert.deepEqual(quizRequest(selection), { ...guest, ...filters, teamCount });
    assert.deepEqual(quizRequest(selection, { id: 1 }), { ...filters, teamCount });
    assert.deepEqual(quizRequest(selection, null, true), filters);
  }
});

test("going back keeps the count for the same mode and resets it after a mode change", () => {
  const eightTeams = { ...selectGameMode(settings, "teams"), teamCount: 8 };
  assert.equal(selectGameMode(eightTeams, "teams").teamCount, 8);
  for (const mode of ["singleplayer", "multiplayer"]) {
    const changed = selectGameMode(eightTeams, mode);
    assert.equal(changed.teamCount, undefined);
    assert.deepEqual(quizRequest(changed), {
      ...filters, ...(mode === "singleplayer" ? { username: "Gæst" } : guest),
    });
    assert.deepEqual(quizRequest(changed, { id: 1 }), filters);
    assert.equal(selectGameMode(changed, "teams").teamCount, 2);
  }
});

test("multiplayer names count 1–15 characters after trimming and keep internal spaces", () => {
  for (const name of [" Æ ", "  Søren Åse  ", "  " + "ø".repeat(15) + "  "]) {
    assert.equal(isMultiplayerNameValid(name), true);
  }
  for (const name of ["", " \u00a0 ", " " + "ø".repeat(16) + " "]) {
    assert.equal(isMultiplayerNameValid(name), false);
  }
});
