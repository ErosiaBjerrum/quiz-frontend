import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import { keepScreenAwake } from "../src/components/useWakeLock.js";

test("wake lock is acquired, renewed after returning to the tab and released", async () => {
  const page = new EventTarget();
  page.visibilityState = "visible";
  const locks = [];
  const cleanup = keepScreenAwake({ async request(type) {
    assert.equal(type, "screen");
    const lock = { released: false, async release() { this.released = true; } };
    locks.push(lock);
    return lock;
  } }, page);
  await settle();
  assert.equal(locks.length, 1);
  locks[0].released = true;
  page.visibilityState = "hidden";
  page.dispatchEvent(new Event("visibilitychange"));
  await settle();
  assert.equal(locks.length, 1);
  page.visibilityState = "visible";
  page.dispatchEvent(new Event("visibilitychange"));
  await settle();
  assert.equal(locks.length, 2);
  cleanup();
  assert.equal(locks[1].released, true);
});

test("unsupported or rejected wake locks do not prevent play", async () => {
  const page = new EventTarget();
  page.visibilityState = "visible";
  assert.equal(keepScreenAwake(undefined, page), undefined);
  const cleanup = keepScreenAwake({ async request() { throw new Error("denied"); } }, page);
  await settle();
  cleanup();
});

test("a wake lock resolving after cleanup is released", async () => {
  const page = new EventTarget();
  page.visibilityState = "visible";
  let resolve;
  const cleanup = keepScreenAwake({ request: () => new Promise(done => { resolve = done; }) }, page);
  cleanup();
  const lock = { released: false, async release() { this.released = true; } };
  resolve(lock);
  await settle();
  assert.equal(lock.released, true);
});
