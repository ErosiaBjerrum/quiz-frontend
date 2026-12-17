import screen from "./Screen.module.css";
import QuestionProgress from "./QuestionProgress";
import QuestionTimer from "./QuestionTimer";
import DifficultyIcon from "./DifficultyIcon";
import LeaveQuizButton from "./LeaveQuizButton";
import { difficulties } from "./quizSettings";
import { getCategoryIcon } from "./categoryIcons";
import { API_URL } from "../backendConfig";

function QuestionScreen({ question, progress, totalScore, onAnswer, onLeave, leaveRole, timing, selectedAnswerId,
  answerRegistered, error, feedback, onNext, nextLabel }) {
  const difficultyIndex = difficulties.findIndex(({ value }) => value === question.difficulty);
  const answersLocked = selectedAnswerId !== undefined || Boolean(feedback);
  const timedOut = timing && feedback?.correct === false && !answerRegistered;
  const feedbackClass = feedback?.correct ? screen.feedbackCorrect
    : timedOut ? screen.feedbackTimeout : screen.feedbackIncorrect;

  return (
    <>
      <QuestionProgress progress={progress} totalScore={totalScore}>
        {onLeave && <LeaveQuizButton onLeave={onLeave} role={leaveRole} />}
      </QuestionProgress>
      <main className={`${screen.question} ${timing ? screen.multiplayerQuestion : screen.singleplayerQuestion}`}>
        <div className={screen.timerSpace}>
          {timing && <QuestionTimer key={timing.endTime} timing={timing} concealed={Boolean(feedback)}
            answered={answersLocked || answerRegistered} />}
          {feedback && (
            <p className={`${screen.roundFeedback} ${feedbackClass}`} role="status">
              <strong>{feedback.correct ? "Korrekt!" : timedOut ? "Tiden er gået!" : "Forkert!"}</strong>
              {feedback.correct && feedback.pointsEarned > 0 && (
                <span>+{feedback.pointsEarned} point</span>
              )}
            </p>
          )}
        </div>
        <div className={screen.questionHeading}>
          <div className={screen.questionMeta}>
            {question.category && (
              <p className={screen.questionCategory}>
                <img className={screen.questionCategoryIcon} src={getCategoryIcon(question.category)} alt="" />
                <span>{question.category}</span>
              </p>
            )}
            {difficultyIndex >= 0 && (
              <p className={screen.difficulty}>
                <span className={screen.questionDetail}>
                  <DifficultyIcon level={difficultyIndex + 1} />
                  <span>{difficulties[difficultyIndex].label}</span>
                </span>
                {!timing && (
                  <span className={`${screen.questionDetail} ${screen.questionPoints}`}>
                    <span aria-hidden="true">🪙</span><span>{question.basePoints} point</span>
                  </span>
                )}
              </p>
            )}
          </div>
          <h2>{question.text}</h2>
          {question.imagePath && (
            <img className={screen.questionImage} src={API_URL + question.imagePath} alt="Billede til spørgsmålet" />
          )}
        </div>

        <div className={screen.answers}>
          {question.answers.map((answer) => {
            const selected = answer.id === selectedAnswerId && (!feedback || !timing || answerRegistered);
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
            {onNext && (
              <button className={screen.compactActions} onClick={onNext} disabled={!feedback}>
                {nextLabel}
              </button>
            )}
            {timing && !onNext && <p className={screen.hostWaiting}>Vi venter på værten ...</p>}
          </div>
        </div>
      </main>
    </>
  );
}

export default QuestionScreen;
