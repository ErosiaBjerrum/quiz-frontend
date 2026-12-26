import { useRef } from "react";
import { Link } from "react-router";
import { BankIcon } from "../QuestionBankTable";
import ImportIcon from "../question-import/ImportIcon";
import IconLibrary from "./IconLibrary";
import { categoryBankLink } from "./categoryData";
import styles from "./CategoryManagement.module.css";
import dialogStyles from "../../components/LeaveQuizButton.module.css";

export default function CategoryEditor({ draft, selected, icons, request, busy, saving, onChange, onSaveName,
  onCreate, onDelete, onClose, onIconUploaded, message, error, nameError }) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  const editing = draft.id !== null;

  function submit(event) {
    event.preventDefault();
    if (!editing) onCreate();
  }

  function confirmDelete() {
    dialog.current.showModal();
    cancel.current.focus({ preventScroll: true });
  }

  return (
    <section className={styles.editorPanel} aria-label={editing ? "Redigér kategori" : "Opret kategori"}>
      <div className={styles.panelHeading}>
        <h2><BankIcon name={editing ? "edit" : "category"} />{editing ? "Redigér kategori" : "Opret kategori"}</h2>
        {editing && <button type="button" className={styles.closeEditor} aria-label="Luk redigering" disabled={busy} onClick={onClose}><BankIcon name="close" /></button>}
      </div>
      <form className={styles.editorForm} onSubmit={submit} noValidate>
        <label className={styles.nameField}>Kategorinavn
          <input type="text" placeholder="Indtast kategorinavn" value={draft.name} maxLength={100} required disabled={busy}
            aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "category-name-error" : undefined}
            onChange={event => onChange("name", event.target.value)}
            onBlur={editing ? event => onSaveName(event.target.value) : undefined}
            onKeyDown={editing ? event => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.blur();
              }
            } : undefined} />
          {nameError && <span id="category-name-error" className={styles.error}>{nameError}</span>}
        </label>
        <IconLibrary icons={icons} selected={draft.iconKey} onSelect={value => onChange("iconKey", value)} disabled={busy}
          request={request} onUploaded={onIconUploaded} />
        <div className={styles.categoryInfo}>
          <div className={styles.activeField}>
            <span><strong>Aktiv kategori</strong><small>{draft.active ? "Kan vælges, når et spil oprettes." : "Skjult, når et spil oprettes."}</small></span>
            <button type="button" className={styles.activeToggle} role="switch" aria-label="Aktiv kategori" aria-checked={draft.active} disabled={busy}
              onClick={() => onChange("active", !draft.active)}><span aria-hidden="true" /></button>
          </div>
          {editing && <Link className={styles.bankLink} to={categoryBankLink(draft.id)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3" />
            </svg>
            <strong>Vis {selected?.questionCount?.toLocaleString("da-DK") ?? "–"} spørgsmål</strong><BankIcon name="right" />
          </Link>}
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {editing && saving ? <p role="status">Gemmer …</p>
          : message && <p className={styles.success} role="status"><BankIcon name="check" />{message}</p>}
        {!editing && <button type="submit" className={`${styles.primary} ${styles.createButton}`} disabled={busy || saving}>
          <ImportIcon name="plus" />{busy ? "Gemmer …" : "Opret kategori"}
        </button>}
        {editing && <div className={styles.deleteArea}>
          <button type="button" className={styles.deleteButton} disabled={busy || !selected?.canDelete} onClick={confirmDelete}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" /></svg>Slet kategori</button>
          <p className={styles.deleteHint}>{selected && !selected.canDelete && selected.questionCount === 0
            ? "Kategorien har historiske referencer og kan derfor ikke slettes." : "Kun tomme kategorier kan slettes."}</p>
        </div>}
      </form>
      <dialog ref={dialog} className={`${dialogStyles.dialog} ${styles.deleteDialog}`} aria-labelledby="delete-category-title" aria-describedby="delete-category-text">
        <h2 id="delete-category-title">Slet kategori</h2>
        <p id="delete-category-text">Vil du slette kategorien »{draft.name}« permanent?</p>
        <div className={dialogStyles.actions}>
          <button type="button" ref={cancel} className={styles.secondary} onClick={() => dialog.current.close()}>Annullér</button>
          <button type="button" className={styles.danger} disabled={busy || saving} onClick={() => { dialog.current.close(); onDelete(); }}>Bekræft</button>
        </div>
      </dialog>
    </section>
  );
}
