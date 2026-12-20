import { useEffect } from "react";

export function keepScreenAwake(wakeLock, page) {
  if (!wakeLock) return;
  let sentinel;
  let requesting = false;
  let active = true;

  async function acquire() {
    if (!active || requesting || page.visibilityState !== "visible" || (sentinel && !sentinel.released)) return;
    requesting = true;
    try {
      const lock = await wakeLock.request("screen");
      if (active && page.visibilityState === "visible") sentinel = lock;
      else await lock.release();
    } catch {
      // The browser may refuse a wake lock, for example in battery saving mode.
    } finally {
      requesting = false;
    }
  }

  page.addEventListener("visibilitychange", acquire);
  void acquire();
  return () => {
    active = false;
    page.removeEventListener("visibilitychange", acquire);
    if (sentinel && !sentinel.released) void sentinel.release().catch(() => {});
  };
}

export default function useWakeLock(active) {
  useEffect(() => {
    if (active) return keepScreenAwake(navigator.wakeLock, document);
  }, [active]);
}
