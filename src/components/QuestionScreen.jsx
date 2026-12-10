import screen from "./Screen.module.css";
import QuestionProgress from "./QuestionProgress";
import DifficultyIcon from "./DifficultyIcon";
import LeaveQuizButton from "./LeaveQuizButton";
import { difficulties } from "./quizSettings";

function QuestionScreen({ question, progress, onAnswer, onLeave, leaveRole, hasAnswered = false }) {
  const difficultyIndex = difficulties.findIndex(({ value }) => value === question.difficulty);
  const points = difficultyIndex + 1;

  return (
    <>
      <QuestionProgress progress={progress}>
        {onLeave && <LeaveQuizButton onLeave={onLeave} role={leaveRole} />}
      </QuestionProgress>
      <main className={screen.question}>
        <div className={screen.questionHeading}>
          {points > 0 && (
            <p className={screen.difficulty}>
              <DifficultyIcon level={points} />
              <span>{difficulties[difficultyIndex].label} · {points} point</span>
            </p>
          )}
          <h2>{question.text}</h2>
        </div>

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
    </>
  );
}

export default QuestionScreen;
