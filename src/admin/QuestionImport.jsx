
import { useState } from "react";
import { difficulties } from "../components/quizSettings";
import QuestionTable, { DifficultyButtons, QuestionEditor } from "./QuestionTable";
import styles from "./AdminPage.module.css";
import FileDrop from "./FileDrop";

const statusNames = { valid: "Gyldige", duplicate: "Dubletter", invalid: "Ugyldige" };

export default function QuestionImport({ categories, request, addCategory }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");

  async function preview(body, previous = []) {
    const result = await request("questions/import/preview", "POST", body);
    setRows(result.map(row => {
      const excluded = previous[row.index]?.excluded ?? false;
      return { ...row, excluded, selected: row.status === "valid" && !excluded };
    }));
  }

  async function upload(file) {
    setMessage("");
    if (file.size > 8 * 1024 * 1024) {
      setMessage("JSON-filen må højst fylde 8 MiB.");
      return;
    }
    setBusy(true);
    try {
      await preview(await file.text());
      setStatus("");
      setEditing(null);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function revalidate(index, draft) {
    setBusy(true);
    setMessage("");
    try {
      await preview(rows.map(row => row.index === index ? draft : row.draft), rows);
      setEditing(null);
    } finally {
      setBusy(false);
    }
  }

  function step(row, direction) {
    const current = difficulties.findIndex(level => level.value === row.difficulty);
    const next = difficulties[current + (direction === "up" ? 1 : -1)];
    if (next) revalidate(row.index, { ...row.draft, difficulty: next.value }).catch(error => setMessage(error.message));
  }

  async function importSelected() {
    setBusy(true);
    setMessage("");
    try {
      const result = await request("questions/import", "POST", rows.filter(row => row.selected).map(row => row.draft));
      setRows(rows.filter(row => !row.selected).map((row, index) => ({ ...row, index })));
      setMessage(result.imported + " spørgsmål er importeret.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function createMissingCategory(name) {
    setBusy(true);
    setMessage("");
    try {
      await addCategory(name);
      setMessage("Kategorien er oprettet.");
      await preview(rows.map(row => row.draft), rows);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const missing = new Map(rows.filter(row => row.unknownCategory)
    .map(row => [row.unknownCategory.toLowerCase(), row.unknownCategory]));
  const selected = rows.filter(row => row.selected).length;
  const visible = rows.filter(row => !status || row.status === status).map(row => ({
    ...row.draft,
    ...row,
    category: categories.find(category => category.id === row.categoryId)?.name ?? row.draft?.category,
    questionId: row.index + 1,
  }));

  return (
    <section className={styles.editor} aria-label="Importér spørgsmål">
      <FileDrop accept=".json,application/json" disabled={busy} onFile={upload}>
        Træk og slip en JSON-fil her, eller klik for at vælge en fil (højst 8 MiB).
      </FileDrop>
      {message && <p role="status">{message}</p>}
      {rows.length > 0 && (
        <>
          <p>Samlet {rows.length} · {Object.entries(statusNames).map(([key, name]) =>
            name + " " + rows.filter(row => row.status === key).length).join(" · ")} · Valgte {selected}</p>
          {missing.size > 0 && <div className={styles.bar}>
            {[...missing.values()].map(name => (
              <button type="button" key={name} disabled={busy || editing !== null}
                onClick={() => createMissingCategory(name)}>Opret kategorien »{name}«</button>
            ))}
          </div>}
          <div className={styles.bar}>
            <label>Valideringsstatus
              <select value={status} onChange={event => { setStatus(event.target.value); setEditing(null); }}>
                <option value="">Alle</option>
                {Object.entries(statusNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </label>
            <button type="button" disabled={busy} onClick={() => setRows(rows.map(row => ({
              ...row, selected: row.status === "valid", excluded: row.status === "valid" ? false : row.excluded,
            })))}>Vælg alle gyldige</button>
            <button type="button" disabled={busy} onClick={() => setRows(rows.map(row => ({
              ...row, selected: false, excluded: row.status === "valid" || row.excluded,
            })))}>Fravælg alle</button>
            <button type="button" disabled={busy} onClick={() => revalidate().catch(error => setMessage(error.message))}>Kontrollér igen</button>
            <button type="button" disabled={busy || selected === 0 || editing !== null} onClick={importSelected}>Importér valgte</button>
          </div>
          <QuestionTable rows={visible} showStatus editing={editing}
            selection={row => <input type="checkbox" aria-label={"Vælg række " + row.questionId} checked={row.selected}
              disabled={busy || row.status !== "valid"} onChange={event => setRows(rows.map(item => item.index === row.index
                ? { ...item, selected: event.target.checked, excluded: !event.target.checked } : item))} />}
            difficulty={row => <DifficultyButtons difficulty={row.difficulty} disabled={busy || editing !== null}
              onStep={direction => step(row, direction)} />}
            actions={row => <button type="button" disabled={busy} onClick={() => setEditing(row.questionId)}>Redigér</button>}
            renderEditor={row => <QuestionEditor key={row.questionId} question={row} categories={categories}
              local optimizeImage={file => request("images/optimize", "POST", file)}
              onCancel={() => setEditing(null)} onSave={draft => revalidate(row.index, draft)} />}
          />
        </>
      )}
    </section>
  );
}
