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
      <BackButton to="/" />
      <main className={`${layout.entry} ${theme.surface} ${theme.panel}`}>
        <h1>{action === "opret" ? "Hvordan vil du spille?" : "Deltag i quiz"}</h1>
        <div className={`${layout.actionGroup} ${styles.choiceActions}`}>
          <Button to="spil" icon="profile">Spil som gæst</Button>
          <Button variant="secondary" to="log-ind">Log på</Button>
          <Button variant="secondary" to="registrer">Opret bruger</Button>
          {googleClientId && <>
            <div className={styles.googleDivider}>eller</div>
            <GoogleSignIn clientId={googleClientId} onLogin={onLogin} />
          </>}
        </div>
      </main>
    </>
  );
}

export default UserChoicePage;
