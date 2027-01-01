import screen from "../../styles/Screen.module.css";
import progress from "../QuestionProgress.module.css";
import styles from "./SingleplayerResultScreen.module.css";
import { getSingleplayerResult } from "./singleplayerResults.js";
import Button from "../../components/Button";
import Icon from "../../components/Icon";
import { theme } from "../../theme";

function SingleplayerResultScreen({ result, onRestart }) {
  const { score, maxScore } = result;
  const { title, illustration, description, pointShare } = getSingleplayerResult(score, maxScore);

  return (
    <main className={styles.result}>
      <header className={styles.heading}>
        <Icon name="trophy" className={styles.trophy} />
        <h2>Quiz gennemført!</h2>
      </header>

      <div className={`${theme.surface} ${theme.panel} ${styles.outcome}`}>
        <img src={illustration} alt={description} width="240" height="184" />
        <h3>{title}</h3>
      </div>

      <div className={styles.points}>
        <progress className={`${progress.bar} ${styles.bar}`} value={pointShare} max={1} aria-label="Andel af mulige point" />
        <p className={styles.scoreSummary}>
          <Icon name="correct" />
          {score.toLocaleString("da-DK")} af {maxScore.toLocaleString("da-DK")} point
        </p>
      </div>

      <Button className={screen.compactActions} icon="home" onClick={onRestart}>Til forsiden</Button>
    </main>
  );
}

export default SingleplayerResultScreen;
