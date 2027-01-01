import { useId, useRef } from "react";
import styles from "../styles/Dialog.module.css";
import Icon from "../components/Icon";
import Button from "../components/Button";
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
      <button ref={leaveButton} type="button" className={`${styles.gameLeaveButton}${game ? "" : ` ${styles.flowLeaveButton}`}`} aria-haspopup="dialog"
        onClick={openDialog} disabled={disabled}>
        <Icon name="logout" />
        {inRoom ? "Forlad rum" : "Forlad quiz"}
      </button>
      <dialog ref={dialog} className={`${styles.gameDialog} ${theme.dialog}`}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => leaveButton.current?.focus({ preventScroll: true })}>
        <button type="button" className={styles.gameCloseButton} aria-label="Luk dialog" onClick={closeDialog}>
          <Icon name="close" />
        </button>
        <h2 id={titleId}>{copy.title}</h2>
        <p id={descriptionId}>{copy.description}</p>
        <div className={styles.gameActions}>
          <Button ref={stayButton} onClick={closeDialog}>Bliv</Button>
          <Button variant="secondary" onClick={onLeave}>{copy.confirm}</Button>
        </div>
      </dialog>
    </>
  );
}

export default LeaveQuizButton;