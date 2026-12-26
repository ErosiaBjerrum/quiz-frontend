import { useEffect, useRef, useState } from "react";
import CategoryList from "./CategoryList";
import CategoryEditor from "./CategoryEditor";
import { categoryNameError, emptyCategory, loadCategoryManagement } from "./categoryData";
import ImportIcon from "../question-import/ImportIcon";
import layoutStyles from "../AdminLayout.module.css";
import styles from "./CategoryManagement.module.css";

export default function CategoryManagement({ request, onSaved, onDeleted }) {
  const [rows, setRows] = useState([]);
  const [icons, setIcons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [draft, setDraft] = useState(emptyCategory);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [statusFeedback, setStatusFeedback] = useState(null);
  const [fieldFeedback, setFieldFeedback] = useState(null);
  const [saving, setSaving] = useState(0);
  const savedRows = useRef([]);
  const saveQueue = useRef(Promise.resolve());

  function replaceRows(categories) {
    savedRows.current = categories;
    setRows(categories);
  }

  useEffect(() => {
    let current = true;
    loadCategoryManagement(request).then(([categories, library]) => {
      if (current) {
        replaceRows(categories);
        setIcons(previous => [...library, ...previous.filter(icon => !library.some(item => item.iconKey === icon.iconKey))]);
        setLoading(false);
        setLoadError("");
      }
    }, reason => {
      if (current) {
        setLoadError(reason.message);
        setLoading(false);
      }
    });
    return () => { current = false; };
  }, [request, revision]);

  function edit(category = emptyCategory) {
    setDraft({ id: category.id, name: category.name, iconKey: category.iconKey ?? "default", active: category.active });
    setMessage("");
    setError("");
    setNameError("");
  }

  function change(field, value) {
    if (draft.id !== null && field !== "name") {
      saveField(draft.id, field, value);
      return;
    }
    setDraft(current => ({ ...current, [field]: value }));
    setMessage("");
    setError("");
    if (field === "name") setNameError("");
    setFieldFeedback(null);
  }

  const selected = rows.find(category => category.id === draft.id);

  async function saveCategory({ id, name, iconKey, active }) {
    const category = await request(id === null ? "categories" : `categories/${id}`, id === null ? "POST" : "PUT",
      { name: name.trim(), iconKey: iconKey ?? "default", active });
    onSaved(category);
    return category;
  }

  function saveField(id, field, value, fromTable = false) {
    if (!saving && savedRows.current.find(category => category.id === id)?.[field] === value) return;
    const feedback = fromTable ? setStatusFeedback : setFieldFeedback;
    feedback(null);
    setSaving(count => count + 1);
    saveQueue.current = saveQueue.current.then(async () => {
      const row = savedRows.current.find(category => category.id === id);
      try {
        if (!row || row[field] === value) return;
        const category = await saveCategory({ ...row, [field]: value });
        replaceRows(savedRows.current.map(item => item.id === id ? { ...item, ...category } : item));
        setDraft(current => current.id === id && (field !== "name" || current.name === value)
          ? { ...current, [field]: category[field] } : current);
        feedback({ id, message: fromTable ? `»${category.name}« er nu ${category.active ? "aktiv" : "inaktiv"}.` : "Gemt" });
      } catch (reason) {
        if (field === "name") {
          setDraft(current => current.id === id && current.name === value ? { ...current, name: row.name } : current);
        }
        feedback({ id, error: `Ændringen for »${row.name}« kunne ikke gemmes. ${reason.message}` });
      } finally {
        setSaving(count => count - 1);
      }
    });
  }

  function saveName(value) {
    if (draft.id === null) return;
    const name = value.trim();
    const validation = categoryNameError(name, savedRows.current, draft.id);
    setNameError(validation);
    if (validation) return;
    setDraft(current => ({ ...current, name }));
    saveField(draft.id, "name", name);
  }

  async function createCategory() {
    const validation = categoryNameError(draft.name, rows, draft.id);
    setNameError(validation);
    if (validation || draft.id !== null || saving) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const category = await saveCategory(draft);
      setDraft(category);
      replaceRows([...savedRows.current, { ...category, questionCount: 0, canDelete: true }]);
      setMessage("Kategorien er oprettet.");
      setRevision(value => value + 1);
    } catch (reason) {
      setError(reason.message);
    } finally { setBusy(false); }
  }

  async function deleteCategory() {
    if (!selected?.canDelete || saving) return;
    setBusy(true);
    setError("");
    try {
      await request(`categories/${selected.id}`, "DELETE");
      onDeleted(selected.id);
      replaceRows(savedRows.current.filter(row => row.id !== selected.id));
      edit();
      setMessage("Kategorien er slettet.");
      setRevision(value => value + 1);
    } catch (reason) {
      setError(reason.message);
      setRevision(value => value + 1);
    } finally { setBusy(false); }
  }

  function iconUploaded(icon) {
    setIcons(current => [...current.filter(item => item.iconKey !== icon.iconKey), icon]);
  }

  const editorFeedback = fieldFeedback?.id === draft.id ? fieldFeedback : null;

  return (
    <section className={styles.management} data-admin-page="categories" aria-label="Kategoriadministration">
      <header className={`${layoutStyles.header} ${styles.pageHeader}`}>
        <div className={styles.pageTitle}><h1>Kategorier</h1><span className={styles.total} aria-label={loading || loadError ? "Antal kategorier ukendt" : `${rows.length} kategorier`}>{loading ? "…" : loadError ? "–" : rows.length.toLocaleString("da-DK")}</span></div>
        <button type="button" className={styles.primary} onClick={() => edit()} disabled={busy || loading || Boolean(loadError)}><ImportIcon name="plus" />Opret kategori</button>
      </header>
      {loadError ? <div className={styles.loadError} role="alert">{loadError}<button type="button" className={styles.secondary} onClick={() => { setLoading(true); setLoadError(""); setRevision(value => value + 1); }}>Prøv igen</button></div> : <>
        <CategoryList categories={rows} loading={loading} busy={busy || loading} selectedId={draft.id} onEdit={edit}
          onToggleActive={row => saveField(row.id, "active", !row.active, true)}
          statusFeedback={fieldFeedback?.error && !editorFeedback ? fieldFeedback : statusFeedback} />
        <CategoryEditor draft={draft} selected={selected} icons={icons} request={request} busy={busy || loading}
          saving={saving > 0} onChange={change} onSaveName={saveName} onCreate={createCategory}
          onDelete={deleteCategory} onClose={() => edit()} onIconUploaded={iconUploaded}
          message={editorFeedback?.message || message} error={editorFeedback?.error || error} nameError={nameError} />
      </>}
    </section>
  );
}
