import { API_URL } from "../backendConfig";
import { isId } from "./questionData";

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

export function requestQuiz(path, options, timeoutMs) {
  return requestJson(`${API_URL}/quizzes${path}`, options, timeoutMs);
}

function isCategoryList(categories) {
  return Array.isArray(categories)
    && categories.every(category => isId(category?.id) && typeof category.name === "string");
}

export async function requestCategories(signal, timeoutMs) {
  const response = await requestJson(`${API_URL}/categories`, { signal }, timeoutMs);
  return response?.ok && isCategoryList(response.data) ? response.data : null;
}

export async function requestQuizOptions(signal, timeoutMs) {
  const response = await requestQuiz("/options", { signal }, timeoutMs);
  const counts = response?.data?.questionCounts;
  return response?.ok && isCategoryList(response.data?.categories)
    && Array.isArray(counts) && counts.length > 0 && counts.every(isId)
    && new Set(counts).size === counts.length ? response.data : null;
}

async function requestJson(url, options, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const signal = options?.signal ? AbortSignal.any([options.signal, controller.signal]) : controller.signal;

  try {
    const response = await fetch(url, { ...options, signal });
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
    && typeof feedback.timedOut === "boolean" && typeof feedback.finished === "boolean"
    && (!feedback.finished || isId(feedback.maxScore));
}

export const deadlinePassedMessage = "Dit svar blev ikke registreret, fordi svartiden er udløbet.";

const answerErrors = new Map([
  ["INVALID_ANSWER_ID", "Dit svar kunne ikke registreres."],
  ["QUESTION_NOT_STARTED", "Vent, til svarmulighederne vises, og prøv igen."],
  ["QUESTION_DEADLINE_PASSED", deadlinePassedMessage],
  ["QUESTION_NOT_ACTIVE", "Spørgsmålet er lukket for svar."],
  ["ALREADY_ANSWERED", "Du har allerede svaret på spørgsmålet."],
]);

const legacyAnswerCodes = new Map([
  ["Invalid answer ID", "INVALID_ANSWER_ID"],
  ["Question deadline has passed", "QUESTION_DEADLINE_PASSED"],
  ["Question is not active", "QUESTION_NOT_ACTIVE"],
  ["Already answered", "ALREADY_ANSWERED"],
]);

const roomErrors = new Map([
  ["Only the host can continue", "Kun værten kan fortsætte quizzen."],
  ["Quiz is not showing results", "Runden er endnu ikke afsluttet."],
  ["Use the current quiz screen to continue", "Brug knappen på den aktuelle skærm for at fortsætte."],
  ["Quiz countdown is active", "Vent, til nedtællingen er færdig."],
  ["Multiplayer room not found", "Quizrummet findes ikke."],
  ["Invalid participant token", "Din deltagelse kunne ikke bekræftes."],
  ["Unknown command", "Handlingen kunne ikke gennemføres."],
]);

export function applyMultiplayerError(game, { code, message }) {
  const answerError = answerErrors.get(code === undefined ? legacyAnswerCodes.get(message) : code);
  const rejected = answerError && game.type === "QUESTION"
    && isId(game.selectedAnswerId) && !game.answerRegistered;
  // Only an answer submitted before the round opens can be retried.
  return { ...game, error: answerError ?? roomErrors.get(message) ?? message,
    ...(rejected && { selectedAnswerId: code === "QUESTION_NOT_STARTED" ? undefined : null }) };
}
