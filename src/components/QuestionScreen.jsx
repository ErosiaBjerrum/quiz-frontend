import { useEffect, useState } from "react";
import screen from "./Screen.module.css";
import QuestionProgress from "./QuestionProgress";
import QuestionTimer from "./QuestionTimer";
import DifficultyIcon from "./DifficultyIcon";
import LeaveQuizButton from "./LeaveQuizButton";
import { difficulties } from "./quizSettings";
import { getCategoryIcon } from "./categoryIcons";
import { API_URL } from "../backendConfig";

function RevealedText({ text, elapsed, characterMillis = 1 }) {
  const length = Array.from(text).length;
  const duration = length * characterMillis;
  if (elapsed >= duration) return text;
  if (elapsed < 0) return <span className={screen.presentationHidden} aria-hidden="true">{text}</span>;

  const fadeWidth = Math.min(100, 500 / length);
  const revealEnd = elapsed / duration * (100 + fadeWidth);
  return (
    <span className={screen.textReveal}
      style={{ "--reveal-end": `${revealEnd}%`, "--reveal-width": `${fadeWidth}%` }}>
      {text}
    </span>
  );
}

function QuestionScreen({ question, progress, totalScore, onAnswer, onLeave, leaveRole, timing, presentation, selectedAnswerId,
  answerRegistered, error, feedback, onNext, nextLabel }) {
  const [now, setNow] = useState(() => performance.now());
  const presenting = Boolean(presentation && !feedback && now < timing.startTime);
  const elapsed = presenting ? now - (timing.startTime - presentation.duration) : Infinity;
  const difficultyVisible = elapsed >= (presentation?.difficultyOffset ?? 0);
  const questionVisible = elapsed >= (presentation?.questionOffset ?? 0);

  useEffect(() => {
    if (!presenting) return;
    const update = () => setNow(performance.now());
    const interval = setInterval(update, 16);
    const timeout = setTimeout(update, Math.max(0, Math.ceil(timing.startTime - performance.now())));
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [presenting, timing?.startTime]);

  const difficultyIndex = difficulties.findIndex(({ value }) => value === question.difficulty);
  const answersLocked = presenting || selectedAnswerId !== undefined || Boolean(feedback);
  const timedOut = timing && feedback?.correct === false && !answerRegistered;
  const feedbackClass = feedback?.correct ? screen.feedbackCorrect
    : timedOut ? screen.feedbackTimeout : screen.feedbackIncorrect;
  const opponentAnswers = feedback?.opponentAnswers ?? [];
  const missedAnswers = opponentAnswers.filter(({ answerId }) => answerId === null).map(({ name }) => name);

  return (
    <>
      <QuestionProgress progress={progress} totalScore={totalScore}>
        {onLeave && <LeaveQuizButton onLeave={onLeave} role={leaveRole} />}
      </QuestionProgress>
      <main className={`${screen.question} ${timing ? screen.multiplayerQuestion : screen.singleplayerQuestion}`}>
        <div className={screen.timerSpace}>
          {timing && !presenting && <QuestionTimer key={timing.endTime} timing={timing} concealed={Boolean(feedback)}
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
              <p className={`${screen.questionCategory} ${elapsed < 0 ? screen.presentationHidden : ""}`}>
                <img className={screen.questionCategoryIcon} src={getCategoryIcon(question.category)} alt="" />
                <span><RevealedText text={question.category} elapsed={elapsed} characterMillis={presentation?.metadataCharacterMillis} /></span>
              </p>
            )}
            {difficultyIndex >= 0 && (
              <p className={`${screen.difficulty} ${difficultyVisible ? "" : screen.presentationHidden}`}>
                <span className={screen.questionDetail}>
                  <DifficultyIcon level={difficultyIndex + 1} />
                  <span><RevealedText text={presentation?.difficultyLabel ?? difficulties[difficultyIndex].label}
                    elapsed={elapsed - (presentation?.difficultyOffset ?? 0)} characterMillis={presentation?.metadataCharacterMillis} /></span>
                </span>
                {!timing && (
                  <span className={`${screen.questionDetail} ${screen.questionPoints}`}>
                    <span aria-hidden="true">🪙</span><span>{question.basePoints} point</span>
                  </span>
                )}
              </p>
            )}
          </div>
          <h2><RevealedText text={question.text} elapsed={elapsed - (presentation?.questionOffset ?? 0)}
            characterMillis={presentation?.questionCharacterMillis} /></h2>
          {question.imagePath && (
            <img className={`${screen.questionImage} ${presentation ? screen.presentationImage : ""} ${questionVisible ? "" : screen.presentationHidden}`}
              src={API_URL + question.imagePath} alt="Billede til spørgsmålet" />
          )}
        </div>

        <div className={`${screen.answers} ${presenting ? screen.presentationHidden : presentation ? screen.answersReveal : ""}`}>
          {question.answers.map((answer) => {
            const selected = answer.id === selectedAnswerId && (!feedback || !timing || answerRegistered);
            const correct = answer.id === feedback?.correctAnswerId;
            const incorrect = feedback?.correct === false && selected;
            const style = correct ? screen.correctAnswer : incorrect ? screen.incorrectAnswer
              : !feedback && selected ? screen.selectedAnswer : "";
            const description = correct ? "rigtigt svar" : incorrect ? "dit forkerte svar" : selected ? "dit valg" : "";
            const opponents = opponentAnswers.filter(({ answerId }) => answerId === answer.id).map(({ name }) => name);
            return (
              <button
                className={style ? `${screen.answer} ${style}` : screen.answer}
                key={answer.id}
                onClick={() => onAnswer(answer.id)}
                disabled={answersLocked}
                aria-label={description ? [answer.text, description, ...opponents].join(", ") : undefined}
              >
                {answer.text}
                {opponents.length > 0 && (
                  <span className={screen.opponentAnswers}>
                    {opponents.map(name => <span className={screen.opponentName} key={name}>{name}</span>)}
                  </span>
                )}
                {(correct || incorrect) && <span className={screen.answerMark} aria-hidden="true">{correct ? "✓" : "×"}</span>}
              </button>
            );
          })}
        </div>
        {missedAnswers.length > 0 && (
          <p className={screen.missedAnswers}><span aria-hidden="true">⏱️</span> Nåede ikke at svare: {missedAnswers.join(", ")}</p>
        )}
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
