import assert from "node:assert/strict";
import { test } from "node:test";
import { isMultiplayerNameValid } from "../src/components/quizSettings.js";

test("multiplayer names count 1–15 characters after trimming and keep internal spaces", () => {
  for (const name of [" Æ ", "  Søren Åse  ", "  " + "ø".repeat(15) + "  "]) {
    assert.equal(isMultiplayerNameValid(name), true);
  }
  for (const name of ["", " \u00a0 ", " " + "ø".repeat(16) + " "]) {
    assert.equal(isMultiplayerNameValid(name), false);
  }
});
