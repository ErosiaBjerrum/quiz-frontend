import screen from "./Screen.module.css";
import QuestionProgress from "./QuestionProgress";
import QuestionTimer from "./QuestionTimer";
import DifficultyIcon from "./DifficultyIcon";
import LeaveQuizButton from "./LeaveQuizButton";
import { difficulties } from "./quizSettings";

function QuestionScreen({ question, progress, totalScore, onAnswer, onLeave, leaveRole, timing, selectedAnswerId,
  showAnswerStatus, feedback, onNext, nextLabel, waitingForHost, isAdvancing, hasAnswered = false,
  showDifficultyPoints = true }) {
  const difficultyIndex = difficulties.findIndex(({ value }) => value === question.difficulty);
  const points = difficultyIndex + 1;
  const correctAnswerId = feedback?.correctAnswerId ?? (feedback?.correct ? selectedAnswerId
    : question.answers.find((answer) => answer.text === feedback?.correctAnswer && answer.id !== selectedAnswerId)?.id);
  const isLastQuestion = progress?.total > 0 && progress.current === progress.total;

  return (
    <>
      <QuestionProgress progress={progress} totalScore={totalScore}>
        {onLeave && <LeaveQuizButton onLeave={onLeave} role={leaveRole} />}
      </QuestionProgress>
      <main className={screen.question}>
        {timing && <QuestionTimer key={timing.endTime} timing={timing} concealed={Boolean(feedback)} />}
        <div className={screen.questionHeading}>
          {points > 0 && (
            <p className={screen.difficulty}>
              <DifficultyIcon level={points} />
              <span>{difficulties[difficultyIndex].label}{showDifficultyPoints && ` · ${points} point`}</span>
            </p>
          )}
          <h2>{question.text}</h2>
        </div>

        <div className={screen.answers}>
          {question.answers.map((answer) => {
            const selected = answer.id === selectedAnswerId;
            const correct = Boolean(feedback) && answer.id === correctAnswerId;
            const incorrect = feedback?.correct === false && selected && !correct;
            const style = correct ? screen.correctAnswer : incorrect ? screen.incorrectAnswer
              : !feedback && selected ? screen.selectedAnswer : "";
            const description = correct ? "rigtigt svar" : incorrect ? "dit forkerte svar" : selected ? "dit valg" : "";
            return (
              <button
                className={style ? `${screen.answer} ${style}` : screen.answer}
                key={answer.id}
                onClick={() => onAnswer(answer.id)}
                disabled={hasAnswered || Boolean(feedback)}
                aria-label={description ? `${answer.text}, ${description}` : undefined}
              >
                {answer.text}
                {(correct || incorrect) && <span className={screen.answerMark} aria-hidden="true">{correct ? "✓" : "×"}</span>}
              </button>
            );
          })}
        </div>
        <div className={screen.questionFooter}>
          {showAnswerStatus !== undefined && (
            <p className={screen.answerStatus} role="status" aria-hidden={showAnswerStatus && !feedback ? undefined : true}>
              <strong>Dit svar er registreret.</strong>
              <br />
              Venter på de øvrige spillere…
            </p>
          )}
          <div className={screen.questionFeedback} aria-hidden={!feedback}>
            <p className={feedback?.correct ? screen.feedbackCorrect : screen.feedbackIncorrect} role="status">
              {feedback && <strong>{feedback.correct ? "Korrekt!" : "Forkert!"}</strong>}
              {feedback?.correct && feedback.pointsEarned > 0 && (
                <span className={screen.feedbackPoints}>+{feedback.pointsEarned} point</span>
              )}
            </p>
            {onNext && (
              <button className={screen.compactActions} onClick={onNext} disabled={!feedback || isAdvancing}>
                {nextLabel ?? (isLastQuestion ? "Se resultatet" : "Næste spørgsmål")}
              </button>
            )}
            {waitingForHost && <p>Afventer vært...</p>}
          </div>
        </div>
      </main>
    </>
  );
}

export default QuestionScreen;
