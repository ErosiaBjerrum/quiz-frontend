import { useId } from "react";
import styles from "./QuestionProgress.module.css";

function QuestionProgress({ progress, totalScore, label = "Spørgsmål", children }) {
  const labelId = useId();
  const { current, total } = progress ?? {};
  const hasProgress = Number.isInteger(current) && Number.isInteger(total) && current >= 1 && current <= total;

  if (!hasProgress && totalScore == null && !children) {
    return null;
  }

  return (
    <div className={styles.progress}>
      <div className={styles.labels}>
        {hasProgress && <p id={labelId}>{label} {current} af {total}</p>}
        {totalScore != null && <p className={styles.score}>{totalScore} point</p>}
      </div>
      {hasProgress && <progress className={styles.bar} aria-labelledby={labelId} value={current} max={total} />}
      {children}
    </div>
  );
}

export default QuestionProgress;
