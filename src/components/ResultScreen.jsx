import screen from "./Screen.module.css";

function ResultScreen({ result, onRestart }) {
  return (
    <main>
      <h2>Quiz afsluttet!</h2>

      <dl className={screen.stats}>
        <div>
          <dt>Spiller</dt>
          <dd>{result.username}</dd>
        </div>
        <div>
          <dt>Besvarede spørgsmål</dt>
          <dd>{result.answeredQuestions}/{result.totalQuestions}</dd>
        </div>
        <div>
          <dt>Samlede point</dt>
          <dd>{result.score}/{result.maxScore}</dd>
        </div>
      </dl>

      <button onClick={onRestart}>Start en ny quiz</button>
    </main>
  );
}

export default ResultScreen;
