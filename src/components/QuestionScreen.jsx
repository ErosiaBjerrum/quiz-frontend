import { useEffect, useState } from "react";
import styles from "./QuestionScreen.module.css";
import QuestionProgress from "./QuestionProgress";
import QuestionTimer from "./QuestionTimer";
import LeaveQuizButton from "./LeaveQuizButton";
import Button from "./Button";
import Icon from "./Icon";
import { theme, DifficultyIndicator } from "../theme";
import { difficulties } from "./quizSettings";
import { deadlinePassedMessage } from "./quizData";
import { API_URL } from "../backendConfig";

function RevealedText({ text, elapsed, characterMillis = 1 }) {
  const length = Array.from(text).length;
  const duration = length * characterMillis;
  if (elapsed >= duration) return text;
  if (elapsed < 0) return <span className={styles.presentationHidden} aria-hidden="true">{text}</span>;

  const fadeWidth = Math.min(100, 500 / length);
  const revealEnd = elapsed / duration * (100 + fadeWidth);
  return (
    <span className={theme.textReveal}
      style={{ "--reveal-end": `${revealEnd}%`, "--reveal-width": `${fadeWidth}%` }}>
      {text}
    </span>
  );
}

function QuestionScreen({ question, progress, totalScore, onAnswer, onLeave, leaveRole, timing, presentation, selectedAnswerId,
  answerRegistered, error, feedback, onNext, nextLabel, connectionNotice, connectionLocked, nextDisabled, waitingForHost, soloChoice }) {
  const [now, setNow] = useState(() => performance.now());
  const presenting = Boolean(presentation && !feedback && now < timing.startTime);
  const elapsed = presenting ? now - (timing.startTime - presentation.duration) : Infinity;
  const difficultyElapsed = Math.max(0, elapsed) - (presentation?.difficultyOffset ?? 0);
  const difficultyVisible = difficultyElapsed >= 0;
  const questionVisible = elapsed >= (presentation?.questionOffset ?? 0);
  const { current } = progress;

  useEffect(() => {
    if (current > 0) document.body.scrollTo(0, 0);
  }, [current]);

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
  const answersLocked = presenting || connectionLocked || answerRegistered || selectedAnswerId !== undefined || Boolean(feedback);
  const timedOut = timing && feedback?.correct === false && !answerRegistered;
  const earnedPoints = feedback?.correct && feedback.pointsEarned > 0;
  const showFeedbackSlot = !timing || earnedPoints;
  const feedbackClass = feedback?.correct ? styles.feedbackCorrect : styles.feedbackIncorrect;
  const opponentAnswers = feedback?.opponentAnswers ?? [];
  const missedAnswers = opponentAnswers.filter(({ answerId }) => answerId === null).map(({ name }) => name);
  const noticeInFeedback = Boolean(feedback && (connectionLocked || soloChoice || (waitingForHost && !onNext)));

  return (
    <main className={`${theme.theme} ${styles.questionPage} ${timing ? styles.multiplayerQuestion : ""}`}>
      <QuestionProgress progress={progress} totalScore={totalScore} variant="game">
        {onLeave && <LeaveQuizButton onLeave={onLeave} role={leaveRole} variant="game" />}
      </QuestionProgress>
      <div className={styles.play}>
        {timing && (
          <div className={styles.timerSpace}>
            {timedOut ? (
              <p className={`${theme.surface} ${theme.timeoutBanner} ${styles.timeoutBanner}`} role="status">
                <Icon name="timer" /><span>For langsom!</span>
              </p>
            ) : !presenting && <QuestionTimer key={timing.endTime} timing={timing} concealed={Boolean(feedback)}
              answered={answersLocked || answerRegistered} />}
          </div>
        )}
        <section className={`${theme.surface} ${styles.card}`}>
          {question.category && (
            <p className={`${theme.surface} ${theme.badge} ${styles.questionCategory}`}>
              <Icon category={question.category} categoryIconKey={question.categoryIconKey} className={styles.questionCategoryIcon} />
              <span>{question.category}</span>
            </p>
          )}
          <div className={styles.questionMeta}>
            {difficultyIndex >= 0 && (
              <p className={`${styles.difficulty} ${difficultyVisible ? "" : styles.presentationHidden}`}>
                <span className={styles.questionDetail}>
                  <DifficultyIndicator level={difficultyIndex + 1} />
                  <span><RevealedText text={presentation?.difficultyLabel ?? difficulties[difficultyIndex].label}
                    elapsed={difficultyElapsed} characterMillis={presentation?.metadataCharacterMillis} /></span>
                </span>
                {!timing && (
                  <span className={`${styles.questionDetail} ${styles.questionPoints}`}>
                    <Icon name="point" /><span>{question.basePoints} point</span>
                  </span>
                )}
              </p>
            )}
          </div>
          <h2 className={question.text.length > 55 ? styles.longQuestion : undefined}><RevealedText text={question.text} elapsed={elapsed - (presentation?.questionOffset ?? 0)}
            characterMillis={presentation?.questionCharacterMillis} /></h2>
          {question.imagePath && (
            <img className={`${styles.questionImage} ${questionVisible ? "" : styles.presentationHidden}`}
              src={API_URL + question.imagePath} alt="Billede til spørgsmålet" />
          )}
        </section>

        <div className={`${styles.answers} ${presenting ? styles.presentationHidden : presentation ? theme.answersReveal : ""}`}>
          {question.answers.map((answer) => {
            const selected = answer.id === selectedAnswerId && (!feedback || !timing || answerRegistered);
            const correct = answer.id === feedback?.correctAnswerId;
            const incorrect = feedback?.correct === false && selected;
            const state = correct ? "correct" : incorrect ? "incorrect"
              : !feedback && selected ? "selected" : undefined;
            const description = correct ? "rigtigt svar" : incorrect ? "dit forkerte svar" : selected ? "dit valg" : "";
            const opponents = opponentAnswers.filter(({ answerId }) => answerId === answer.id).map(({ name }) => name);
            return (
              <Button
                className={styles.answer}
                variant="answer"
                state={state}
                key={answer.id}
                onClick={() => onAnswer(answer.id)}
                disabled={answersLocked}
                aria-label={description ? [answer.text, description, ...opponents].join(", ") : undefined}
              >
                <span className={styles.answerText}>{answer.text}</span>
                {opponents.length > 0 && (
                  <span className={styles.opponentAnswers}>
                    {opponents.map(name => <span className={`${styles.opponentName} ${theme.nameChip}`} key={name}>{name}</span>)}
                  </span>
                )}
                {(correct || incorrect) && <Icon className={styles.answerMark} name={correct ? "correct" : "incorrect"} />}
              </Button>
            );
          })}
        </div>
      </div>
      <footer className={styles.questionFooter}>
        {missedAnswers.length > 0 && (
          <p className={styles.missedAnswers}><Icon name="timer" /><span>{new Intl.ListFormat("da").format(missedAnswers)} nåede ikke at svare</span></p>
        )}
        {error && !(timedOut && error === deadlinePassedMessage) && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.statusSpace}>
          {timing && (
            <p className={styles.answerStatus} role="status" aria-hidden={answerRegistered && !feedback ? undefined : true}>
              <strong>Dit svar er registreret.</strong>
              <br />
              Venter på de øvrige spillere…
            </p>
          )}
          <div className={styles.questionFeedback} aria-hidden={!feedback}>
            <div className={`${styles.feedbackMessage} ${showFeedbackSlot ? "" : styles.visuallyHidden}`}>
              {feedback && !timedOut && (
                <p className={`${styles.roundFeedback} ${theme.feedbackReveal} ${feedbackClass}`} role="status">
                  <strong className={styles.visuallyHidden}>
                    {feedback.correct ? "Korrekt!" : "Forkert!"}
                  </strong>
                  {earnedPoints && <span>+{feedback.pointsEarned} point</span>}
                </p>
              )}
            </div>
            {onNext && !soloChoice && !connectionLocked && (
              <Button className={styles.next} variant="secondary" onClick={onNext} disabled={!feedback || nextDisabled}>
                {nextLabel ?? "Næste"}
              </Button>
            )}
            {timing && !onNext && !waitingForHost && !soloChoice && !connectionLocked && (
              <p className={styles.hostWaiting}>
                <Icon name="hourglass" className={theme.waitingIcon} /><span>Venter på værten...</span>
              </p>
            )}
            {noticeInFeedback && connectionNotice}
          </div>
        </div>
        {!noticeInFeedback && connectionNotice}
      </footer>
    </main>
  );
}

export default QuestionScreen;
