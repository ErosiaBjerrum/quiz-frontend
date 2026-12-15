import screen from "./Screen.module.css";
import QuestionProgress from "./QuestionProgress";
import QuestionTimer from "./QuestionTimer";
import DifficultyIcon from "./DifficultyIcon";
import LeaveQuizButton from "./LeaveQuizButton";
import { difficulties } from "./quizSettings";

function QuestionScreen({ question, progress, totalScore, onAnswer, onLeave, leaveRole, timing, selectedAnswerId,
  answerRegistered, error, feedback, onNext, nextLabel }) {
  const difficultyIndex = difficulties.findIndex(({ value }) => value === question.difficulty);
  const answersLocked = selectedAnswerId !== undefined || Boolean(feedback);

  return (
    <>
      <QuestionProgress progress={progress} totalScore={totalScore}>
        {onLeave && <LeaveQuizButton onLeave={onLeave} role={leaveRole} />}
      </QuestionProgress>
      <main className={screen.question}>
        {timing && <QuestionTimer key={timing.endTime} timing={timing} concealed={Boolean(feedback)} />}
        <div className={screen.questionHeading}>
          {difficultyIndex >= 0 && (
            <p className={screen.difficulty}>
              <DifficultyIcon level={difficultyIndex + 1} />
              <span>{difficulties[difficultyIndex].label}{!timing && ` · ${question.basePoints} point`}</span>
            </p>
          )}
          <h2>{question.text}</h2>
        </div>

        <div className={screen.answers}>
          {question.answers.map((answer) => {
            const selected = answer.id === selectedAnswerId;
            const correct = answer.id === feedback?.correctAnswerId;
            const incorrect = feedback?.correct === false && selected;
            const style = correct ? screen.correctAnswer : incorrect ? screen.incorrectAnswer
              : !feedback && selected ? screen.selectedAnswer : "";
            const description = correct ? "rigtigt svar" : incorrect ? "dit forkerte svar" : selected ? "dit valg" : "";
            return (
              <button
                className={style ? `${screen.answer} ${style}` : screen.answer}
                key={answer.id}
                onClick={() => onAnswer(answer.id)}
                disabled={answersLocked}
                aria-label={description ? `${answer.text}, ${description}` : undefined}
              >
                {answer.text}
                {(correct || incorrect) && <span className={screen.answerMark} aria-hidden="true">{correct ? "✓" : "×"}</span>}
              </button>
            );
          })}
        </div>
        <div className={screen.questionFooter}>
          {error && <p className={screen.error} role="alert">{error}</p>}
          {timing && (
            <p className={screen.answerStatus} role="status" aria-hidden={answerRegistered && !feedback ? undefined : true}>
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
              <button className={screen.compactActions} onClick={onNext} disabled={!feedback}>
                {nextLabel}
              </button>
            )}
            {timing && !onNext && <p>Afventer vært...</p>}
          </div>
        </div>
      </main>
    </>
  );
}

export default QuestionScreen;
