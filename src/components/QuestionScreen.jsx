function QuestionScreen({ question, onAnswer }) {
  return (
    <div>
      <h2>{question.text}</h2>

      {question.answers.map((answer) => (
        <button
          key={answer.id}
          onClick={() => onAnswer(answer.id)}
        >
          {answer.text}
        </button>
      ))}
    </div>
  );
}

export default QuestionScreen;