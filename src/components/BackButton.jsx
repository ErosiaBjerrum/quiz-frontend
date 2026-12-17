import { Link } from "react-router";
import styles from "./BackButton.module.css";

function BackButton({ to, onClick, disabled }) {
  const icon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5m7-7-7 7 7 7" />
    </svg>
  );

  return to ? (
    <Link className={styles.back} to={to} aria-label="Tilbage">{icon}</Link>
  ) : (
    <button className={styles.back} type="button" onClick={onClick} disabled={disabled} aria-label="Tilbage">
      {icon}
    </button>
  );
}

export default BackButton;
