import assert from "node:assert/strict";
import { test } from "node:test";
import { clearQuizRoom, loadQuizRoom, saveQuizRoom } from "../src/quiz/multiplayer/quizRoomStorage.js";

test("the current participation survives a reload, replaces replay credentials and is cleared on departure", t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    setItem(key, value) { values.set(key, value); },
    getItem(key) { return values.get(key) ?? null; },
    removeItem(key) { values.delete(key); },
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else delete globalThis.sessionStorage;
  });

  saveQuizRoom({ action: "opret", sessionId: 7, participantToken: "original", isHost: true, score: 20 });
  assert.deepEqual(loadQuizRoom("opret"), { action: "opret", sessionId: 7, participantToken: "original" });
  assert.equal(loadQuizRoom("deltag"), null);
  saveQuizRoom({ action: "opret", sessionId: 8, participantToken: "replay" });
  assert.equal(loadQuizRoom("opret").participantToken, "replay");
  clearQuizRoom();
  assert.equal(loadQuizRoom("opret"), null);
});
