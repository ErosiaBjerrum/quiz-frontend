import { useEffect, useEffectEvent, useRef, useState } from "react";
import { difficulties } from "../../quiz/quizSettings";
import { QuestionEditor } from "../questions/QuestionTable";
import ImportUpload from "./ImportUpload";
import ImportPreview from "./ImportPreview";
import AdminActionIcon from "../AdminActionIcon";
import { countImportStatuses, importPage, maxImportMiB, mergePreviewRows, selectedImportRows } from "./importRows";
import { progressText, submitImport } from "./importRequest";
import styles from "./QuestionImport.module.css";

function ImportProgress({ operation, total, onCancel }) {
  return (
    <div className={styles.footer}>
      <p className={styles.info} role="status">{progressText(operation, total)}</p>
      {onCancel && <button type="button" className={styles.secondary} disabled={operation.cancelling}
        onClick={onCancel}>Annullér import</button>}
    </div>
  );
}

export default function QuestionImport({ categories, request, addCategory }) {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [operation, setOperation] = useState(null);
  const cancelRequested = useRef(false);
  const latestRequest = useRef(request);
  useEffect(() => {
    latestRequest.current = request;
    return () => { latestRequest.current = null; };
  }, [request]);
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

  function submit(type, id, body) {
    cancelRequested.current = false;
    setOperation({ type, id });
    // Poll with the latest access token, including after a session renewal.
    return submitImport((...args) => latestRequest.current(...args), type, id, body, ({ phase, processed }) => {
      setOperation(current => ({ ...current, phase, processed }));
    });
  }

  function cancelActive() {
    cancelRequested.current = true;
    setOperation({ ...operation, cancelling: true });
    request(`questions/import/${operation.id}`, "DELETE").catch(() => {
      setOperation(current => current?.id === operation.id ? { ...current, cancelling: false, cancelFailed: true } : current);
    });
  }

  async function preview(importId, body, previous = []) {
    const result = await submit(previous.length ? "validate" : "upload", importId, body);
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
    try {
      const validated = await preview(id, incoming);
      if (cancelRequested.current) {
        discard(id);
        return;
      }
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
    setNotice(null);
    try {
      const result = await submit("import", file.id, selected.map(row => row.draft));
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
      if (cancelRequested.current) clearPreview();
      setOperation(null);
    }
  }

  function clearPreview() {
    setRows([]);
    setFile(null);
    changeStatus("");
  }

  function cancelImport() {
    discard(file.id);
    clearPreview();
    setNotice(null);
  }

  async function optimizeImage(image) {
    setOperation({ type: "image" });
    try {
      return await request("images/optimize", "POST", image);
    } finally {
      setOperation(null);
    }
  }

  return (
    <section className={styles.importPage} data-admin-page="question-import" aria-label="Importér spørgsmål">
      <ImportUpload file={file} busy={busy || editing !== null} uploading={operation?.type === "upload"} onFile={upload} />
      {operation?.type === "upload" && <ImportProgress operation={operation} onCancel={cancelActive} />}
      {operation?.type === "validate" && <ImportProgress operation={operation} total={rows.length} />}
      {notice && (
        <div className={styles.notice} data-kind={notice.kind} role={notice.kind === "error" ? "alert" : "status"}>
          <AdminActionIcon name={notice.kind === "error" ? "error" : "checkCircle"} />
          <span>{notice.text}</span>
        </div>
      )}
      {file && rows.length > 0 && (
        <>
          {missing.size > 0 && (
            <div className={styles.missingCategories}>
              <p><AdminActionIcon name="info" />Ukendte kategorier skal vælges eller oprettes.</p>
              <div className={styles.categoryActions}>
                {[...missing.values()].map(name => (
                  <button type="button" className={styles.secondary} key={name} disabled={busy || editing !== null}
                    onClick={() => createMissingCategory(name)}><AdminActionIcon name="plus" />Opret kategorien »{name}«</button>
                ))}
              </div>
            </div>
          )}
          <ImportPreview rows={visible} counts={counts} status={status} onStatusChange={changeStatus}
            request={request} importId={file.id}
            busy={busy} expanded={expanded} editing={editing} onExpand={toggleExpanded} onEdit={edit}
            onSelectRow={selectRow} onStep={step}
            renderEditor={row => <QuestionEditor key={row.index} question={{ ...row.draft, ...row }} categories={categories}
              local optimizeImage={optimizeImage}
              onCancel={() => setEditing(null)} onSave={draft => revalidate(row.index, draft)} />}
            page={currentPage.page} lastPage={currentPage.lastPage} pageSize={pageSize} matches={currentPage.matches}
            onPageChange={changePage} onPageSizeChange={size => { setPageSize(size); changePage(1); }}
            selectedCount={selected.length} onSelectAll={selectAll} onClearSelection={clearSelection}
            onRevalidate={() => revalidate().catch(showError)} />
          {operation?.type === "import" ? (
            <ImportProgress operation={operation} total={selected.length} onCancel={cancelActive} />
          ) : (
            <div className={styles.footer}>
              <p className={styles.info}><AdminActionIcon name="info" />
                {selected.length < counts.valid ? "Fravalgte spørgsmål, dubletter og fejl springes over." : "Dubletter og spørgsmål med fejl springes over."}
              </p>
              <div className={styles.actions}>
                <button type="button" className={styles.cancel} disabled={busy} onClick={cancelImport}>Annullér</button>
                <button type="button" className={styles.primary} disabled={busy || editing !== null || !selected.length} onClick={importSelected}>
                  <AdminActionIcon name="download" />Importér {selected.length} spørgsmål
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
