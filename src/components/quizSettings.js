export const questionCounts = [5, 10, 15, 20];
export const multiplayerNameError = "Spillernavnet skal være mellem 1 og 15 tegn.";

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

export function isSelectionValid(selected, options) {
  return selected.length > 0 && selected.every((value) => options.some((option) => option.value === value));
}
