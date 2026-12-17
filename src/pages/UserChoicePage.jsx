import { Link } from "react-router";
import BackButton from "../components/BackButton";
import GoogleSignIn from "../components/GoogleSignIn";
import styles from "./Navigation.module.css";
import layout from "./EntryLayout.module.css";
import screen from "../components/Screen.module.css";

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function UserChoicePage({ action, onLogin }) {
  return (
    <>
      <BackButton to="/" />
      <main className={layout.entry}>
        <h1>{action === "opret" ? "Hvordan vil du spille?" : "Deltag i quiz"}</h1>
        <div className={`${layout.actionGroup} ${styles.choiceActions}`}>
          <Link className="button" to="spil">Spil som gæst</Link>
          <Link className={`button ${screen.secondary}`} to="log-ind">Log på</Link>
          <Link className={`button ${screen.secondary}`} to="registrer">Opret bruger</Link>
          {googleClientId && <GoogleSignIn clientId={googleClientId} onLogin={onLogin} />}
        </div>
      </main>
    </>
  );
}

export default UserChoicePage;
