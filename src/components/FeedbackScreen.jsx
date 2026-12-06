function FeedbackScreen({ feedback, onNext }) {
  return (
    <div>
      <h2>{feedback.correct ? "Korrekt!" : "Forkert!"}</h2>

      <p>Korrekt svar: {feedback.correctAnswer}</p>
      <p>Optjente point: {feedback.pointsEarned}</p>
      <p>Samlede point: {feedback.totalScore}</p>

      <button onClick={onNext}>Fortsæt</button>
    </div>
  );
}

export default FeedbackScreen;