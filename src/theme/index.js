// Both palettes share the same visual components and geometry.
import "./nattehavnen/palette.css";
import { themeAssets } from "./arkadehavnen/assets";
import { nightBackgrounds } from "./nattehavnen/assets";
export { default as theme } from "./arkadehavnen/Theme.module.css";
export { default as buttonStyles } from "./arkadehavnen/Button.module.css";
export { themeAssets };
export const themeBackgrounds = {
  arkadehavnen: themeAssets,
  nattehavnen: nightBackgrounds,
};
export { DifficultyIndicator } from "./arkadehavnen/Decorations";
