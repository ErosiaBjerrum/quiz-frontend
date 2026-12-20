import { isId, isRound } from "./questionData";

const nextLabels = {
  NEXT_QUESTION: "Næste",
  SHOW_LEADERBOARD: "Vis pointtavle",
  SHOW_RESULT: "Se resultatet",
};

export function readFeedback(data) {
  const { correctAnswerId, correct, nextAction, opponentAnswers = [] } = data ?? {};
  const nextLabel = nextLabels[nextAction];
  if (!isId(correctAnswerId) || typeof correct !== "boolean" || !nextLabel
    || !Array.isArray(opponentAnswers) || opponentAnswers.some(answer =>
      typeof answer?.name !== "string" || (answer.answerId !== null && !isId(answer.answerId)))) {
    throw new Error("Invalid feedback");
  }
  return { feedback: { correctAnswerId, correct, opponentAnswers }, nextLabel };
}

export function readGame(type, data, clockOffset) {
  if (type === "QUESTION") {
    const { serverTime, answerStart = serverTime, deadline, question, progress, presentation, selectedAnswerId, answerRegistered } = data;
    if (!isRound(data) || !Number.isFinite(serverTime) || !Number.isFinite(answerStart)
      || !Number.isFinite(deadline) || deadline <= answerStart) throw new Error("Invalid question");
    const timing = { duration: deadline - answerStart, startTime: answerStart - clockOffset, endTime: deadline - clockOffset };
    return { type, question, progress, timing, presentation, selectedAnswerId, answerRegistered,
      ...(data.feedback && readFeedback(data.feedback)) };
  }
  if (type === "LOBBY") {
    if (!Array.isArray(data?.participants) || !data.participants.every(name => typeof name === "string")
      || typeof data.canStart !== "boolean") throw new Error("Invalid lobby");
  } else if (type === "LEADERBOARD" || type === "QUIZ_FINISHED") {
    if (!Array.isArray(data?.rows) || !data.rows.length || data.rows.some(row =>
      typeof row?.name !== "string" || !Number.isFinite(row.score) || !isId(row.rank))) throw new Error("Invalid standings");
    if (type === "LEADERBOARD" && (!isId(data.progress?.current) || !isId(data.progress?.total))) throw new Error("Invalid progress");
  } else if (type === "COUNTDOWN") {
    if (!Number.isFinite(data?.seconds)) throw new Error("Invalid countdown");
  } else if (type !== "CONFIGURING") {
    throw new Error("Invalid game phase");
  }
  return { type, ...data };
}
