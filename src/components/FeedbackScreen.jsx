import screen from "./Screen.module.css";
import styles from "./FeedbackScreen.module.css";
import QuestionProgress from "./QuestionProgress";

function FeedbackScreen({ feedback, progress, onNext, isAdvancing = false }) {
  const { correct, correctAnswer, pointsEarned, totalScore } = feedback;
  const isLastQuestion = progress?.total > 0 && progress.current === progress.total;
  const title = correct == null ? "Runden er afsluttet" : correct ? "Korrekt!" : "Forkert!";
  const outcome = correct == null ? "" : correct ? styles.correct : styles.incorrect;
  const showRoundPoints = correct == null && pointsEarned != null;

  return (
    <>
      <QuestionProgress progress={progress} totalScore={totalScore} />
      <main className={styles.feedback}>
        <div className={`${styles.outcome} ${outcome}`}>
          {correct != null && <span className={styles.mark} aria-hidden="true">{correct ? "✓" : null}</span>}
          <h2>{title}</h2>
          {correct === true && pointsEarned > 0 && <p className={styles.correctPoints}>+{pointsEarned} point</p>}
        </div>

        {correct !== true && (
          <p className={styles.answer}>
            Rigtigt svar:
            <strong className={correct == null ? styles.plainAnswer : styles.revealedAnswer}>{correctAnswer}</strong>
          </p>
        )}

        {showRoundPoints && (
          <dl className={styles.points}>
            <div>
              <dt>Point for spørgsmålet</dt>
              <dd className={pointsEarned === 0 ? styles.zeroPoints : undefined}>
                {pointsEarned > 0 ? "+" : ""}{pointsEarned}
              </dd>
            </div>
          </dl>
        )}

        {onNext && (
          <button className={screen.compactActions} onClick={onNext} disabled={isAdvancing}>
            {isLastQuestion ? "Se resultatet" : "Næste spørgsmål"}
          </button>
        )}
      </main>
    </>
  );
}

export default FeedbackScreen;
