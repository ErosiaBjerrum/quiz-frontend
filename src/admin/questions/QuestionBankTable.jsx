import { Fragment } from "react";
import { API_URL } from "../../backendConfig";
import { DifficultyButtons } from "./QuestionTable";
import styles from "./QuestionBank.module.css";

const icons = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  category: <><path d="M3 3h7l11 11-7 7L3 10V3z" /><circle cx="7.5" cy="7.5" r="1" /></>,
  difficulty: <><path d="M4 20v-6h3v6zM10.5 20V9h3v11zM17 20V4h3v16z" /></>,
  sort: <><path d="M7 4v16m-4-4 4 4 4-4M14 5h7m-7 5h5m-5 5h3" /></>,
  reset: <><path d="M3 12a9 9 0 1 1 3.2 6.9M3 5v7h7" /></>,
  check: <path d="m5 12 4 4 10-10" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  down: <path d="m6 9 6 6 6-6" />,
  right: <path d="m9 6 6 6-6 6" />,
  left: <path d="m15 6-6 6 6 6" />,
  edit: <><path d="m4 16 12-12a2.1 2.1 0 0 1 4 4L8 20l-5 1zM14 6l4 4" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8" cy="8" r="1.5" /><path d="m3 17 5-5 4 4 4-6 5 7" /></>,
  activate: <><circle cx="12" cy="12" r="9" /><path d="m7.5 12 3 3 6-6" /></>,
  deactivate: <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
};

export function BankIcon({ name }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icons[name]}</svg>
  );
}

function QuestionDetails({ row }) {
  return (
    <div className={styles.details}>
      <div>
        <h3>Svarmuligheder <span>· Spørgsmål {row.questionId}</span></h3>
        <ul className={styles.answerList}>
          <li className={styles.correctDetail}><BankIcon name="check" /><span>{row.correctAnswer}</span><strong>Korrekt</strong></li>
          {(row.incorrectAnswers ?? []).map((answer, index) => <li key={index}><span>{answer}</span></li>)}
        </ul>
      </div>
      {row.imagePath && <img className={styles.questionImage} src={API_URL + row.imagePath} alt="Billede til spørgsmålet" loading="lazy" />}
    </div>
  );
}

export default function QuestionBankTable({ rows, selectedRows, selectionDisabled, loading, editing, stepping,
  expanded, onSelectAll, onSelectRow, onExpand, onStep, onToggleActive, onEdit, renderEditor }) {
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;
  const partiallySelected = selectedRows.length > 0 && !allSelected;

  return (
    <div className={styles.tableScroll} role="region" aria-label="Spørgsmål" tabIndex={0} aria-busy={loading}>
      <table className={styles.table}>
        <colgroup>
          <col className={styles.selectionCol} /><col /><col className={styles.categoryCol} />
          <col className={styles.difficultyCol} /><col className={styles.activeCol} /><col className={styles.actionCol} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">
              <input type="checkbox" aria-label={allSelected ? "Fravælg alle" : "Vælg alle på denne side"}
                aria-checked={partiallySelected ? "mixed" : allSelected} checked={allSelected}
                ref={input => { if (input) input.indeterminate = partiallySelected; }}
                disabled={selectionDisabled || !rows.length} onChange={onSelectAll} />
            </th>
            <th scope="col">Spørgsmål</th>
            <th scope="col">Kategori</th>
            <th scope="col">Sværhedsgrad</th>
            <th scope="col" className={styles.center}>Aktiv</th>
            <th scope="col"><span className={styles.srOnly}>Redigér</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const selected = selectedRows.includes(row);
            const isExpanded = expanded === row.questionId && editing !== row.questionId;
            const rowBusy = selectionDisabled || stepping.includes(row.questionId);
            const detailsId = `question-details-${row.questionId}`;
            return (
              <Fragment key={row.questionId}>
                <tr className={selected ? styles.selectedRow : undefined}>
                  <td><input type="checkbox" aria-label={`Markér spørgsmål ${row.questionId}`} checked={selected}
                    disabled={selectionDisabled} onChange={event => onSelectRow(row.questionId, event.target.checked)} /></td>
                  <td>
                    <button type="button" className={styles.questionToggle}
                      aria-label={`${isExpanded ? "Skjul" : "Vis"} svar for spørgsmål ${row.questionId}: ${row.question}`}
                      aria-expanded={isExpanded} aria-controls={isExpanded ? detailsId : undefined}
                      disabled={editing === row.questionId} onClick={() => onExpand(row.questionId)}>
                      <BankIcon name={isExpanded ? "down" : "right"} />
                      <span className={styles.questionContent}>
                        <strong>{row.question}</strong>
                        <span className={styles.correctAnswer}><BankIcon name="check" /><span>{row.correctAnswer}</span>
                          {row.imagePath && <span className={styles.imageIndicator} title="Med billede"><BankIcon name="image" /><span className={styles.srOnly}>Med billede</span></span>}
                        </span>
                      </span>
                    </button>
                  </td>
                  <td>{row.category}</td>
                  <td className={styles.difficultyCell}><DifficultyButtons bank difficulty={row.difficulty}
                    disabled={selectionDisabled || editing === row.questionId} onStep={direction => onStep(row, direction)} /></td>
                  <td className={styles.center}>
                    <button type="button" role="switch" aria-checked={row.active} className={styles.switch}
                      aria-label={`Aktiv status for spørgsmål ${row.questionId}`} title={row.active ? "Deaktivér" : "Genaktivér"}
                      disabled={rowBusy} onClick={() => onToggleActive(row)}>
                      <span aria-hidden="true" />
                    </button>
                  </td>
                  <td className={styles.center}><button type="button" className={styles.editButton}
                    aria-label={`${editing === row.questionId ? "Luk redigering af" : "Redigér"} spørgsmål ${row.questionId}`}
                    aria-expanded={editing === row.questionId} title={editing === row.questionId ? "Luk redigering" : "Redigér"}
                    disabled={rowBusy} onClick={() => onEdit(row.questionId)}>
                    <BankIcon name="edit" />
                  </button></td>
                </tr>
                {isExpanded && <tr id={detailsId}><td colSpan={6}><QuestionDetails row={row} /></td></tr>}
                {editing === row.questionId && <tr><td colSpan={6} className={styles.editorCell}>{renderEditor(row)}</td></tr>}
              </Fragment>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={6} className={styles.empty}>{loading ? "Indlæser spørgsmål …" : "Ingen spørgsmål matcher dine filtre."}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function QuestionBankPagination({ page, lastPage, pageSize, matches, disabled, onPageChange, onPageSizeChange,
  pageSizes = [25, 50, 100], ariaLabel = "Sider i spørgsmålsbanken", className = "", showAllPagesUpTo = 0,
  itemLabel = "spørgsmål", pageSizeLabel = "Spørgsmål pr. side" }) {
  const nearby = page === 1 ? [1, 2, 3] : page === lastPage ? [page - 2, page - 1, page] : [page - 1, page, page + 1];
  const pages = lastPage <= showAllPagesUpTo ? Array.from({ length: lastPage }, (_, index) => index + 1)
    : [...new Set([1, ...nearby, lastPage])].filter(number => number >= 1 && number <= lastPage).sort((a, b) => a - b);
  const first = matches ? Math.min((page - 1) * Number(pageSize) + 1, matches) : 0;
  const last = Math.min(page * Number(pageSize), matches);

  return (
    <nav className={`${styles.pagination}${className ? " " + className : ""}`} aria-label={ariaLabel}>
      <span>{matches ? `${first}–${last}` : "0"} af {matches} {itemLabel}</span>
      <div className={styles.pageControls}>
        {pageSizes.length > 0 && <label><span className={styles.srOnly}>{pageSizeLabel}</span>
          <select value={pageSize} disabled={disabled} onChange={event => onPageSizeChange(event.target.value)}>
            {pageSizes.map(size => <option key={size} value={size}>{size} pr. side</option>)}
          </select>
        </label>}
        <button type="button" className={styles.pageButton} aria-label="Forrige side" disabled={disabled || page === 1}
          onClick={() => onPageChange(page - 1)}><BankIcon name="left" /></button>
        {pages.map((number, index) => (
          <Fragment key={number}>
            {index > 0 && number - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
            <button type="button" className={styles.pageButton} aria-label={`Side ${number}`} aria-current={page === number ? "page" : undefined}
              disabled={disabled || page === number} onClick={() => onPageChange(number)}>{number}</button>
          </Fragment>
        ))}
        <button type="button" className={styles.pageButton} aria-label="Næste side" disabled={disabled || page >= lastPage}
          onClick={() => onPageChange(page + 1)}><BankIcon name="right" /></button>
      </div>
    </nav>
  );
}
