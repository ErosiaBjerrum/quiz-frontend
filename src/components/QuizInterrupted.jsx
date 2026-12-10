import screen from "./Screen.module.css";

function QuizInterrupted({ message, onHome }) {
  return (
    <main className={screen.quizInterrupted}>
      <h2>Quizzen er afbrudt</h2>
      <p role="alert">{message}</p>
      <button className={screen.compactActions} onClick={onHome}>Til forsiden</button>
    </main>
  );
}

export default QuizInterrupted;
