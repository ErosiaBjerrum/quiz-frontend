function ResultScreen({ result, onRestart }) {
  return (
    <div>
      <h2>Quiz afsluttet!</h2>

      <p>Spiller: {result.username}</p>
      <p>Besvarede spørgsmål: {result.answeredQuestions}/{result.totalQuestions}</p>
      <p>Samlede point: {result.score}/{result.maxScore}</p>

      <button onClick={onRestart}>Start en ny quiz</button>
    </div>
  );
}

export default ResultScreen;