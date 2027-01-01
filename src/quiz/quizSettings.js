export const accountAlreadyInRoomError = "Din konto deltager allerede i dette quizrum.";

export function isMultiplayerNameValid(name) {
  const length = [...name.trim()].length;
  return length >= 1 && length <= 15;
}

export function selectGameMode(settings, mode) {
  return {
    ...settings,
    mode,
    teamCount: mode === "teams" ? settings.teamCount ?? 2 : undefined,
  };
}

export function quizRequest(settings, user, replay) {
  const guest = !user && !replay;
  const solo = settings.mode === "singleplayer";
  return {
    ...(guest && { username: solo ? "Gæst" : settings.guestName.trim() }),
    ...(guest && !solo && { avatarId: settings.guestAvatarId }),
    ...(settings.mode === "teams" && !replay && { teamCount: settings.teamCount }),
    numberOfQuestions: settings.numberOfQuestions,
    difficulties: settings.difficultyLevels,
    categoryIds: settings.categoryIds,
    questionOrder: settings.questionOrder,
  };
}

export const difficulties = [
  { value: "VERY_EASY", label: "Meget let" },
  { value: "EASY", label: "Let" },
  { value: "MEDIUM", label: "Middel" },
  { value: "HARD", label: "Svær" },
  { value: "VERY_HARD", label: "Meget svær" },
];
