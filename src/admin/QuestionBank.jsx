
import { useEffect, useRef, useState } from "react";
import QuestionTable, { Categories, Difficulties, DifficultyButtons, QuestionEditor } from "./QuestionTable";
import styles from "./AdminPage.module.css";

const defaults = { q: "", categoryId: "", difficulty: "", hasImage: "", active: "true", order: "newest", pageSize: "25" };

export default function QuestionBank({ categories, request }) {
  const [filters, setFilters] = useState(defaults);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], matches: 0, total: 0 });
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [stepping, setStepping] = useState([]);
  const [message, setMessage] = useState("");
  const difficultyQueue = useRef(new Map());
  const busyRows = useRef(new Set());

  useEffect(() => {
    let current = true;
    const params = new URLSearchParams(Object.entries({ ...filters, page }).filter(([, value]) => value !== ""));
    const timer = setTimeout(async () => {
      try {
        const result = await request("questions?" + params);
        if (!current) return;
        const lastPage = Math.max(1, Math.ceil(result.matches / Number(filters.pageSize)));
        if (page > lastPage) setPage(lastPage);
        setData(result);
      } catch (error) {
        if (current) setMessage(error.message);
      }
    }, 170);
    return () => { current = false; clearTimeout(timer); };
  }, [filters, page, request, revision]);

  function filter(field, value) {
    setMessage("");
    setFilters(current => ({ ...current, [field]: value }));
    setPage(1);
    setEditing(null);
  }

  function reload() {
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
    if (row.active && !window.confirm("Vil du fjerne spørgsmålet fra nye quizzer?")) return;
    try {
      await mutate(row, "/active", "PATCH", { active: !row.active },
        row.active ? "Spørgsmålet er deaktiveret." : "Spørgsmålet er aktivt igen.");
    } catch (error) {
      setMessage(error.message);
      reload();
    }
  }

  const lastPage = Math.max(1, Math.ceil(data.matches / Number(filters.pageSize)));
  return (
    <section className={styles.editor} aria-label="Spørgsmålsbank">
      <div className={styles.bar}>
        <label>Søg i spørgsmål
          <input type="search" maxLength={255} value={filters.q} onChange={event => filter("q", event.target.value)} />
        </label>
        <label>Kategori
          <select value={filters.categoryId} onChange={event => filter("categoryId", event.target.value)}>
            <option value="">Alle kategorier</option><Categories categories={categories} />
          </select>
        </label>
        <label>Sværhedsgrad
          <select value={filters.difficulty} onChange={event => filter("difficulty", event.target.value)}>
            <option value="">Alle niveauer</option><Difficulties />
          </select>
        </label>
        <label>Billede
          <select value={filters.hasImage} onChange={event => filter("hasImage", event.target.value)}>
            <option value="">Alle</option><option value="true">Med billede</option><option value="false">Uden billede</option>
          </select>
        </label>
        <label>Status
          <select value={filters.active} onChange={event => filter("active", event.target.value)}>
            <option value="">Alle</option><option value="true">Aktive</option><option value="false">Inaktive</option>
          </select>
        </label>
        <label>Oprettelsesrækkefølge
          <select value={filters.order} onChange={event => filter("order", event.target.value)}>
            <option value="newest">Nyeste først</option><option value="oldest">Ældste først</option>
          </select>
        </label>
        <label>Pr. side
          <select value={filters.pageSize} onChange={event => filter("pageSize", event.target.value)}>
            {[25, 50, 100].map(size => <option key={size}>{size}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => { setFilters(defaults); setPage(1); setEditing(null); reload(); }}>Nulstil filtre</button>
      </div>
      <p role="status">{data.matches} af {data.total} spørgsmål{message && " · " + message}</p>
      <QuestionTable rows={data.rows} editing={editing}
        difficulty={row => <DifficultyButtons difficulty={row.difficulty} disabled={editing === row.questionId}
          onStep={direction => step(row, direction)} />}
        actions={row => <div className={styles.bar}>
          <button type="button" disabled={stepping.includes(row.questionId)} onClick={() => setEditing(row.questionId)}>Redigér</button>
          <button type="button" disabled={stepping.includes(row.questionId)} onClick={() => toggleActive(row)}>
            {row.active ? "Deaktivér" : "Genaktivér"}
          </button>
        </div>}
        renderEditor={row => <QuestionEditor key={row.questionId} question={row} categories={categories}
          onCancel={() => setEditing(null)}
          onSave={draft => mutate(row, "", "PUT", draft, "Spørgsmålet er opdateret.")} />}
      />
      <nav className={styles.bar} aria-label="Sider i spørgsmålsbanken">
        <button type="button" disabled={page === 1} onClick={() => { setPage(page - 1); setEditing(null); }}>Forrige</button>
        <span>Side {page} af {lastPage}</span>
        <button type="button" disabled={page >= lastPage} onClick={() => { setPage(page + 1); setEditing(null); }}>Næste</button>
      </nav>
    </section>
  );
}
