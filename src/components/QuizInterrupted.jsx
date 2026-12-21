import screen from "./Screen.module.css";
import Button from "./Button";
import Icon from "./Icon";
import { theme } from "../theme";

function QuizInterrupted({ message, onHome }) {
  return (
    <main className={`${theme.surface} ${theme.panel} ${screen.quizInterrupted}`}>
      <Icon name="close" className={screen.interruptedIcon} />
      <h2>Quizzen er afbrudt</h2>
      <p role="alert">{message}</p>
      <Button className={screen.compactActions} icon="home" onClick={onHome}>Til forsiden</Button>
    </main>
  );
}

export default QuizInterrupted;
