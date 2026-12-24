
import { useEffect, useId, useRef, useState } from "react";
import { Categories, Difficulties, QuestionEditor } from "./QuestionTable";
import QuestionBankTable, { BankIcon, QuestionBankPagination } from "./QuestionBankTable";
import styles from "./QuestionBank.module.css";
import pageStyles from "./AdminPage.module.css";
import dialogStyles from "../components/LeaveQuizButton.module.css";
import { difficulties } from "../components/quizSettings";

const defaults = { q: "", categoryId: "", difficulty: "", hasImage: "", active: "", order: "newest", pageSize: "25" };
const queryParams = filters => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));

function filtersFromSearch(search) {
  const params = new URLSearchParams(search);
  const categoryId = params.get("categoryId") || "";
  const difficulty = params.get("difficulty") || "";
  return { ...defaults, q: (params.get("q") || "").slice(0, 255),
    categoryId: /^\d+$/.test(categoryId) ? categoryId : "",
    difficulty: difficulties.some(level => level.value === difficulty) ? difficulty : "",
    active: ["true", "false"].includes(params.get("active")) ? params.get("active") : "" };
}

export default function QuestionBank({ categories, request, initialSearch = "" }) {
  const [filters, setFilters] = useState(() => filtersFromSearch(initialSearch));
  const pendingQuestion = useRef(new URLSearchParams(initialSearch).get("questionId"));
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], matches: 0, total: 0 });
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [stepping, setStepping] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [allMatchesSelected, setAllMatchesSelected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [batchBusy, setBatchBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [message, setMessage] = useState("");
  const dialog = useRef(null);
  const cancelButton = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const difficultyQueue = useRef(new Map());
  const busyRows = useRef(new Set());

  useEffect(() => {
    let current = true;
    const params = queryParams({ ...filters, page });
    const timer = setTimeout(async () => {
      try {
        const result = await request("questions?" + params);
        if (!current) return;
        const lastPage = Math.max(1, Math.ceil(result.matches / Number(filters.pageSize)));
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setData(result);
        if (pendingQuestion.current) {
          const question = result.rows.find(row => String(row.questionId) === pendingQuestion.current);
          if (question) setExpanded(question.questionId);
          else setMessage("Spørgsmålet findes ikke længere under disse filtre.");
          pendingQuestion.current = null;
        }
        if (result.matches === 0) setAllMatchesSelected(false);
        setLoading(false);
      } catch (error) {
        if (current) {
          setData({ rows: [], matches: 0, total: 0 });
          setSelectedIds([]);
          setAllMatchesSelected(false);
          setMessage(error.message);
          setLoading(false);
        }
      }
    }, 170);
    return () => { current = false; clearTimeout(timer); };
  }, [filters, page, request, revision]);

  useEffect(() => {
    if (confirmation && !dialog.current.open) {
      dialog.current.showModal();
      cancelButton.current.focus({ preventScroll: true });
    }
  }, [confirmation]);

  function filter(field, value) {
    if (filters[field] === value) return;
    setMessage("");
    setFilters(current => ({ ...current, [field]: value }));
    setAllMatchesSelected(false);
    changePage(1);
  }

  function changePage(nextPage) {
    pendingQuestion.current = null;
    setPage(nextPage);
    setEditing(null);
    setExpanded(null);
    setSelectedIds([]);
    setLoading(true);
  }

  function reload() {
    setSelectedIds([]);
    setAllMatchesSelected(false);
    setLoading(true);
    setRevision(current => current + 1);
  }

  function step(row, direction) {
    if (busyRows.current.has(row.questionId)) return;
    const previous = difficultyQueue.current.get(row.questionId) ?? Promise.resolve(row);
    if (!difficultyQueue.current.has(row.questionId)) setStepping(ids => [...ids, row.questionId]);
    const next = previous.then(async latest => {
      const updated = await request("questions/" + latest.id + "/difficulty", "PATCH", { direction });
      setData(current => ({ ...current, rows: current.rows.map(item => item.id === latest.id ? updated : item) }));
      return updated;
    });
    difficultyQueue.current.set(row.questionId, next);
    setMessage("");
    function finish() {
      if (difficultyQueue.current.get(row.questionId) === next) {
        difficultyQueue.current.delete(row.questionId);
        setStepping(ids => ids.filter(id => id !== row.questionId));
        reload();
      }
    }
    next.then(finish, error => { setMessage(error.message); finish(); });
  }

  async function mutate(row, suffix, method, body, success) {
    if (busyRows.current.has(row.questionId)) throw new Error("Spørgsmålet gemmes allerede.");
    busyRows.current.add(row.questionId);
    setMessage("");
    try {
      const latest = await (difficultyQueue.current.get(row.questionId) ?? row);
      if (suffix === "" && latest.id !== row.id) {
        setEditing(null);
        throw new Error("Sværhedsgraden er ændret. Åbn spørgsmålet igen for at redigere det.");
      }
      await request("questions/" + latest.id + suffix, method, body);
      setEditing(null);
      setMessage(success);
      reload();
    } finally {
      busyRows.current.delete(row.questionId);
    }
  }

  async function toggleActive(row) {
    try {
      await mutate(row, "/active", "PATCH", { active: !row.active },
        row.active ? "Spørgsmålet er deaktiveret." : "Spørgsmålet er aktivt igen.");
    } catch (error) {
      setMessage(error.message);
      reload();
    }
  }

  const selectedRows = data.rows.filter(row => allMatchesSelected || selectedIds.includes(row.questionId));
  const selectedCount = allMatchesSelected ? data.matches : selectedRows.length;
  const allSelected = data.rows.length > 0 && selectedRows.length === data.rows.length;
  const selectionDisabled = loading || batchBusy;
  const batchDisabled = selectionDisabled || editing !== null || stepping.length > 0 || selectedCount === 0;

  function openConfirmation(active, message, onConfirm) {
    setConfirmation({ active, message, onConfirm });
  }

  function selectRow(questionId, checked) {
    const ids = selectedRows.map(row => row.questionId);
    if (allMatchesSelected) setMessage("Valget på tværs af sider er fjernet.");
    setAllMatchesSelected(false);
    setSelectedIds(checked ? [...ids, questionId] : ids.filter(id => id !== questionId));
  }

  function togglePageSelection() {
    setMessage("");
    setAllMatchesSelected(false);
    setSelectedIds(allSelected ? [] : data.rows.map(row => row.questionId));
  }

  function clearSelection() {
    setMessage("");
    setSelectedIds([]);
    setAllMatchesSelected(false);
  }

  function changeSelectedActive(active) {
    if (batchDisabled) return;
    if (busyRows.current.size || difficultyQueue.current.size) {
      setMessage("Vent, til de igangværende ændringer er gemt.");
      return;
    }
    const action = active ? "aktivere" : "deaktivere";
    const selection = allMatchesSelected ? `alle ${selectedCount} spørgsmål, der matcher dine filtre`
      : selectedCount === 1 ? "1 markeret spørgsmål" : `${selectedCount} markerede spørgsmål`;
    openConfirmation(active, `Vil du ${action} ${selection}?`, () => updateSelectedActive(active));
  }

  async function updateSelectedActive(active) {
    setBatchBusy(true);
    setMessage(`${active ? "Aktiverer" : "Deaktiverer"} ${selectedCount} spørgsmål ...`);
    try {
      const result = allMatchesSelected
        ? await request("questions/active/filtered?" + queryParams(filters), "PATCH", { active, expectedCount: selectedCount })
        : await request("questions/active", "PATCH", { ids: selectedRows.map(row => row.id), active });
      setMessage(`${result.updated} spørgsmål er ${active ? "aktiveret" : "deaktiveret"}.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      reload();
      setBatchBusy(false);
    }
  }

  const lastPage = Math.max(1, Math.ceil(data.matches / Number(filters.pageSize)));
  return (
    <section className={styles.bank} data-admin-page="question-bank" aria-label="Spørgsmålsbank">
      <div className={styles.statusLine}>
        <p role="status">{message}</p>
        <div className={styles.statusTabs} role="group" aria-label="Status">
          {[["", "Alle"], ["true", "Aktive"], ["false", "Inaktive"]].map(([value, label]) => (
            <button type="button" key={value} aria-pressed={filters.active === value} disabled={batchBusy}
              onClick={() => filter("active", value)}>{label}</button>
          ))}
        </div>
      </div>
      <div className={styles.filters} role="group" aria-label="Filtre">
        <label className={`${styles.filterField} ${styles.search}`} data-active={filters.q !== ""}>
          <span className={styles.srOnly}>Søg i spørgsmål</span><BankIcon name="search" />
          <input type="search" placeholder="Søg i spørgsmål" maxLength={255} value={filters.q} disabled={batchBusy}
            onChange={event => filter("q", event.target.value)} />
        </label>
        <label className={`${styles.filterField} ${styles.categoryFilter}`} data-active={filters.categoryId !== ""}>
          <span className={styles.srOnly}>Kategori</span><BankIcon name="category" />
          <select value={filters.categoryId} disabled={batchBusy} onChange={event => filter("categoryId", event.target.value)}>
            <option value="">Alle kategorier</option><Categories categories={categories} />
          </select>
          <BankIcon name="down" />
        </label>
        <label className={styles.filterField} data-active={filters.difficulty !== ""}>
          <span className={styles.srOnly}>Sværhedsgrad</span><BankIcon name="difficulty" />
          <select value={filters.difficulty} disabled={batchBusy} onChange={event => filter("difficulty", event.target.value)}>
            <option value="">Alle sværhedsgrader</option><Difficulties />
          </select>
          <BankIcon name="down" />
        </label>
        <div className={styles.imageSortFilters}>
          <label className={styles.filterField} data-active={filters.hasImage !== ""}>
            <span className={styles.srOnly}>Billede</span><BankIcon name="image" />
            <select value={filters.hasImage} disabled={batchBusy} onChange={event => filter("hasImage", event.target.value)}>
              <option value="">Alle billeder</option><option value="true">Med billede</option><option value="false">Uden billede</option>
            </select>
            <BankIcon name="down" />
          </label>
          <button type="button" className={styles.sortFilter} data-active={filters.order !== defaults.order}
            disabled={batchBusy} title={filters.order === "newest" ? "Skift til ældste først" : "Skift til nyeste først"}
            onClick={() => filter("order", filters.order === "newest" ? "oldest" : "newest")}>
            <BankIcon name="sort" />{filters.order === "newest" ? "Nyeste først" : "Ældste først"}
          </button>
        </div>
        <button type="button" className={styles.resetButton} disabled={batchBusy}
          onClick={() => { setFilters(defaults); changePage(1); reload(); }}><BankIcon name="reset" />Nulstil filtre</button>
      </div>
      <div className={styles.tableCard}>
        <div className={styles.bulkBar}>
          <div className={styles.selectionInfo}>
            <button type="button" className={styles.clearButton} aria-label="Fravælg alle spørgsmål" title="Fravælg alle"
              disabled={selectionDisabled || selectedCount === 0} onClick={clearSelection}><BankIcon name="close" /></button>
            <strong aria-live="polite">{selectedCount} valgt</strong>
            {allMatchesSelected ? <span className={styles.allSelected}>Alle søgeresultater valgt</span> : (
              <button type="button" className={styles.selectResults} disabled={selectionDisabled || data.matches === 0}
                onClick={() => { setMessage(""); setAllMatchesSelected(true); }}
                title="Vælg alle spørgsmål, der matcher dine filtre, på tværs af sider">
                Vælg alle {data.matches} søgeresultater
              </button>
            )}
          </div>
          <div className={styles.bulkActions}>
            <button type="button" className={styles.activate} aria-haspopup="dialog" disabled={batchDisabled || (allMatchesSelected ? filters.active === "true" : !selectedRows.some(row => !row.active))}
              onClick={() => changeSelectedActive(true)}><BankIcon name="activate" />Aktivér</button>
            <button type="button" className={styles.deactivate} aria-haspopup="dialog" disabled={batchDisabled || (allMatchesSelected ? filters.active === "false" : !selectedRows.some(row => row.active))}
              onClick={() => changeSelectedActive(false)}><BankIcon name="deactivate" />Deaktivér</button>
          </div>
        </div>
        <QuestionBankTable key={queryParams({ ...filters, page }).toString()} rows={data.rows} selectedRows={selectedRows}
          selectionDisabled={selectionDisabled} loading={loading} editing={editing} stepping={stepping} expanded={expanded}
          onSelectAll={togglePageSelection} onSelectRow={selectRow}
          onExpand={id => setExpanded(current => current === id ? null : id)} onStep={step}
          onToggleActive={toggleActive}
          onEdit={id => { setExpanded(null); setEditing(current => current === id ? null : id); }}
          renderEditor={row => <QuestionEditor key={row.questionId} question={row} categories={categories}
            onCancel={() => setEditing(null)}
            onSave={draft => mutate(row, "", "PUT", draft, "Spørgsmålet er opdateret.")} />}
        />
        <QuestionBankPagination page={page} lastPage={lastPage} pageSize={filters.pageSize} matches={data.matches}
          disabled={selectionDisabled} onPageChange={changePage} onPageSizeChange={size => filter("pageSize", size)} />
      </div>
      <dialog ref={dialog} className={`${dialogStyles.dialog} ${pageStyles.confirmation}`} aria-labelledby={titleId}
        aria-describedby={descriptionId} onClose={() => { if (!dialog.current.open) setConfirmation(null); }}>
        <h2 id={titleId}>{confirmation?.active ? "Aktivér spørgsmål" : "Deaktivér spørgsmål"}</h2>
        <p id={descriptionId}>{confirmation?.message}</p>
        <div className={dialogStyles.actions}>
          <button ref={cancelButton} type="button" className={pageStyles.cancelButton} onClick={() => dialog.current.close()}>Annullér</button>
          <button type="button" className={confirmation?.active ? pageStyles.activateButton : pageStyles.deactivateButton} disabled={!confirmation}
            onClick={() => { confirmation.onConfirm(); dialog.current.close(); }}>Bekræft</button>
        </div>
      </dialog>
    </section>
  );
}
