import { Link } from "react-router";
import styles from "./HomePage.module.css";

function HomePage() {
  return (
    <main className={styles.home}>
      <h1>BornQuiz</h1>
      <div className={styles.actions}>
        <Link className={`button ${styles.action}`} to="/opret">Opret quiz</Link>
        <Link className={`button ${styles.action} ${styles.join}`} to="/deltag">Deltag i quiz</Link>
      </div>
    </main>
  );
}

export default HomePage;
