
import { Fragment, useState } from "react";
import { API_URL } from "../backendConfig";
import { difficulties } from "../components/quizSettings";
import styles from "./AdminPage.module.css";
import FileDrop from "./FileDrop";

const maxImageBytes = 15 * 1024 * 1024;
const asText = value => typeof value === "string" ? value : "";

function editorDraft(question) {
  const incorrect = Array.isArray(question?.incorrectAnswers) ? question.incorrectAnswers : [];
  return {
    categoryId: question?.categoryId ?? "",
    difficulty: asText(question?.difficulty),
    question: asText(question?.question),
    correctAnswer: asText(question?.correctAnswer),
    incorrectAnswers: Array.from({ length: 3 }, (_, index) => asText(incorrect[index])),
    image: question?.image,
  };
}

export function Categories({ categories }) {
  return categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>);
}

export function Difficulties() {
  return difficulties.map(level => <option key={level.value} value={level.value}>{level.label}</option>);
}

export function DifficultyButtons({ difficulty, onStep, disabled }) {
  const index = difficulties.findIndex(level => level.value === difficulty);
  return (
    <span className={styles.difficulty}>
      <span>{difficulties[index]?.label || "Ukendt"}</span>
      <button type="button" title="Sænk sværhedsgrad" aria-label="Sænk sværhedsgrad"
        disabled={disabled || index <= 0} onClick={() => onStep("down")}>↓</button>
      <button type="button" title="Hæv sværhedsgrad" aria-label="Hæv sværhedsgrad"
        disabled={disabled || index < 0 || index === difficulties.length - 1} onClick={() => onStep("up")}>↑</button>
    </span>
  );
}

export function QuestionEditor({ question, categories, onSave, onCancel, create, local, optimizeImage }) {
  const [draft, setDraft] = useState(() => editorDraft(question));
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [fileError, setFileError] = useState("");

  function change(field, value) {
    setMessage("");
    setDraft(current => ({ ...current, [field]: value }));
  }

  function markCorrect(index) {
    setMessage("");
    setDraft(current => ({
      ...current,
      correctAnswer: current.incorrectAnswers[index],
      incorrectAnswers: current.incorrectAnswers.map((answer, position) =>
        position === index ? current.correctAnswer : answer),
    }));
  }

  async function selectImage(file) {
    setMessage("");
    if (file.size > maxImageBytes || !["image/png", "image/jpeg"].includes(file.type)) {
      setFileError("Vælg et PNG- eller JPEG-billede på højst 15 MiB.");
      return;
    }
    setFileError("");
    setReading(true);
    try {
      const image = optimizeImage ? (await optimizeImage(file)).image : await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Billedfilen kunne ikke læses."));
        reader.readAsDataURL(file);
      });
      change("image", image);
    } catch (error) {
      setFileError(error.message);
    } finally {
      setReading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    const keepFilters = event.nativeEvent.submitter?.value === "next";
    setBusy(true);
    setMessage("");
    try {
      const { categoryId, ...fields } = draft;
      await onSave(categoryId
        ? { ...fields, categoryId: Number(categoryId) }
        : { ...fields, category: categoryName || undefined });
      if (create) {
        setDraft(keepFilters ? { ...editorDraft(), categoryId: draft.categoryId, difficulty: draft.difficulty } : editorDraft());
        setMessage("Spørgsmålet er gemt.");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const safeDataImage = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(asText(draft.image));
  const categoryName = asText(question?.category);
  const image = safeDataImage ? draft.image : draft.image === undefined && question?.imagePath
    ? API_URL + question.imagePath : "";
  return (
    <form className={styles.editor} onSubmit={save} noValidate={local}>
      <div className={styles.fields}>
        <label>Kategori
          <select required value={draft.categoryId} onChange={event => change("categoryId", event.target.value)}>
            <option value="">{categoryName ? "Vælg kategori (" + categoryName + ")" : "Vælg kategori"}</option>
            <Categories categories={categories} />
          </select>
        </label>
        <label>Sværhedsgrad
          <select required value={draft.difficulty} onChange={event => change("difficulty", event.target.value)}>
            <option value="">Vælg sværhedsgrad</option><Difficulties />
          </select>
        </label>
        <label className={styles.wide}>Spørgsmål
          <textarea maxLength={255} required value={draft.question} onChange={event => change("question", event.target.value)} />
        </label>
        <label>Korrekt svar
          <input required maxLength={255} value={draft.correctAnswer} onChange={event => change("correctAnswer", event.target.value)} />
        </label>
        {draft.incorrectAnswers.map((answer, index) => (
          <div className={styles.answerField} key={index}>
            <label>Forkert svar {index + 1}
              <input required maxLength={255} value={answer} onChange={event => change("incorrectAnswers",
                draft.incorrectAnswers.map((value, position) => position === index ? event.target.value : value))} />
            </label>
            {!create && <button type="button" disabled={!answer.trim() || busy}
              aria-label={`Markér svar ${index + 1} som korrekt`} onClick={() => markCorrect(index)}>Gør korrekt</button>}
          </div>
        ))}
        <FileDrop accept="image/png,image/jpeg" onFile={selectImage} disabled={reading || busy}>
          Træk og slip et billede her, eller klik for at vælge en fil (PNG eller JPEG, højst 15 MiB).
        </FileDrop>
        {(image || draft.image) && (
          <div className={styles.bar}>
            {image && <img className={styles.preview} src={image} alt="Forhåndsvisning af spørgsmålsbillede" />}
            <button type="button" disabled={reading || busy}
              onClick={() => { change("image", null); setFileError(""); }}>Fjern billede</button>
          </div>
        )}
      </div>
      {fileError && <p role="alert">{fileError}</p>}
      {message && <p role="status">{message}</p>}
      <div className={styles.bar}>
        <button disabled={busy || reading}>{local ? "Anvend rettelse" : "Gem spørgsmål"}</button>
        {create && <button value="next" disabled={busy || reading}>Gem og opret næste</button>}
        {onCancel && <button type="button" onClick={onCancel} disabled={busy}>Annullér</button>}
      </div>
    </form>
  );
}

export default function QuestionTable({ rows, selection, difficulty, actions, editing, renderEditor, showStatus }) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead><tr>
          {selection && <th scope="col">Valg</th>}
          <th scope="col" className={styles.short}>Id</th><th scope="col" className={styles.category}>Kategori</th>
          <th scope="col" className={styles.questionText}>Spørgsmål</th>
          <th scope="col" className={styles.answer}>Korrekt svar</th><th scope="col" className={styles.short}>Sværhedsgrad</th><th scope="col" className={styles.short}>Billede</th>
          {showStatus && <th scope="col">Validering</th>}
          <th scope="col" className={styles.short}>Handlinger</th>
        </tr></thead>
        <tbody>
          {rows.map(row => (
            <Fragment key={row.questionId}>
              <tr>
                {selection && <td>{selection(row)}</td>}
                <td className={styles.short}>{row.questionId}</td><td className={styles.category}>{asText(row.category)}</td>
                <td>{asText(row.question)}</td><td className={styles.answer}>{asText(row.correctAnswer)}</td>
                <td>{difficulty(row)}</td><td>{row.imagePath || row.image ? "Ja" : "—"}</td>
                {showStatus && <td>{row.message || "Gyldig"}</td>}
                <td>{actions(row)}</td>
              </tr>
              {editing === row.questionId && (
                <tr><td colSpan={7 + Number(Boolean(selection)) + Number(Boolean(showStatus))}>{renderEditor(row)}</td></tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
