import styles from "./Theme.module.css";
import { themeAssets } from "./assets";
import DifficultyIcon from "../../components/DifficultyIcon";

export function HomeDecoration() {
  return (
    <>
      <img className={`${styles.icon} ${styles.homeQuestion}`} src={themeAssets.icons.question} alt="" />
      <span className={styles.glint} aria-hidden="true" />
      <span className={styles.glint} aria-hidden="true" />
    </>
  );
}

export function DifficultyIndicator({ level }) {
  return <DifficultyIcon level={level} className={styles.difficultyIndicator} />;
}
