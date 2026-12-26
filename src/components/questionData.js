export function isId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isQuestion(question) {
  if (!isId(question?.id) || !isText(question.text)
    || !Array.isArray(question.answers) || question.answers.length === 0) {
    return false;
  }

  return question.answers.every((answer) => isId(answer?.id) && isText(answer.text));
}

export function isRound(round) {
  return isQuestion(round?.question) && isId(round.progress?.current) && isId(round.progress?.total);
}

export function readRoundTiming({ serverTime, answerStart = serverTime, deadline }, clockOffset) {
  if (!Number.isFinite(serverTime) || !Number.isFinite(answerStart)
    || !Number.isFinite(deadline) || deadline <= answerStart) return null;
  const offset = clockOffset ?? serverTime - performance.now();
  return { duration: deadline - answerStart, startTime: answerStart - offset, endTime: deadline - offset };
}
