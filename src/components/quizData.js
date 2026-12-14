import { API_URL } from "../backendConfig";
import { isId, isRound } from "./questionData";

const REQUEST_TIMEOUT_MS = 10_000;

export function postQuiz(path, body, participantToken, accessToken) {
  return requestQuiz(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(participantToken && { "X-Quiz-Token": participantToken }),
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
    body: JSON.stringify(body),
  });
}

export async function requestQuiz(path, options, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}/quizzes${path}`, { ...options, signal: controller.signal });
    const data = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, data };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function isFeedback(feedback) {
  return typeof feedback?.correct === "boolean" && isId(feedback.correctAnswerId)
    && Number.isFinite(feedback.pointsEarned) && Number.isFinite(feedback.totalScore)
    && typeof feedback.finished === "boolean"
    && (feedback.finished ? isId(feedback.maxScore) : isRound(feedback.nextRound));
}
