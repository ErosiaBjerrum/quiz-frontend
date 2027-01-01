import screen from "../styles/Screen.module.css";

function DifficultyIcon({ level, className = "" }) {
  return (
    <span className={`${screen.difficultyIcon} ${className}`} aria-hidden="true"
      style={{ "--face-offset": `${(1 - level) * 100}%` }}>
      <img src={faces} alt="" width="480" height="96" />
    </span>
  );
}

export default DifficultyIcon;
import faces from "../assets/difficulty-faces.png";
