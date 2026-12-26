import { useEffect, useState } from "react";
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

  useEffect(() => {
    let current = true;
    loadCategoryManagement(request).then(([categories, library]) => {
      if (current) {
        setRows(categories);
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
    setDraft(current => ({ ...current, [field]: value }));
    setMessage("");
    setError("");
    if (field === "name") setNameError("");
  }

  const selected = rows.find(category => category.id === draft.id);

  async function saveCategory({ id, name, iconKey, active }) {
    const category = await request(id === null ? "categories" : `categories/${id}`, id === null ? "POST" : "PUT",
      { name: name.trim(), iconKey: iconKey ?? "default", active });
    onSaved(category);
    return category;
  }

  async function toggleActive(row) {
    setBusy(true);
    setStatusFeedback(null);
    try {
      const category = await saveCategory({ ...row, active: !row.active });
      setRows(current => current.map(item => item.id === category.id ? { ...item, ...category } : item));
      setDraft(current => current.id === category.id ? { ...current, active: category.active } : current);
      setStatusFeedback({ message: `»${category.name}« er nu ${category.active ? "aktiv" : "inaktiv"}.` });
    } catch (reason) {
      setStatusFeedback({ error: `Status for »${row.name}« kunne ikke gemmes. ${reason.message}` });
    } finally {
      setRevision(value => value + 1);
      setBusy(false);
    }
  }

  async function save() {
    const validation = categoryNameError(draft.name, rows, draft.id);
    setNameError(validation);
    if (validation) return;
    setBusy(true);
    setMessage("");
    setError("");
    const editing = draft.id !== null;
    try {
      const category = await saveCategory(draft);
      setDraft(category);
      setRows(current => [...current.filter(row => row.id !== category.id), {
        ...category, questionCount: selected?.questionCount ?? 0, canDelete: selected?.canDelete ?? true,
      }]);
      setMessage(editing ? "Ændringerne er gemt." : "Kategorien er oprettet.");
      setRevision(value => value + 1);
    } catch (reason) {
      setError(reason.message);
    } finally { setBusy(false); }
  }

  async function deleteCategory() {
    if (!selected?.canDelete) return;
    setBusy(true);
    setError("");
    try {
      await request(`categories/${selected.id}`, "DELETE");
      onDeleted(selected.id);
      setRows(current => current.filter(row => row.id !== selected.id));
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

  return (
    <section className={styles.management} data-admin-page="categories" aria-label="Kategoriadministration">
      <header className={`${layoutStyles.header} ${styles.pageHeader}`}>
        <div className={styles.pageTitle}><h1>Kategorier</h1><span className={styles.total} aria-label={loading || loadError ? "Antal kategorier ukendt" : `${rows.length} kategorier`}>{loading ? "…" : loadError ? "–" : rows.length.toLocaleString("da-DK")}</span></div>
        <button type="button" className={styles.primary} onClick={() => edit()} disabled={busy || loading || Boolean(loadError)}><ImportIcon name="plus" />Opret kategori</button>
      </header>
      {loadError ? <div className={styles.loadError} role="alert">{loadError}<button type="button" className={styles.secondary} onClick={() => { setLoading(true); setLoadError(""); setRevision(value => value + 1); }}>Prøv igen</button></div> : <>
        <CategoryList categories={rows} loading={loading} busy={busy || loading} selectedId={draft.id} onEdit={edit}
          onToggleActive={toggleActive} statusFeedback={statusFeedback} />
        <CategoryEditor draft={draft} selected={selected} icons={icons} request={request} busy={busy || loading}
          onChange={change} onSave={save} onDelete={deleteCategory} onCancel={() => edit()} onIconUploaded={iconUploaded} message={message} error={error} nameError={nameError} />
      </>}
    </section>
  );
}
