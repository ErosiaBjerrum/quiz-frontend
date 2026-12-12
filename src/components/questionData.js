export function isId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function isQuestion(question) {
  if (!isId(question?.id) || !isText(question.text)
    || !Array.isArray(question.answers) || question.answers.length === 0) {
    return false;
  }

  return question.answers.every((answer) => isId(answer?.id) && isText(answer.text));
}
