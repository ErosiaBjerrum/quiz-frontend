import { Link } from "react-router";
import logo from "../assets/quiz-hero.jpg";
import styles from "./HomePage.module.css";

function HomePage() {
  return (
    <main className={styles.home}>
      <h1>BornQuiz</h1>
      <img className={styles.logo} src={logo} alt="" width="384" height="128" />
      <div className={styles.actions}>
        <Link className={`button ${styles.action}`} to="/opret">Opret quiz</Link>
        <Link className={`button ${styles.action} ${styles.join}`} to="/deltag">Deltag i quiz</Link>
      </div>
    </main>
  );
}

export default HomePage;
