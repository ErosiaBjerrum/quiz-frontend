import { isId, isRound, readRoundTiming } from "../questionData";

const nextLabels = {
  NEXT_QUESTION: "Næste",
  SHOW_LEADERBOARD: "Vis pointtavle",
  SHOW_RESULT: "Se resultatet",
};

function isTeamNumber(number) {
  return isId(number) && number <= 8;
}

function isStanding(row) {
  if (typeof row?.name !== "string" || !Number.isFinite(row.score) || !isId(row.rank)) return false;
  if (row.teamNumber == null) return row.members == null;
  return isTeamNumber(row.teamNumber) && Array.isArray(row.members) && row.members.length > 0
    && row.members.every(member => typeof member?.name === "string" && Number.isFinite(member.score)
      && typeof member.leftGame === "boolean");
}

export function readFeedback(data) {
  const { correctAnswerId, correct, nextAction, opponentAnswers = [] } = data ?? {};
  const nextLabel = nextLabels[nextAction];
  if (!isId(correctAnswerId) || typeof correct !== "boolean" || !nextLabel
    || !Array.isArray(opponentAnswers) || opponentAnswers.some(answer =>
      typeof answer?.name !== "string" || (answer.answerId !== null && !isId(answer.answerId))
      || (answer.teamNumber != null && !isTeamNumber(answer.teamNumber)))) {
    throw new Error("Invalid feedback");
  }
  return { feedback: { correctAnswerId, correct, opponentAnswers }, nextLabel };
}

export function readGame(type, data, clockOffset) {
  if (type === "QUESTION") {
    const { question, progress, presentation, selectedAnswerId, answerRegistered, teamNumber, teamName } = data;
    const timing = readRoundTiming(data, clockOffset);
    if (!isRound(data) || !timing) throw new Error("Invalid question");
    if ((teamNumber != null || teamName != null) && (!isTeamNumber(teamNumber) || typeof teamName !== "string")) {
      throw new Error("Invalid question team");
    }
    return { type, question, progress, timing, presentation, selectedAnswerId, answerRegistered, teamNumber, teamName,
      ...(data.feedback && readFeedback(data.feedback)) };
  }
  if (type === "LOBBY") {
    if (!Array.isArray(data?.participants) || !data.participants.every(name => typeof name === "string")
      || typeof data.canStart !== "boolean") throw new Error("Invalid lobby");
    if (data.teamCount != null) {
      const ids = data.participants.map(name => data.participantIds?.[name]);
      if (!Array.isArray(data.teamNames) || data.teamNames.length !== data.teamCount
        || !data.teamNames.every(name => typeof name === "string")
        || !ids.every(isId) || new Set(ids).size !== ids.length) throw new Error("Invalid team lobby");
    }
  } else if (type === "LEADERBOARD" || type === "QUIZ_FINISHED") {
    if (!Array.isArray(data?.rows) || !data.rows.length || !data.rows.every(isStanding)) throw new Error("Invalid standings");
    if (type === "LEADERBOARD" && (!isId(data.progress?.current) || !isId(data.progress?.total))) throw new Error("Invalid progress");
  } else if (type === "COUNTDOWN") {
    if (!Number.isFinite(data?.seconds)) throw new Error("Invalid countdown");
  } else if (type !== "CONFIGURING") {
    throw new Error("Invalid game phase");
  }
  return { type, ...data };
}
