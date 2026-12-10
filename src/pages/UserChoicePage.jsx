import { Link } from "react-router";
import styles from "./Navigation.module.css";
import layout from "./EntryLayout.module.css";
import screen from "../components/Screen.module.css";

function UserChoicePage({ action }) {
  return (
    <main className={layout.entry}>
      <h1>{action === "opret" ? "Hvordan vil du spille?" : "Deltag i quiz"}</h1>
      <div className={`${layout.actionGroup} ${styles.choiceActions}`}>
        <Link className="button" to="spil">Spil som gæst</Link>
        <Link className={`button ${screen.secondary}`} to="log-ind">Log på</Link>
        <Link className={`button ${screen.secondary}`} to="registrer">Opret bruger</Link>
        <Link className={styles.back} to="/">Tilbage</Link>
      </div>
    </main>
  );
}

export default UserChoicePage;
