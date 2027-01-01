import { useId, useRef, useState } from "react";
import { AvatarImage } from "./Avatar";
import { avatarIds } from "./avatarCatalog";
import dialogStyles from "../styles/Dialog.module.css";
import styles from "./Avatar.module.css";
import Icon from "../components/Icon";
import { theme } from "../theme";

export default function AvatarPicker({ avatarId, onChange, disabled, prominent, themed = false,
  fieldClassName = "", changeIcon = "edit", anonymousPlaceholder = false, describedBy }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [choices, setChoices] = useState([]);
  const selected = avatarIds.includes(avatarId);

  function openPicker() {
    setChoices(avatarIds);
    dialog.current.showModal();
  }

  function choose(id) {
    onChange(id);
    dialog.current.close();
  }

  return (
    <>
      <button type="button" className={`${styles.picker} ${prominent ? styles.prominent : ""}${themed ? ` ${styles.themedPicker}` : ""}`}
        onClick={openPicker} disabled={disabled} aria-haspopup="dialog" aria-label={selected ? "Skift avatar" : "Vælg avatar"}
        aria-describedby={describedBy}>
        <span className={`${styles.avatarField} ${fieldClassName}`}>
          {selected ? <AvatarImage avatarId={avatarId} /> : themed && !anonymousPlaceholder ? (
            <Icon name="profile" className={styles.silhouette} />
          ) : (prominent || anonymousPlaceholder) && (
            <svg className={styles.silhouette} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
              <circle cx="32" cy="21" r="11" />
              <path d="M10 55v-4a22 22 0 0 1 44 0v4z" />
            </svg>
          )}
          <span className={styles.editIcon} aria-hidden="true">{themed ? <Icon name={selected ? changeIcon : "plus"} /> : selected ? "✎" : "+"}</span>
        </span>
        {prominent && !selected && <span className={styles.pickerLabel}>Vælg avatar</span>}
      </button>
      <dialog ref={dialog} className={`${dialogStyles.dialog} ${styles.dialog}${themed ? ` ${theme.dialog} ${styles.themedDialog}` : ""}`} aria-labelledby={titleId}>
        <header className={styles.dialogHeader}>
          <h2 id={titleId}>Vælg avatar</h2>
          <button type="button" className={`${dialogStyles.closeButton} ${styles.close}`} onClick={() => dialog.current.close()} aria-label="Luk">{themed ? <Icon name="close" /> : "×"}</button>
        </header>
        <div className={styles.dialogBody}>
          <div className={styles.grid}>
            {choices.map((id, index) => (
              <button type="button" key={id} className={styles.choice} aria-label={`Avatar ${index + 1}`}
                aria-pressed={id === avatarId} onClick={() => choose(id)}>
                <AvatarImage avatarId={id} />
                {id === avatarId && <span className={styles.check} aria-hidden="true">{themed ? <Icon name="correct" /> : "✓"}</span>}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
