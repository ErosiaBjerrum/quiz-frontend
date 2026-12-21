import BackButton from "../components/BackButton";
import GoogleSignIn from "../components/GoogleSignIn";
import styles from "./Navigation.module.css";
import layout from "./EntryLayout.module.css";
import Button from "../components/Button";
import { theme } from "../theme";

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function UserChoicePage({ action, onLogin }) {
  return (
    <>
      <BackButton to="/" label="Tilbage" />
      <main className={`${layout.entry} ${theme.surface} ${theme.panel} ${styles.choicePanel}`}>
        <h1>{action === "opret" ? "NY QUIZ" : "DELTAG"}</h1>
        <div className={`${layout.actionGroup} ${styles.choiceActions}`}>
          {googleClientId && <GoogleSignIn clientId={googleClientId} onLogin={onLogin} />}
          <Button variant="secondary" to="log-ind">Log ind</Button>
          <Button to="spil">Spil som gæst</Button>
          <div className={styles.googleDivider}>eller</div>
          <Button variant="answer" className={styles.registerChoice} to="registrer">Opret bruger</Button>
        </div>
      </main>
    </>
  );
}

export default UserChoicePage;
