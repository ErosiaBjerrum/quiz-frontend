// Both palettes share the same visual components and geometry.
import "./nattehavnen/palette.css";
import { themeAssets } from "./arkadehavnen/assets";
import { nightBackgrounds } from "./nattehavnen/assets";
export { default as theme } from "./arkadehavnen/Theme.module.css";
export { default as buttonStyles } from "./arkadehavnen/Button.module.css";
export { themeAssets };
// Team numbers start at 1 and keep the same colour in both themes.
export const teamColors = [
  "#ef5350", "#438aff", "#37bf78", "#ffcb35",
  "#a272ff", "#ff8a30", "#21cbd3", "#f35aaf",
];
export const themeBackgrounds = {
  arkadehavnen: themeAssets,
  nattehavnen: nightBackgrounds,
};
export { DifficultyIndicator } from "./arkadehavnen/Decorations";
