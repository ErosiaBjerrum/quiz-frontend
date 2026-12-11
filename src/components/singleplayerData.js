import { API_URL } from "../backendConfig";
import { difficulties } from "./quizSettings";

const REQUEST_TIMEOUT_MS = 10_000;

function isId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isQuestion(question) {
  if (!isId(question?.id) || !isText(question.text)
    || !difficulties.some(({ value }) => value === question.difficulty)
    || !Array.isArray(question.answers) || question.answers.length === 0) {
    return false;
  }

  const ids = new Set();
  for (const answer of question.answers) {
    if (!isId(answer?.id) || !isText(answer.text) || ids.has(answer.id)) return false;
    ids.add(answer.id);
  }
  return true;
}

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
