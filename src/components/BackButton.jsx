import Button from "./Button";
import styles from "./BackButton.module.css";

function BackButton({ to, onClick, disabled }) {
  return <Button className={styles.back} variant="secondary" icon="back" to={to}
    onClick={onClick} disabled={disabled} aria-label="Tilbage" />;
}

export default BackButton;
