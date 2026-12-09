import screen from "./Screen.module.css";

function FeedbackScreen({ feedback, onNext }) {
  return (
    <main>
      <h2>{feedback.correct ? "Korrekt!" : "Forkert!"}</h2>

      <p className={`${screen.answerNotice} ${feedback.correct ? screen.correct : screen.wrong}`}>
        Korrekt svar: <strong>{feedback.correctAnswer}</strong>
      </p>
      <dl className={screen.stats}>
        <div>
          <dt>Optjente point</dt>
          <dd>{feedback.pointsEarned}</dd>
        </div>
        <div>
          <dt>Samlede point</dt>
          <dd>{feedback.totalScore}</dd>
        </div>
      </dl>

      <button onClick={onNext}>Fortsæt</button>
    </main>
  );
}

export default FeedbackScreen;
