import { API_URL } from "../backendConfig";
import { difficulties } from "./quizSettings";

const QUESTION_TIMEOUT_MS = 10_000;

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

export async function requestQuestion({ sessionId, participantToken }, timeoutMs = QUESTION_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}/quizzes/${sessionId}/question`, {
      headers: { "X-Quiz-Token": participantToken },
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const question = await response.json();
    return isQuestion(question) ? question : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
