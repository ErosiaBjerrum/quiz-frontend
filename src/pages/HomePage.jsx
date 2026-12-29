import { useContext } from "react";
import { Link, useLocation } from "react-router";
import { avatars } from "../components/avatarCatalog";
import Button from "../components/Button";
import Icon from "../components/Icon";
import Scene from "../components/Scene";
import { theme, themeAssets } from "../theme";
import { ThemeContext } from "../theme/ThemeContext";
import styles from "./HomePage.module.css";

function HomePage({ user }) {
  const { state } = useLocation();
  const { themeName, toggleTheme } = useContext(ThemeContext);
  const night = themeName === "nattehavnen";
  const themeLabel = night ? "Skift til dag" : "Skift til nat";

  return (
    <main className={`${theme.theme} ${styles.home}`}>
      <Scene />
      <nav className={styles.accountBar} aria-label={user ? "Konto" : "Tema"}>
        {user && (
          <Link className={styles.profile} to="/min-profil"
            aria-label={`Min profil, ${user.displayName}`} title={user.displayName}>
            <span className={`${theme.surface} ${styles.avatarFrame}`}>
              {Object.hasOwn(avatars, user.avatarId)
                ? <img className={styles.avatar} src={avatars[user.avatarId]} alt="" />
                : <Icon name="profile" className={styles.avatar} />}
            </span>
            <span>{user.displayName}</span>
          </Link>
        )}
        <button type="button" className={styles.themeToggle} aria-label={themeLabel} title={themeLabel} onClick={toggleTheme}>
          <Icon name={night ? "havblik-nat" : "havblik-dag"} />
        </button>
        {user?.role === "ADMIN" && (
          <Link className={styles.admin} to="/administration"
            aria-label="Administration" title="Administration">
            <Icon name="settings" />
          </Link>
        )}
      </nav>
      <h1 className={styles.title}><img src={themeAssets.logo} alt="BornQuiz" /></h1>
      <div className={styles.actions}>
        <div>
          <Button to="/opret" icon="create" size="hero" aria-describedby="create-hint">Ny quiz</Button>
          <p id="create-hint">Spil alene eller<br />invitér andre</p>
        </div>
        <div>
          <Button to="/deltag" icon="join" size="hero" variant="secondary" aria-describedby="join-hint">Deltag</Button>
          <p id="join-hint">Indtast koden<br />fra værten</p>
        </div>
      </div>
      {(state?.accountDeleted || state?.quizNotice) && (
        <div className={styles.notices}>
          {state.accountDeleted && <p role="status">Din konto er slettet.</p>}
          {state.quizNotice && <p role="status">{state.quizNotice}</p>}
        </div>
      )}
    </main>
  );
}

export default HomePage;
