import { Link } from "react-router";
import styles from "./Navigation.module.css";
import screen from "../components/Screen.module.css";

function UserChoicePage({ action }) {
  return (
    <main className={styles.choice}>
      <h1>{action === "opret" ? "Opret quiz" : "Deltag i quiz"}</h1>
      <div className={`${styles.choiceActions} ${screen.compactActions}`}>
        <Link className="button" to="spil">Spil som gæst</Link>
        <Link className={`button ${screen.secondary}`} to="log-ind">Log på</Link>
        <Link className={`button ${screen.secondary}`} to="registrer">Opret bruger</Link>
      </div>
      <Link className={styles.back} to="/">Tilbage til forsiden</Link>
    </main>
  );
}

export default UserChoicePage;
