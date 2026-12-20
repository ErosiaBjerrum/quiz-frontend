import { theme, themeAssets } from "../theme";

export default function Scene({ fixed = false }) {
  return (
    <>
      <picture>
        <source media="(min-aspect-ratio: 1/1)" srcSet={themeAssets.desktopBackground} />
        <img className={`${theme.background} ${fixed ? theme.fixedBackground : ""}`}
          src={themeAssets.mobileBackground} alt="" loading="lazy" fetchPriority="high" />
      </picture>
      {fixed && <div className={theme.wash} aria-hidden="true" />}
    </>
  );
}
