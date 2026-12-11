import { useEffect, useState } from "react";
import styles from "./QuestionTimer.module.css";

function QuestionTimer({ timing: { duration, endTime }, concealed = false }) {
  const [initialRemaining] = useState(() => Math.max(0, Math.min(duration, endTime - performance.now())));
  const [remaining, setRemaining] = useState(initialRemaining);

  useEffect(() => {
    if (concealed) return;
    const update = () => {
      const timeLeft = Math.max(0, Math.min(duration, endTime - performance.now()));
      setRemaining(timeLeft);
      if (timeLeft === 0) window.clearInterval(interval);
    };
    const interval = window.setInterval(update, 50);
    update();
    return () => window.clearInterval(interval);
  }, [duration, endTime, concealed]);

  const fraction = remaining / duration;
  const color = fraction >= .5 ? styles.green : fraction >= .2 ? styles.orange : styles.red;

  return (
    <div className={`${styles.timer} ${color}`} role="timer" aria-label="Sekunder tilbage"
      aria-hidden={concealed ? true : undefined}>
      <span>{Math.ceil(remaining / 1000)}</span>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{
          animationDuration: `${duration}ms`,
          animationDelay: `${initialRemaining - duration}ms`,
        }} />
      </div>
    </div>
  );
}

export default QuestionTimer;
