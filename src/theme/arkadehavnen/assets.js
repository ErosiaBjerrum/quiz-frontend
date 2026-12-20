import logo from "../../assets/logos/bornquiz.svg";
import mobileBackground from "../../assets/backgrounds/arkadehavnen-mobil.webp";
import desktopBackground from "../../assets/backgrounds/Arkadehavnen-desktop.webp";
import { getCategoryIcon } from "../../components/categoryIcons";

const iconFiles = import.meta.glob("../../assets/icons/arcade/*.svg", {
  eager: true, query: "?url&no-inline", import: "default",
});
const icons = Object.fromEntries(Object.entries(iconFiles).map(([path, url]) =>
  [path.split("/").at(-1).replace(".svg", ""), url]));

export const themeAssets = {
  logo,
  mobileBackground,
  desktopBackground,
  icons: { ...icons, incorrect: icons.close },
  categoryIcon: name => name === "Geografi" ? icons.geografi : getCategoryIcon(name),
};
