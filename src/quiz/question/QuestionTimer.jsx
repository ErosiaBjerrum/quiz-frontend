import { useEffect, useState } from "react";
import styles from "./QuestionTimer.module.css";
import { theme } from "../../theme";

function QuestionTimer({ timing: { duration, endTime }, concealed = false, answered = false, onTimeout }) {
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
    const deadline = window.setTimeout(() => {
      update();
      if (!answered) onTimeout?.();
    }, Math.max(0, Math.ceil(endTime - performance.now()) + (onTimeout ? 1 : 0)));
    update();
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(deadline);
    };
  }, [duration, endTime, concealed, answered, onTimeout]);

  const fraction = remaining / duration;
  const color = fraction > .5 ? styles.green : fraction > .25 ? styles.orange : styles.red;
  const urgent = !concealed && !answered && remaining > 0 && remaining <= 10_000;

  return (
    <div className={`${styles.timer} ${color}`} role="timer" aria-label="Sekunder tilbage"
      aria-hidden={concealed ? true : undefined}>
      <span>{Math.ceil(remaining / 1000)}</span>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className={styles.track} cx="50" cy="50" r="44" />
        <circle className={styles.fill} cx="50" cy="50" r="44" pathLength="100"
          visibility={remaining === 0 ? "hidden" : undefined}
          style={{
            animationDuration: `${duration}ms`,
            animationDelay: `${initialRemaining - duration}ms`,
          }} />
      </svg>
      {urgent && <div className={theme.edgeGlow} aria-hidden="true" />}
    </div>
  );
}

export default QuestionTimer;
