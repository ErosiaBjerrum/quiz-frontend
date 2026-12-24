import Button from "./Button";
import styles from "./BackButton.module.css";

function BackButton({ to, onClick, disabled, label, variant = label ? "primary" : "secondary" }) {
  return <Button className={label ? `${styles.back} ${styles.labeled}` : styles.back}
    variant={variant} icon="back" to={to}
    onClick={onClick} disabled={disabled} aria-label="Tilbage">{label}</Button>;
}

export default BackButton;
