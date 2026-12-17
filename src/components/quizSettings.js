export const multiplayerNameError = "Spillernavnet skal være mellem 1 og 15 tegn.";
export const accountAlreadyInRoomError = "Din konto deltager allerede i dette quizrum.";

export function isMultiplayerNameValid(name) {
  const length = [...name.trim()].length;
  return length >= 1 && length <= 15;
}

export const difficulties = [
  { value: "VERY_EASY", label: "Meget let" },
  { value: "EASY", label: "Let" },
  { value: "MEDIUM", label: "Middel" },
  { value: "HARD", label: "Svær" },
  { value: "VERY_HARD", label: "Meget svær" },
];

export const scoringModes = [
  { value: "CLASSIC", emoji: "🐢", label: "Stille og roligt", description: "Point efter sværhedsgrad." },
  { value: "SPEED_BONUS", emoji: "⚡", label: "Tænk hurtigt!", description: "Hurtigere rigtige svar giver flere point." },
];
