export function imageTooLarge(file, local) {
  const maxMiB = !local && file.type === "image/webp" ? 2 : 15;
  return file.size > maxMiB * 1024 * 1024;
}

export function questionPayload(draft, categoryName) {
  const { categoryId, answers, correctIndex, ...fields } = draft;
  return {
    ...fields,
    ...(categoryId ? { categoryId: Number(categoryId) } : { category: categoryName || undefined }),
    correctAnswer: answers[correctIndex],
    incorrectAnswers: answers.filter((_, index) => index !== correctIndex),
  };
}
