import { useId } from "react";
import Icon from "../components/Icon";
import { teamColors } from "../theme";
import styles from "./QuestionProgress.module.css";

function QuestionProgress({ progress: { current, total }, totalScore, teamNumber, teamName, label = "Spørgsmål", children, variant }) {
  const labelId = useId();

  if (variant === "game") {
    return (
      <header className={styles.gameProgress}>
        <div className={styles.gameLabels}>
          <p className={styles.gameCounter} id={labelId}>{label} <span className={styles.gameCounterNumber}>{current}/{total}</span></p>
          {teamNumber ? (
            <p className={`${styles.gameScore} ${styles.teamName}`} style={{ color: teamColors[teamNumber - 1] }}>
              {teamName}
            </p>
          ) : totalScore != null && <p className={styles.gameScore}><Icon name="trophy" />{totalScore} point</p>}
          {children && <div className={styles.gameAction}>{children}</div>}
        </div>
        <div className={styles.meter}>
          <progress className={styles.bar} aria-labelledby={labelId} value={current} max={total} />
          <div className={styles.segments} aria-hidden="true">
            {Array.from({ length: total }, (_, index) => <span className={index < current ? styles.filled : ""} key={index} />)}
          </div>
        </div>
      </header>
    );
  }

  return (
    <div className={styles.progress}>
      <div className={styles.labels}>
        <p id={labelId}>{label} <span className={styles.counterNumber}>{current}/{total}</span></p>
        {totalScore != null && <p className={styles.score}>{totalScore} point</p>}
      </div>
      <progress className={styles.bar} aria-labelledby={labelId} value={current} max={total} />
      {children}
    </div>
  );
}

export default QuestionProgress;
