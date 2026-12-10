import { Link, useMatch } from "react-router";
import logo from "../assets/quiz-hero.jpg";

function SiteHeader() {
  const isHome = useMatch("/");

  if (isHome) return null;

  return (
    <header className="site-header">
      <Link to="/">
        <img className="site-logo" src={logo} alt="BornQuiz – forside" width="256" height="85" />
      </Link>
    </header>
  );
}

export default SiteHeader;
