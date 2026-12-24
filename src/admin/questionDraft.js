export function questionPayload(draft, categoryName) {
  const { categoryId, answers, correctIndex, ...fields } = draft;
  return {
    ...fields,
    ...(categoryId ? { categoryId: Number(categoryId) } : { category: categoryName || undefined }),
    correctAnswer: answers[correctIndex],
    incorrectAnswers: answers.filter((_, index) => index !== correctIndex),
  };
}
