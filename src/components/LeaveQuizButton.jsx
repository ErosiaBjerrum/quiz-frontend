import { useId, useRef, useState } from "react";
import screen from "./Screen.module.css";
import styles from "./LeaveQuizButton.module.css";

const dialogCopy = {
  singleplayer: {
    title: "Afbryd quiz?",
    description: "Din nuværende quiz afsluttes, hvis du går tilbage nu.",
    confirm: "Afbryd quiz",
  },
  host: {
    title: "Afbryde quiz?",
    description: "Du er vært. Hvis du afbryder, afsluttes quizzen for alle deltagere.",
    confirm: "Afbryd quiz",
  },
  participant: {
    title: "Forlade quizzen?",
    description: "Du vender tilbage til forsiden. Quizzen fortsætter, hvis mindst to spillere bliver tilbage.",
    confirm: "Forlad quiz",
  },
};

function LeaveQuizButton({ onLeave, role = "singleplayer", disabled = false }) {
  const leaveButton = useRef(null);
  const dialog = useRef(null);
  const stayButton = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const copy = dialogCopy[role];

  function openDialog() {
    setError("");
    dialog.current.showModal();
    stayButton.current.focus({ preventScroll: true });
  }

  function closeDialog() {
    dialog.current.close();
  }

  async function confirmLeave() {
    setLeaving(true);
    try {
      await onLeave();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLeaving(false);
    }
  }

  return (
    <>
      <button ref={leaveButton} type="button" className={styles.leaveButton} aria-haspopup="dialog"
        onClick={openDialog} disabled={disabled}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4h7a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-7" />
          <path d="M3 12h11m-4-4 4 4-4 4" />
        </svg>
        Forlad quiz
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => leaveButton.current?.focus({ preventScroll: true })}
        onCancel={(event) => {
          if (leaving) event.preventDefault();
        }}
      >
        <button type="button" className={styles.closeButton} aria-label="Luk dialog" onClick={closeDialog}
          disabled={leaving}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <h2 id={titleId}>{copy.title}</h2>
        <p id={descriptionId}>{copy.description}</p>
        {error && <p className={screen.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button ref={stayButton} type="button" className={screen.secondary} onClick={closeDialog}
            disabled={leaving}>Bliv</button>
          <button type="button" onClick={confirmLeave} disabled={leaving}>
            {leaving ? "Afbryder…" : copy.confirm}
          </button>
        </div>
      </dialog>
    </>
  );
}

export default LeaveQuizButton;
