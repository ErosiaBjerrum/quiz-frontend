import { useLayoutEffect, useState } from "react";
import { useLocation } from "react-router";
import { ThemeContext } from "./ThemeContext";

export default function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const [themeName, setThemeName] = useState(() => {
    try { return localStorage.getItem("bornquiz-theme") === "nattehavnen" ? "nattehavnen" : "arkadehavnen"; }
    catch { return "arkadehavnen"; }
  });
  const activeTheme = /^\/administration(?:\/|$)/i.test(pathname) ? "arkadehavnen" : themeName;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    document.querySelector('meta[name="theme-color"]').content = activeTheme === "nattehavnen" ? "#070d28" : "#b68afa";
  }, [activeTheme]);

  function toggleTheme() {
    const next = themeName === "nattehavnen" ? "arkadehavnen" : "nattehavnen";
    try { localStorage.setItem("bornquiz-theme", next); } catch { /* The theme still works for this visit. */ }
    setThemeName(next);
  }

  return <ThemeContext.Provider value={{ themeName: activeTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
