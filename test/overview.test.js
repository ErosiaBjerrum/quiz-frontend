import assert from "node:assert/strict";
import test from "node:test";
import { goalProgress } from "../src/admin/overview/overviewData.js";

test("the overview sums missing questions per difficulty and category", () => {
  const categories = [
    { counts: { VERY_EASY: 100, EASY: 2, MEDIUM: 10, HARD: 0, VERY_HARD: 9 } },
    { counts: { VERY_EASY: 1, EASY: 10, MEDIUM: 9, HARD: 10 } },
  ];
  assert.deepEqual(goalProgress(categories, 10), { achieved: 4, total: 10, missing: 39 });
  assert.deepEqual(goalProgress(categories, 5), { achieved: 6, total: 10, missing: 17 });
});

test("the overview includes empty cells and detects when every field meets the goal", () => {
  const categories = [{ counts: { VERY_EASY: 10, EASY: 10, MEDIUM: 10, HARD: 10, VERY_HARD: 10 } }];
  assert.deepEqual(goalProgress(categories, 10), { achieved: 5, total: 5, missing: 0 });
  assert.deepEqual(goalProgress([{ counts: {} }], 10), { achieved: 0, total: 5, missing: 50 });
  assert.deepEqual(goalProgress([], 10), { achieved: 0, total: 0, missing: 0 });
});
