function QuestionScreen({ question, onAnswer, hasAnswered = false }) {
  return (
    <div>
      <h2>{question.text}</h2>

      {question.answers.map((answer) => (
        <button
          key={answer.id}
          onClick={() => onAnswer(answer.id)}
          disabled={hasAnswered}
        >
          {answer.text}
        </button>
      ))}
    </div>
  );
}

export default QuestionScreen;