import { useId, useRef } from "react";
import screen from "./Screen.module.css";
import styles from "./LeaveQuizButton.module.css";
import Icon from "./Icon";
import Button from "./Button";
import { theme } from "../theme";

const dialogCopy = {
  singleplayer: {
    title: "Afbryd quiz?",
    description: "Din nuværende quiz afsluttes, hvis du går tilbage nu.",
    confirm: "Afbryd quiz",
  },
  host: {
    title: "Forlade quizzen?",
    description: "Du er vært. Hvis du forlader quizzen, overtager en anden tilsluttet spiller værtsrollen.",
    confirm: "Forlad quiz",
  },
  participant: {
    title: "Forlade quizzen?",
    description: "Du vender tilbage til forsiden. De øvrige spillere kan fortsætte quizzen.",
    confirm: "Forlad quiz",
  },
};

const roomDialogCopy = {
  host: {
    title: "Forlade rummet?",
    description: "Du er vært. Hvis du forlader rummet, overtager en anden tilsluttet spiller værtsrollen.",
    confirm: "Forlad rum",
  },
  participant: {
    title: "Forlade rummet?",
    description: "Du vender tilbage til forsiden.",
    confirm: "Forlad rum",
  },
};

function LeaveQuizButton({ onLeave, role = "singleplayer", disabled = false, inRoom = false, variant }) {
  const leaveButton = useRef(null);
  const dialog = useRef(null);
  const stayButton = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const copy = inRoom ? roomDialogCopy[role] : dialogCopy[role];
  const game = variant === "game";

  function openDialog() {
    dialog.current.showModal();
    stayButton.current.focus({ preventScroll: true });
  }

  function closeDialog() {
    dialog.current.close();
  }

  return (
    <>
      <button ref={leaveButton} type="button" className={game ? styles.gameLeaveButton : styles.leaveButton} aria-haspopup="dialog"
        onClick={openDialog} disabled={disabled}>
        {game ? <Icon name="logout" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4h7a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-7" />
          <path d="M3 12h11m-4-4 4 4-4 4" />
        </svg>}
        {inRoom ? "Forlad rum" : "Forlad quiz"}
      </button>
      <dialog
        ref={dialog}
        className={game ? `${styles.gameDialog} ${theme.dialog}`
          : `${styles.dialog}${inRoom ? ` ${styles.roomDialog}` : ""}`}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => leaveButton.current?.focus({ preventScroll: true })}
      >
        <button type="button" className={game ? styles.gameCloseButton : styles.closeButton} aria-label="Luk dialog" onClick={closeDialog}>
          {game ? <Icon name="close" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>}
        </button>
        <h2 id={titleId}>{copy.title}</h2>
        <p id={descriptionId}>{copy.description}</p>
        {game ? (
          <div className={styles.gameActions}>
            <Button ref={stayButton} onClick={closeDialog}>Bliv</Button>
            <Button variant="secondary" onClick={onLeave}>{copy.confirm}</Button>
          </div>
        ) : (
          <div className={styles.actions}>
            <button ref={stayButton} type="button" className={screen.secondary} onClick={closeDialog}>Bliv</button>
            <button type="button" onClick={onLeave}>{copy.confirm}</button>
          </div>
        )}
      </dialog>
    </>
  );
}

export default LeaveQuizButton;
