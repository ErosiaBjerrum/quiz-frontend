import screen from "./Screen.module.css";
import progress from "./QuestionProgress.module.css";
import styles from "./ResultScreen.module.css";
import { getSingleplayerResult } from "./singleplayerResults.js";

function ResultScreen({ result, correctCount, onRestart }) {
  const { score, maxScore, totalQuestions } = result;
  const { title, illustration, description, pointShare } = getSingleplayerResult(score, maxScore);

  return (
    <main className={styles.result}>
      <header className={styles.heading}>
        <div className={styles.trophy} aria-hidden="true">
          <span className={styles.cup} />
          <span className={styles.stem} />
        </div>
        <h2>Quiz gennemført!</h2>
      </header>

      <div className={styles.outcome}>
        <img src={illustration} alt={description} width="240" height="184" />
        <h3>{title}</h3>
      </div>

      <div className={styles.points}>
        <progress className={`${progress.bar} ${styles.bar}`} value={pointShare} max={1} aria-label="Andel af mulige point" />
        <p className={styles.correctCount}>
          <span aria-hidden="true">✓</span>
          {correctCount} af {totalQuestions} rigtige
        </p>
      </div>

      <button className={screen.compactActions} onClick={onRestart}>Til forsiden</button>
    </main>
  );
}

export default ResultScreen;
