import { useState } from "react";
import { difficulties } from "../../components/quizSettings";
import { QuestionEditor } from "../QuestionTable";
import ImportUpload from "./ImportUpload";
import ImportPreview from "./ImportPreview";
import ImportIcon from "./ImportIcon";
import { countImportStatuses, importPage, mergePreviewRows, selectedImportRows } from "./importRows";
import styles from "./QuestionImport.module.css";

const maxFileBytes = 8 * 1024 * 1024;

export default function QuestionImport({ categories, request, addCategory }) {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [operation, setOperation] = useState("");
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("5");
  const [notice, setNotice] = useState(null);

  const busy = operation !== "";
  const counts = countImportStatuses(rows);
  const selected = selectedImportRows(rows);
  const currentPage = importPage(rows, status, page, pageSize);
  const visible = currentPage.rows.map(row => ({
    ...row,
    category: categories.find(category => category.id === row.categoryId)?.name
      ?? (typeof row.draft?.category === "string" ? row.draft.category : ""),
    questionId: row.index + 1,
  }));
  const missing = new Map(rows.filter(row => row.unknownCategory)
    .map(row => [row.unknownCategory.toLowerCase(), row.unknownCategory]));

  async function preview(body, previous = []) {
    const result = await request("questions/import/preview", "POST", body);
    if (!Array.isArray(result)) throw new Error("Serveren returnerede ikke en forhåndsvisning. Prøv igen.");
    return mergePreviewRows(result, previous);
  }

  function showError(error) {
    setNotice({ kind: "error", text: error.message });
  }

  function changePage(nextPage) {
    setPage(nextPage);
    setEditing(null);
    setExpanded(null);
  }

  function changeStatus(value) {
    setStatus(value);
    changePage(1);
  }

  async function upload(incoming) {
    if (busy) return;
    setNotice(null);
    if (incoming.size > maxFileBytes) {
      setNotice({ kind: "error", text: "JSON-filen må højst fylde 8 MiB." });
      return;
    }
    setOperation("upload");
    try {
      const validated = await preview(await incoming.text());
      setRows(validated);
      setFile({ name: incoming.name, size: incoming.size, count: validated.length });
      changeStatus("");
    } catch (error) {
      setNotice({ kind: "error", text: file ? `Den nye fil kunne ikke indlæses. ${error.message}` : error.message });
    } finally {
      setOperation("");
    }
  }

  async function revalidate(index, draft) {
    setOperation("validate");
    setNotice(null);
    try {
      setRows(await preview(rows.map(row => row.index === index ? draft : row.draft), rows));
      setEditing(null);
      setPage(currentPage.page);
    } finally {
      setOperation("");
    }
  }

  function step(row, direction) {
    const current = difficulties.findIndex(level => level.value === row.draft?.difficulty);
    const next = difficulties[current + (direction === "up" ? 1 : -1)];
    if (next) revalidate(row.index, { ...row.draft, difficulty: next.value }).catch(showError);
  }

  async function createMissingCategory(name) {
    setOperation("category");
    setNotice(null);
    let created = false;
    try {
      await addCategory(name);
      created = true;
      setRows(await preview(rows.map(row => row.draft), rows));
      setNotice({ kind: "success", text: "Kategorien er oprettet, og spørgsmålene er kontrolleret igen." });
    } catch (error) {
      setNotice({ kind: "error", text: created ? `Kategorien er oprettet. Kontrollér filen igen. ${error.message}` : error.message });
    } finally {
      setOperation("");
    }
  }

  function selectRow(index, checked) {
    setRows(current => current.map(row => row.index === index && row.status === "valid"
      ? { ...row, selected: checked, excluded: !checked } : row));
  }

  function selectAll() {
    setRows(current => current.map(row => ({
      ...row, selected: row.status === "valid", excluded: row.status === "valid" ? false : row.excluded,
    })));
  }

  function clearSelection() {
    setRows(current => current.map(row => ({
      ...row, selected: false, excluded: row.status === "valid" || row.excluded,
    })));
  }

  function toggleExpanded(index) {
    setEditing(null);
    setExpanded(current => current === index ? null : index);
  }

  function edit(index) {
    setExpanded(index);
    setEditing(index);
  }

  async function importSelected() {
    if (busy || editing !== null || !selected.length) return;
    setOperation("import");
    setNotice(null);
    try {
      const result = await request("questions/import", "POST", selected.map(row => row.draft));
      const remaining = rows.filter(row => !selected.includes(row)).map((row, index) => ({ ...row, index }));
      setRows(remaining);
      if (!remaining.length) setFile(null);
      changeStatus("");
      setNotice({ kind: "success", text: `${result.imported} spørgsmål er importeret.${remaining.length ? ` ${remaining.length} spørgsmål blev sprunget over.` : ""}` });
    } catch (error) {
      showError(error);
    } finally {
      setOperation("");
    }
  }

  function cancelImport() {
    setRows([]);
    setFile(null);
    setNotice(null);
    changeStatus("");
  }

  return (
    <section className={styles.importPage} data-admin-page="question-import" aria-label="Importér spørgsmål">
      <ImportUpload file={file} busy={busy} uploading={operation === "upload"} onFile={upload} />
      {notice && (
        <div className={styles.notice} data-kind={notice.kind} role={notice.kind === "error" ? "alert" : "status"}>
          <ImportIcon name={notice.kind === "error" ? "error" : "checkCircle"} />
          <span>{notice.text}</span>
        </div>
      )}
      {file && rows.length > 0 && (
        <>
          {missing.size > 0 && (
            <div className={styles.missingCategories}>
              <p><ImportIcon name="info" />Ukendte kategorier skal vælges eller oprettes.</p>
              <div className={styles.categoryActions}>
                {[...missing.values()].map(name => (
                  <button type="button" className={styles.secondary} key={name} disabled={busy || editing !== null}
                    onClick={() => createMissingCategory(name)}><ImportIcon name="plus" />Opret kategorien »{name}«</button>
                ))}
              </div>
            </div>
          )}
          <ImportPreview rows={visible} counts={counts} status={status} onStatusChange={changeStatus}
            busy={busy} expanded={expanded} editing={editing} onExpand={toggleExpanded} onEdit={edit}
            onSelectRow={selectRow} onStep={step}
            renderEditor={row => <QuestionEditor key={row.index} question={{ ...row.draft, ...row }} categories={categories}
              local optimizeImage={image => request("images/optimize", "POST", image)}
              onCancel={() => setEditing(null)} onSave={draft => revalidate(row.index, draft)} />}
            page={currentPage.page} lastPage={currentPage.lastPage} pageSize={pageSize} matches={currentPage.matches}
            onPageChange={changePage} onPageSizeChange={size => { setPageSize(size); changePage(1); }}
            selectedCount={selected.length} onSelectAll={selectAll} onClearSelection={clearSelection}
            onRevalidate={() => revalidate().catch(showError)} />
          <div className={styles.footer}>
            <p className={styles.info}><ImportIcon name="info" />
              {selected.length < counts.valid ? "Fravalgte spørgsmål, dubletter og fejl springes over." : "Dubletter og spørgsmål med fejl springes over."}
            </p>
            <div className={styles.actions}>
              <button type="button" className={styles.cancel} disabled={busy} onClick={cancelImport}>Annullér</button>
              <button type="button" className={styles.primary} disabled={busy || editing !== null || !selected.length} onClick={importSelected}>
                <ImportIcon name="download" />{operation === "import" ? "Importerer …" : `Importér ${selected.length} spørgsmål`}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
