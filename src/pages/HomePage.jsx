import { Link } from "react-router";
import styles from "./Navigation.module.css";

function HomePage() {
  return (
    <main className={styles.page}>
      <h1>BornQuiz</h1>
      <Link className={styles.action} to="/opret">Opret quiz</Link>
      <Link className={styles.action} to="/deltag">Deltag i quiz</Link>
    </main>
  );
}

export default HomePage;
