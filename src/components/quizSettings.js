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
  { value: "SPEED_BONUS", icon: "speed", label: "Hurtigere svar = flere point", lobbyLabel: "Tænk hurtigt!", recommended: true },
  { value: "CLASSIC", icon: "classic", label: "Ingen tidsbonus", lobbyLabel: "Stille og roligt" },
];
