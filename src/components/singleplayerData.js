import { API_URL } from "../backendConfig";
import { isId, isQuestion } from "./questionData";

const REQUEST_TIMEOUT_MS = 10_000;

async function requestQuizData({ sessionId, participantToken }, endpoint, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}/quizzes/${sessionId}/${endpoint}`, {
      headers: { "X-Quiz-Token": participantToken },
      signal: controller.signal,
    });
    if (!response.ok) return null;

    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestQuestion(session, timeoutMs = REQUEST_TIMEOUT_MS) {
  const question = await requestQuizData(session, "question", timeoutMs);
  return isQuestion(question) ? question : null;
}

export async function requestQuizStatus(session, progress, timeoutMs = REQUEST_TIMEOUT_MS) {
  const status = await requestQuizData(session, "status", timeoutMs);
  if (!status || status.sessionId !== session.sessionId
    || status.answeredQuestions !== progress.current
    || status.totalQuestions !== progress.total
    || status.finished !== (progress.current === progress.total)
    || !isId(status.maxScore)
    || !Number.isSafeInteger(status.score) || status.score < 0 || status.score > status.maxScore) {
    return null;
  }
  return status;
}
