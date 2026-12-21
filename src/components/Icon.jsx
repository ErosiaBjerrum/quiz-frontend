import { theme, themeAssets } from "../theme";

export default function Icon({ name, category, className = "", label = "" }) {
  const src = category ? themeAssets.categoryIcon(category) : themeAssets.icons[name];
  return <img className={`${theme.icon} ${className}`} src={src} alt={label} />;
}
