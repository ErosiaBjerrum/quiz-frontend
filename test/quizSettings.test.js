import assert from "node:assert/strict";
import { test } from "node:test";
import { difficulties, isMultiplayerNameValid, isSelectionValid } from "../src/components/quizSettings.js";

test("multiplayer names count 1–15 characters after trimming and keep internal spaces", () => {
  for (const name of [" Æ ", "  Søren Åse  ", "  " + "ø".repeat(15) + "  "]) {
    assert.equal(isMultiplayerNameValid(name), true);
  }
  for (const name of ["", " \u00a0 ", " " + "ø".repeat(16) + " "]) {
    assert.equal(isMultiplayerNameValid(name), false);
  }
});

test("settings allow one, several or all known difficulties", () => {
  assert.ok(isSelectionValid(difficulties.map(({ value }) => value), difficulties));
  assert.ok(isSelectionValid(["VERY_EASY"], difficulties));
  assert.ok(isSelectionValid(["VERY_EASY", "VERY_HARD"], difficulties));
  assert.equal(isSelectionValid([], difficulties), false);
  assert.equal(isSelectionValid(["UNKNOWN"], difficulties), false);
});

test("category selections must contain at least one known category", () => {
  const categories = [{ value: 1 }, { value: 2 }, { value: 3 }];
  assert.ok(isSelectionValid([2], categories));
  assert.ok(isSelectionValid([1, 2, 3], categories));
  assert.ok(isSelectionValid([1, 3], categories));
  assert.equal(isSelectionValid([7], categories), false);
  assert.equal(isSelectionValid([], categories), false);
  assert.equal(isSelectionValid([1], []), false);
});
