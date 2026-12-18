import { Link, useLocation } from "react-router";
import logo from "../assets/quiz-hero.jpg";
import styles from "./HomePage.module.css";
import layout from "./EntryLayout.module.css";

function HomePage({ user }) {
  const { state } = useLocation();
  return (
    <main className={`${layout.entry} ${styles.home}`}>
      <h1>BornQuiz</h1>
      <img className={styles.logo} src={logo} alt="" width="384" height="128" />
      <div className={`${layout.actionGroup} ${styles.actions}`}>
        <Link className="button" to="/opret">Opret quiz</Link>
        <Link className={`button ${styles.join}`} to="/deltag">Deltag i quiz</Link>
        {user && <Link className={`button ${styles.join}`} to="/min-profil">Min profil</Link>}
        {user?.role === "ADMIN" && (
          <Link className={`button ${styles.join}`} to="/administration">Administration</Link>
        )}
      </div>
      {state?.accountDeleted && <p role="status">Din konto er slettet.</p>}
      {state?.quizNotice && <p role="status">{state.quizNotice}</p>}
    </main>
  );
}

export default HomePage;
