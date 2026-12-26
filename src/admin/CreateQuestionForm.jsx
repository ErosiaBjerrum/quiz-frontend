import { useId, useRef } from "react";
import { difficulties } from "../components/quizSettings";
import FileDrop from "./FileDrop";
import styles from "./CreateQuestionForm.module.css";

const icons = {
  category: <><path d="M3 3h7l11 11-7 7L3 10V3z" /><circle cx="7.5" cy="7.5" r="1" /></>,
  difficulty: <><rect x="3" y="14" width="4" height="7" rx="1" /><rect x="10" y="9" width="4" height="12" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></>,
  question: <><circle cx="12" cy="12" r="10" /><path d="M9 8a3.1 3.1 0 0 1 6 1c0 2-3 2.5-3 4.5M12 17h.01" /></>,
  answers: <><path d="m2 5 2 2 4-4M2 12l2 2 4-4M2 19l2 2 4-4M11 5h11M11 12h11M11 19h11" /></>,
  image: <><rect x="2" y="3" width="20" height="18" rx="2" /><circle cx="8" cy="8" r="1.5" /><path d="m2 17 6-5 5 4 4-5 5 6" /></>,
  replace: <><path d="M3 10V8a3 3 0 0 1 3-3h15m-4-4 4 4-4 4M21 14v2a3 3 0 0 1-3 3H3m4-4-4 4 4 4" /></>,
  remove: <><path d="M3 6h18M9 6V3h6v3m4 0-1 14H6L5 6m5 4v6m4-6v6" /></>,
  save: <><path d="M3 3h15l3 3v15H3V3zM7 3v7h10V3M7 21v-7h10v7" /></>,
  plus: <path d="M12 3v18M3 12h18" />,
  down: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12 4 4 10-10" />,
};

function FormIcon({ name }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icons[name]}</svg>
  );
}

export default function CreateQuestionForm({ draft, categoryOptions, image, imageTypes, onChange, onChangeAnswer,
  onSelectImage, onRemoveImage, onSubmit, onCancel, busy, reading, message, fileError }) {
  const imageInput = useRef(null);
  const answerHelpId = useId();
  const imageDisabled = reading || busy;

  return (
    <form className={styles.form} aria-label="Opret spørgsmål" onSubmit={onSubmit}>
      <div className={styles.settings}>
        <label className={styles.field}>
          <span className={styles.heading}><FormIcon name="category" />Kategori</span>
          <span className={styles.categorySelect}>
            <select required disabled={busy} value={draft.categoryId} onChange={event => onChange("categoryId", event.target.value)}>
              {categoryOptions}
            </select>
            <FormIcon name="down" />
          </span>
        </label>
        <fieldset className={styles.fieldset} disabled={busy}>
          <legend className={styles.heading}><FormIcon name="difficulty" />Sværhedsgrad</legend>
          <div className={styles.difficultyOptions}>
            {difficulties.map(level => (
              <label key={level.value} data-level={level.value}>
                <input type="radio" name="difficulty" value={level.value} required
                  checked={draft.difficulty === level.value} onChange={() => onChange("difficulty", level.value)} />
                <span className={styles.difficultyDot} aria-hidden="true" />
                <span>{level.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={styles.content}>
        <div className={styles.textColumn}>
          <label className={styles.field}>
            <span className={styles.heading}><FormIcon name="question" />Spørgsmål</span>
            <textarea required maxLength={255} placeholder="Skriv spørgsmålet her" disabled={busy}
              value={draft.question} onChange={event => onChange("question", event.target.value)} />
          </label>
          <fieldset className={styles.fieldset} aria-describedby={answerHelpId} disabled={busy}>
            <legend className={styles.heading}><FormIcon name="answers" />Svarmuligheder</legend>
            <p id={answerHelpId} className={styles.help}>Skriv svarene, og markér det korrekte med cirklen.</p>
            <div className={styles.answerGrid}>
              {draft.answers.map((answer, index) => (
                <div key={index} className={styles.answer} data-correct={draft.correctIndex === index}>
                  <label className={styles.answerChoice}>
                    <input type="radio" name="correctAnswer" value={index} required
                      aria-label={`Markér svar ${index + 1} som korrekt`} checked={draft.correctIndex === index}
                      onChange={() => onChange("correctIndex", index)} />
                    <span className={styles.answerIndicator} aria-hidden="true"><FormIcon name="check" /></span>
                  </label>
                  <input type="text" required maxLength={255} aria-label={`Svarmulighed ${index + 1}`}
                    placeholder={`Skriv svar ${index + 1}`} value={answer} onChange={event => onChangeAnswer(index, event.target.value)} />
                </div>
              ))}
            </div>
          </fieldset>
        </div>

        <section className={styles.imageColumn} aria-label="Billede">
          <h2 className={styles.heading}><FormIcon name="image" />Billede <span className={styles.optional}>(valgfrit)</span></h2>
          <FileDrop accept={imageTypes} disabled={imageDisabled} onFile={onSelectImage}
            className={`${styles.imageDrop}${image ? " " + styles.hasImage : ""}`} inputRef={imageInput} inputLabel="Vælg billedfil">
            {image ? <img src={image} alt="Forhåndsvisning af spørgsmålsbillede" /> : (
              <span className={styles.imagePlaceholder}>
                <FormIcon name="image" />
                <strong>Tilføj billede</strong>
                <span>Træk og slip, eller klik for at vælge</span>
                <span>PNG og JPEG op til 15 MiB, WebP op til 2 MiB</span>
              </span>
            )}
          </FileDrop>
          {(image || draft.image) && (
            <div className={styles.imageActions}>
              <button type="button" disabled={imageDisabled} onClick={() => imageInput.current.click()}>
                <FormIcon name="replace" />Skift billede
              </button>
              <button type="button" className={styles.removeButton} disabled={imageDisabled} onClick={onRemoveImage}>
                <FormIcon name="remove" />Fjern
              </button>
            </div>
          )}
          {reading && <p className={styles.help} role="status">Indlæser billede …</p>}
          {fileError && <p className={styles.fileError} role="alert">{fileError}</p>}
        </section>
      </div>

      <div className={styles.footer}>
        {message && <p className={styles.message} role="status">{message}</p>}
        {onCancel && <button type="button" className={styles.secondary} disabled={busy} onClick={onCancel}>Annullér</button>}
        <button type="submit" className={styles.secondary} disabled={busy || reading}><FormIcon name="save" />Gem spørgsmål</button>
        <button type="submit" value="next" className={styles.primary} disabled={busy || reading}><FormIcon name="plus" />Gem og opret næste</button>
      </div>
    </form>
  );
}
