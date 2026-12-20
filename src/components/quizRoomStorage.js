const storageKey = "bornquiz-room";

export function loadQuizRoom(action) {
  try {
    const room = JSON.parse(sessionStorage.getItem(storageKey));
    return room?.action === action && Number.isInteger(room.sessionId) && room.sessionId > 0
      && typeof room.participantToken === "string" && room.participantToken.length > 0
      ? room : null;
  } catch {
    return null;
  }
}

export function saveQuizRoom(room) {
  const { action, sessionId, participantToken } = room;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ action, sessionId, participantToken }));
  } catch {
    // The active connection can still be used if browser storage is unavailable.
  }
}

export function clearQuizRoom() {
  try { sessionStorage.removeItem(storageKey); } catch { /* Storage is unavailable. */ }
}
