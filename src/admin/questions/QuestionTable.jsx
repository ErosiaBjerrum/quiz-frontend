
import { Fragment, useState } from "react";
import { API_URL } from "../../backendConfig";
import { difficulties } from "../../quiz/quizSettings";
import styles from "../AdminShared.module.css";
import FileDrop from "../FileDrop";
import CreateQuestionForm from "./CreateQuestionForm";
import { imageTooLarge, questionPayload } from "./questionDraft";

const imageTypes = ["image/png", "image/jpeg", "image/webp"];
const acceptedImages = imageTypes.join(",");
const asText = value => typeof value === "string" ? value : "";

function editorDraft(question) {
  const incorrect = Array.isArray(question?.incorrectAnswers) ? question.incorrectAnswers : [];
  return {
    categoryId: question?.categoryId ?? "",
    difficulty: asText(question?.difficulty),
    question: asText(question?.question),
    answers: [asText(question?.correctAnswer), ...Array.from({ length: 3 }, (_, index) => asText(incorrect[index]))],
    correctIndex: 0,
    image: question?.image,
  };
}

export function Categories({ categories }) {
  return categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>);
}

export function Difficulties() {
  return difficulties.map(level => <option key={level.value} value={level.value}>{level.label}</option>);
}

export function DifficultyButtons({ difficulty, onStep, disabled, bank = false }) {
  const index = difficulties.findIndex(level => level.value === difficulty);
  const down = <button type="button" title="Sænk sværhedsgrad" aria-label="Sænk sværhedsgrad"
    disabled={disabled || index <= 0} onClick={() => onStep("down")}>{bank ? "▼" : "↓"}</button>;
  const up = <button type="button" title="Hæv sværhedsgrad" aria-label="Hæv sværhedsgrad"
    disabled={disabled || index < 0 || index === difficulties.length - 1} onClick={() => onStep("up")}>{bank ? "▲" : "↑"}</button>;
  return (
    <span className={styles.difficulty} data-difficulty={bank ? difficulty : undefined}>
      <span>{difficulties[index]?.label || "Ukendt"}</span>
      {bank ? <>{up}{down}</> : <>{down}{up}</>}
    </span>
  );
}

export function QuestionEditor({ question, categories, onSave, onCancel, create, local, optimizeImage }) {
  const [draft, setDraft] = useState(() => editorDraft(question));
  const [versionId] = useState(question?.id);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [fileError, setFileError] = useState("");

  function change(field, value) {
    setMessage("");
    setDraft(current => ({ ...current, [field]: value }));
  }

  function changeAnswer(index, value) {
    change("answers", draft.answers.map((answer, position) => position === index ? value : answer));
  }

  function markCorrect(index) {
    const answers = [...draft.answers];
    [answers[0], answers[index]] = [answers[index], answers[0]];
    change("answers", answers);
  }

  function removeImage() {
    change("image", null);
    setFileError("");
  }

  async function selectImage(file) {
    setMessage("");
    if (imageTooLarge(file, local) || !imageTypes.includes(file.type)) {
      setFileError("Vælg PNG eller JPEG på højst 15 MiB eller WebP på højst 2 MiB.");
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
    if (busy || reading) return;
    if (!create && !local && question.id !== versionId) {
      setMessage("Spørgsmålet er ændret, siden du åbnede det. Kopiér din kladde, og åbn spørgsmålet igen.");
      return;
    }
    const keepFilters = event.nativeEvent.submitter?.value === "next";
    setBusy(true);
    setMessage("");
    try {
      await onSave(questionPayload(draft, categoryName));
      if (create) {
        setDraft(keepFilters ? { ...editorDraft(), categoryId: draft.categoryId, difficulty: draft.difficulty } : editorDraft());
        setFileError("");
        setMessage("Spørgsmålet er gemt.");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const safeDataImage = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(asText(draft.image));
  const categoryName = asText(question?.category);
  let image = "";
  if (safeDataImage) image = draft.image;
  else if (draft.image?.ref) image = question.thumbnail;
  else if (!local && draft.image === undefined && question?.imagePath) image = API_URL + question.imagePath;
  const categoryOptions = <>
    <option value="">{categoryName ? "Vælg kategori (" + categoryName + ")" : "Vælg kategori"}</option>
    <Categories categories={categories} />
  </>;

  if (create) {
    return <CreateQuestionForm draft={draft} categoryOptions={categoryOptions} image={image}
      imageTypes={acceptedImages} onChange={change} onChangeAnswer={changeAnswer} onSelectImage={selectImage} onRemoveImage={removeImage}
      onSubmit={save} onCancel={onCancel} busy={busy} reading={reading} message={message} fileError={fileError} />;
  }

  return (
    <form className={styles.editor} onSubmit={save} noValidate={local}>
      <div className={styles.fields}>
        <label>Kategori
          <select required value={draft.categoryId} onChange={event => change("categoryId", event.target.value)}>
            {categoryOptions}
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
          <input required maxLength={255} value={draft.answers[0]} onChange={event => changeAnswer(0, event.target.value)} />
        </label>
        {draft.answers.slice(1).map((answer, index) => (
          <div className={styles.answerField} key={index}>
            <label>Forkert svar {index + 1}
              <input required maxLength={255} value={answer} onChange={event => changeAnswer(index + 1, event.target.value)} />
            </label>
            <button type="button" disabled={!answer.trim() || busy}
              aria-label={`Markér svar ${index + 1} som korrekt`} onClick={() => markCorrect(index + 1)}>Gør korrekt</button>
          </div>
        ))}
        <FileDrop accept={acceptedImages} onFile={selectImage} disabled={reading || busy}>
          Træk og slip et billede her, eller klik for at vælge en fil (PNG og JPEG op til 15 MiB, WebP op til 2 MiB).
        </FileDrop>
        {(image || draft.image) && (
          <div className={styles.bar}>
            {image && <img className={styles.preview} src={image} alt="Forhåndsvisning af spørgsmålsbillede" />}
            <button type="button" disabled={reading || busy} onClick={removeImage}>Fjern billede</button>
          </div>
        )}
      </div>
      {fileError && <p role="alert">{fileError}</p>}
      {message && <p role="status">{message}</p>}
      <div className={styles.bar}>
        <button disabled={busy || reading}>{local ? "Anvend rettelse" : "Gem spørgsmål"}</button>
        {onCancel && <button type="button" onClick={onCancel} disabled={busy}>Annullér</button>}
      </div>
    </form>
  );
}

export default function QuestionTable({ rows, selection, selectionHeader, difficulty, actions, editing, renderEditor, showStatus }) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead><tr>
          {selection && <th scope="col">{selectionHeader ?? "Valg"}</th>}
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
