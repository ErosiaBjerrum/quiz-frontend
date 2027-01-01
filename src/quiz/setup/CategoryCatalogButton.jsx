import { useEffect, useId, useRef, useState } from "react";
import Button from "../../components/Button";
import Icon from "../../components/Icon";
import { requestCategories } from "../quizData";
import { theme } from "../../theme";
import dialogStyles from "../../styles/Dialog.module.css";
import cards from "./QuizConfiguration.module.css";
import styles from "./CategoryCatalogButton.module.css";

function CategoryDialog({ onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [categories, setCategories] = useState(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (categories !== null) return;
    const controller = new AbortController();
    requestCategories(controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setCategories(result ? result.sort((a, b) => a.name.localeCompare(b.name, "da")) : "error");
    });
    return () => controller.abort();
  }, [categories]);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby={titleId}
      className={`${theme.dialog} ${dialogStyles.gameDialog} ${styles.dialog}`}>
      <header className={styles.header}>
        <h2 id={titleId}>Tilgængelige kategorier</h2>
        <Button variant="secondary" icon="close" aria-label="Luk" autoFocus onClick={() => dialog.current.close()} />
      </header>
      <div className={styles.body}>
        {categories === null ? <p role="status">Henter kategorier…</p> : categories === "error" ? (
          <>
            <p role="alert">Kategorierne kunne ikke hentes.</p>
            <Button variant="secondary" onClick={() => setCategories(null)}>Prøv igen</Button>
          </>
        ) : categories.length === 0 ? <p>Der er ingen tilgængelige kategorier.</p> : (
          <ul className={`${cards.options} ${cards.categoryOptions} ${styles.cards}`} role="list">
            {categories.map(({ id, name, iconKey }) => (
              <li key={id} className={`${theme.surface} ${theme.choice} ${cards.option}`}>
                <span className={cards.optionContent}>
                  <Icon category={name} categoryIconKey={iconKey} className={cards.categoryIcon} />
                  <span className={cards.optionLabel}>{name}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}

export default function CategoryCatalogButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button className={styles.trigger} variant="secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>Vis kategorier</Button>
      {open && <CategoryDialog onClose={() => setOpen(false)} />}
    </>
  );
}
