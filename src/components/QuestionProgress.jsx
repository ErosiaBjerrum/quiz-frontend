import { useId } from "react";
import styles from "./QuestionProgress.module.css";

function QuestionProgress({ progress: { current, total }, totalScore, label = "Spørgsmål", children }) {
  const labelId = useId();

  return (
    <div className={styles.progress}>
      <div className={styles.labels}>
        <p id={labelId}>{label} {current} af {total}</p>
        {totalScore != null && <p className={styles.score}>{totalScore} point</p>}
      </div>
      <progress className={styles.bar} aria-labelledby={labelId} value={current} max={total} />
      {children}
    </div>
  );
}

export default QuestionProgress;
