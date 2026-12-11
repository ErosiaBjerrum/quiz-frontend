import { API_URL } from "../backendConfig";

const ANSWER_TIMEOUT_MS = 10_000;

export async function requestSingleplayerAnswer({ sessionId, participantToken }, answerId, timeoutMs = ANSWER_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}/quizzes/${sessionId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Quiz-Token": participantToken },
      body: JSON.stringify({ answerId }),
      signal: controller.signal,
    });

    if (response.status === 408 || response.status === 504) return { status: "interrupted" };
    if (response.status === 403) return { status: "denied" };
    if (!response.ok) return { status: "rejected" };
    return { status: "accepted", feedback: await response.json() };
  } catch (error) {
    if (error instanceof SyntaxError) throw error;
    return { status: "interrupted" };
  } finally {
    clearTimeout(timeout);
  }
}
