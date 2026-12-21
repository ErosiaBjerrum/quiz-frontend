import { Link, useLocation } from "react-router";
import { avatars } from "../components/avatarCatalog";
import Button from "../components/Button";
import Icon from "../components/Icon";
import Scene from "../components/Scene";
import { theme, themeAssets } from "../theme";
import styles from "./HomePage.module.css";

function HomePage({ user }) {
  const { state } = useLocation();

  return (
    <main className={`${theme.theme} ${styles.home}`}>
      <Scene />
      {user && (
        <nav className={styles.accountBar} aria-label="Konto">
          <Link className={styles.profile} to="/min-profil"
            aria-label={`Min profil, ${user.displayName}`} title={user.displayName}>
            <span className={`${theme.surface} ${styles.avatarFrame}`}>
              {Object.hasOwn(avatars, user.avatarId)
                ? <img className={styles.avatar} src={avatars[user.avatarId]} alt="" />
                : <Icon name="profile" className={styles.avatar} />}
            </span>
            <span>{user.displayName}</span>
          </Link>
          {user.role === "ADMIN" && (
            <Link className={styles.admin} to="/administration"
              aria-label="Administration" title="Administration">
              <Icon name="settings" />
            </Link>
          )}
        </nav>
      )}
      <h1 className={styles.title}><img src={themeAssets.logo} alt="BornQuiz" /></h1>
      <div className={styles.actions}>
        <Button to="/opret" icon="create" size="hero">Ny quiz</Button>
        <Button to="/deltag" icon="join" size="hero" variant="secondary">Deltag</Button>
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
