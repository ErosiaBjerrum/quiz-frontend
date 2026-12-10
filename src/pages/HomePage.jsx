import { Link } from "react-router";
import logo from "../assets/quiz-hero.jpg";
import styles from "./HomePage.module.css";
import layout from "./EntryLayout.module.css";

function HomePage() {
  return (
    <main className={`${layout.entry} ${styles.home}`}>
      <h1>BornQuiz</h1>
      <img className={styles.logo} src={logo} alt="" width="384" height="128" />
      <div className={`${layout.actionGroup} ${styles.actions}`}>
        <Link className="button" to="/opret">Opret quiz</Link>
        <Link className={`button ${styles.join}`} to="/deltag">Deltag i quiz</Link>
      </div>
    </main>
  );
}

export default HomePage;
