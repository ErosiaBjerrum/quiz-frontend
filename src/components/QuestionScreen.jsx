import screen from "./Screen.module.css";

function QuestionScreen({ question, onAnswer, hasAnswered = false }) {
  return (
    <main className={screen.question}>
      <h2>{question.text}</h2>

      <div className={screen.answers}>
        {question.answers.map((answer) => (
          <button
            className={screen.answer}
            key={answer.id}
            onClick={() => onAnswer(answer.id)}
            disabled={hasAnswered}
          >
            {answer.text}
          </button>
        ))}
      </div>
    </main>
  );
}

export default QuestionScreen;
