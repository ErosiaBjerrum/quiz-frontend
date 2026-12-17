import { useId, useRef } from "react";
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

const roomDialogCopy = {
  host: {
    title: "Forlade rummet?",
    description: "Du er vært. Hvis du forlader rummet, lukkes det for alle deltagere.",
    confirm: "Forlad rum",
  },
  participant: {
    title: "Forlade rummet?",
    description: "Du vender tilbage til forsiden.",
    confirm: "Forlad rum",
  },
};

function LeaveQuizButton({ onLeave, role = "singleplayer", disabled = false, inRoom = false }) {
  const leaveButton = useRef(null);
  const dialog = useRef(null);
  const stayButton = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const copy = inRoom ? roomDialogCopy[role] : dialogCopy[role];

  function openDialog() {
    dialog.current.showModal();
    stayButton.current.focus({ preventScroll: true });
  }

  function closeDialog() {
    dialog.current.close();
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
        {inRoom ? "Forlad rum" : "Forlad quiz"}
      </button>
      <dialog
        ref={dialog}
        className={`${styles.dialog}${inRoom ? ` ${styles.roomDialog}` : ""}`}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => leaveButton.current?.focus({ preventScroll: true })}
      >
        <button type="button" className={styles.closeButton} aria-label="Luk dialog" onClick={closeDialog}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <h2 id={titleId}>{copy.title}</h2>
        <p id={descriptionId}>{copy.description}</p>
        <div className={styles.actions}>
          <button ref={stayButton} type="button" className={screen.secondary} onClick={closeDialog}>Bliv</button>
          <button type="button" onClick={onLeave}>{copy.confirm}</button>
        </div>
      </dialog>
    </>
  );
}

export default LeaveQuizButton;
