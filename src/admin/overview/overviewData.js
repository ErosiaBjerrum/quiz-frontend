import { difficulties } from "../../components/quizSettings.js";

export const goalOptions = [5, 10, 15, 20, 25, 30, 50, 100];
const goalKey = "bornquiz-overview-goal";
const bankPath = "/administration/spoergsmaalsbank";

export function readGoal() {
  try {
    const stored = Number(localStorage.getItem(goalKey));
    if (goalOptions.includes(stored)) return stored;
  } catch { /* The default remains available without storage. */ }
  return 10;
}

export function saveGoal(goal) {
  try { localStorage.setItem(goalKey, String(goal)); } catch { /* Keep the choice for this visit. */ }
}

export function goalState(count, goal) {
  return count === 0 ? "empty" : count < goal ? "below" : "met";
}

export function goalProgress(categories, goal) {
  let achieved = 0;
  let missing = 0;
  for (const category of categories) {
    for (const level of difficulties) {
      const count = category.counts[level.value] ?? 0;
      if (count >= goal) achieved++;
      missing += Math.max(0, goal - count);
    }
  }
  return { achieved, total: categories.length * difficulties.length, missing };
}

export function categoryLink(categoryId, difficulty) {
  return bankPath + "?" + new URLSearchParams({ categoryId, difficulty, active: "true" });
}

export function recentLink(question) {
  const params = new URLSearchParams({ q: question.question, questionId: question.questionId });
  if (question.categoryId) params.set("categoryId", question.categoryId);
  return bankPath + "?" + params;
}
