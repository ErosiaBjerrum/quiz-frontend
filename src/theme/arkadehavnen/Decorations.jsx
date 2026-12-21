import styles from "./Theme.module.css";
import DifficultyIcon from "../../components/DifficultyIcon";

export function DifficultyIndicator({ level }) {
  return <DifficultyIcon level={level} className={styles.difficultyIndicator} />;
}
