import { theme, themeAssets } from "../theme";

export default function Icon({ name, category, categoryIconKey, className = "", label = "" }) {
  const src = category ? themeAssets.categoryIcon(category, categoryIconKey) : themeAssets.icons[name];
  return <img className={`${theme.icon} ${className}`} src={src} alt={label} />;
}
