import { useEffect, useEffectEvent, useState } from "react";
import { difficulties } from "../../components/quizSettings";
import { QuestionEditor } from "../QuestionTable";
import ImportUpload from "./ImportUpload";
import ImportPreview from "./ImportPreview";
import ImportIcon from "./ImportIcon";
import { countImportStatuses, importPage, maxImportMiB, mergePreviewRows, selectedImportRows } from "./importRows";
import styles from "./QuestionImport.module.css";

const importTimeout = 5 * 60_000;

function ImportProgress({ request, importId, total }) {
  const [processed, setProcessed] = useState(0);

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const progress = await request(`questions/import/${importId}/progress`);
        if (active && progress.processed) setProcessed(progress.processed);
      } catch {
        // The upload or import request reports any failure.
      }
      if (active) timer = setTimeout(check, 1000);
    }
    let timer = setTimeout(check, 1000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [request, importId]);

  return (
    <span role="status">
      {total ? `Importerer … ${processed} af ${total} spørgsmål` : `${processed} spørgsmål kontrolleret`}
    </span>
  );
}

export default function QuestionImport({ categories, request, addCategory }) {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [operation, setOperation] = useState(null);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("5");
  const [notice, setNotice] = useState(null);

  const busy = operation !== null;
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

  function discard(importId) {
    // Abandoned imports also expire on the server if the connection is lost.
    request(`questions/import/${importId}`, "DELETE").catch(() => {});
  }

  const discardOnLeave = useEffectEvent(() => {
    if (file) discard(file.id);
    if (operation?.type === "upload") discard(operation.id);
  });
  useEffect(() => () => discardOnLeave(), []);

  async function preview(importId, body, previous = []) {
    const recheck = previous.length ? "&recheck=true" : "";
    const result = await request(`questions/import/preview?importId=${importId}${recheck}`, "POST", body, importTimeout);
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
    if (incoming.size > maxImportMiB * 1024 * 1024) {
      setNotice({ kind: "error", text: `JSON-filen må højst fylde ${maxImportMiB} MiB.` });
      return;
    }
    const id = crypto.randomUUID();
    setOperation({ type: "upload", id });
    try {
      const validated = await preview(id, incoming);
      if (file) discard(file.id);
      setRows(validated);
      setFile({ id, name: incoming.name, size: incoming.size, count: validated.length });
      changeStatus("");
    } catch (error) {
      discard(id);
      setNotice({ kind: "error", text: file ? `Den nye fil kunne ikke indlæses. ${error.message}` : error.message });
    } finally {
      setOperation(null);
    }
  }

  async function revalidate(index, draft) {
    setOperation({ type: "validate" });
    setNotice(null);
    try {
      setRows(await preview(file.id, rows.map(row => row.index === index ? draft : row.draft), rows));
      setEditing(null);
      setPage(currentPage.page);
    } finally {
      setOperation(null);
    }
  }

  function step(row, direction) {
    const current = difficulties.findIndex(level => level.value === row.draft?.difficulty);
    const next = difficulties[current + (direction === "up" ? 1 : -1)];
    if (next) revalidate(row.index, { ...row.draft, difficulty: next.value }).catch(showError);
  }

  async function createMissingCategory(name) {
    setOperation({ type: "category" });
    setNotice(null);
    let created = false;
    try {
      await addCategory(name);
      created = true;
      setRows(await preview(file.id, rows.map(row => row.draft), rows));
      setNotice({ kind: "success", text: "Kategorien er oprettet, og spørgsmålene er kontrolleret igen." });
    } catch (error) {
      setNotice({ kind: "error", text: created ? `Kategorien er oprettet. Kontrollér filen igen. ${error.message}` : error.message });
    } finally {
      setOperation(null);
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
    setOperation({ type: "import" });
    setNotice(null);
    try {
      const result = await request(`questions/import?importId=${file.id}`, "POST", selected.map(row => row.draft), importTimeout);
      if (result?.imported !== selected.length) {
        throw new Error("Importen kunne ikke bekræftes. Kontrollér filen igen, før du prøver igen.");
      }
      const remaining = rows.filter(row => !selected.includes(row)).map((row, index) => ({ ...row, index }));
      setRows(remaining);
      if (!remaining.length) setFile(null);
      changeStatus("");
      setNotice({ kind: "success", text: `${result.imported} spørgsmål er importeret.${remaining.length ? ` ${remaining.length} spørgsmål blev sprunget over.` : ""}` });
    } catch (error) {
      showError(error);
    } finally {
      setOperation(null);
    }
  }

  function cancelImport() {
    discard(file.id);
    setRows([]);
    setFile(null);
    setNotice(null);
    changeStatus("");
  }

  return (
    <section className={styles.importPage} data-admin-page="question-import" aria-label="Importér spørgsmål">
      <ImportUpload file={file} busy={busy} uploading={operation?.type === "upload"} onFile={upload} />
      {operation?.type === "upload" && <ImportProgress request={request} importId={operation.id} />}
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
            request={request} importId={file.id}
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
                <ImportIcon name="download" />{operation?.type === "import"
                  ? <ImportProgress request={request} importId={file.id} total={selected.length} />
                  : `Importér ${selected.length} spørgsmål`}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
