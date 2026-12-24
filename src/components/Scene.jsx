import { useContext } from "react";
import { theme, themeBackgrounds } from "../theme";
import { ThemeContext } from "../theme/ThemeContext";

export default function Scene({ fixed = false }) {
  const { themeName } = useContext(ThemeContext);
  const { mobileBackground, desktopBackground } = themeBackgrounds[themeName];
  return (
    <>
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcSet={desktopBackground} />
        <img className={`${theme.background} ${fixed ? theme.fixedBackground : ""}`}
          src={mobileBackground} alt="" loading="lazy" fetchPriority="high" />
      </picture>
      {fixed && <div className={theme.wash} aria-hidden="true" />}
    </>
  );
}
