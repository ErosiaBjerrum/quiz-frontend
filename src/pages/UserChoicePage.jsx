import { Link } from "react-router";
import styles from "./Navigation.module.css";

function UserChoicePage({ action }) {
  return (
    <main className={styles.page}>
      <h1>{action === "opret" ? "Opret quiz" : "Deltag i quiz"}</h1>
      <Link className={styles.action} to="spil">Spil som gæst</Link>
      <Link className={styles.action} to="log-ind">Log ind</Link>
      <Link className={styles.action} to="registrer">Registrér</Link>
      <Link className={styles.back} to="/">Tilbage til forsiden</Link>
    </main>
  );
}

export default UserChoicePage;
