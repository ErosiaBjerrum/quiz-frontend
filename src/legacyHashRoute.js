export function rewriteLegacyHashRoute({ location, history }) {
  if (location.pathname !== "/" || !location.hash.startsWith("#/")) return;

  const target = new URL(location.origin + location.hash.slice(1));
  if (target.pathname.startsWith("//")) return;
  if (!target.search) target.search = location.search;

  history.replaceState(history.state, "", target.href);
}
