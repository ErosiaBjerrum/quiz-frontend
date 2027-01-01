import { Fragment, useEffect, useState } from "react";
import { difficulties } from "../../quiz/quizSettings";
import { QuestionBankPagination } from "../questions/QuestionBankTable";
import { DifficultyButtons } from "../questions/QuestionTable";
import AdminActionIcon from "../AdminActionIcon";
import styles from "./ImportPreview.module.css";

const statusFilters = [
  { value: "", key: "all", label: "Alle" },
  { value: "valid", key: "valid", label: "Klar", icon: "checkCircle" },
  { value: "duplicate", key: "duplicate", label: "Dubletter", icon: "duplicate" },
  { value: "invalid", key: "invalid", label: "Fejl", icon: "error" },
];

const statusBadges = {
  valid: { label: "Klar", icon: "checkCircle" },
  duplicate: { label: "Dublet", icon: "duplicate" },
  invalid: { label: "Fejl", icon: "error" },
  excluded: { label: "Fravalgt", icon: "close" },
};

const asText = value => typeof value === "string" ? value.trim() : "";
const difficultyValue = row => typeof row.draft?.difficulty === "string" ? row.draft.difficulty : "";

function ImportStatus({ row }) {
  const status = row.status === "valid" && !row.selected ? "excluded" : row.status;
  const badge = statusBadges[status] ?? statusBadges.invalid;
  return (
    <span className={styles.badge} data-status={status} title={asText(row.message) || undefined}>
      <AdminActionIcon name={badge.icon} />{badge.label}
    </span>
  );
}

function ImportDifficulty({ value }) {
  const level = difficulties.find(difficulty => difficulty.value === value);
  return (
    <span className={styles.difficulty} data-difficulty={level?.value}>
      <span className={styles.difficultyDot} aria-hidden="true" />{level?.label ?? "Ukendt"}
    </span>
  );
}

function ExpandedImage({ request, importId, imageRef }) {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let active = true;
    let url;
    request(`questions/import/${importId}/images/${imageRef}`)
      .then(blob => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setPreview({ url });
      })
      .catch(error => {
        if (active) setPreview({ error: error.status ? error.message : "Billedet kunne ikke hentes. Luk og åbn spørgsmålet igen." });
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [request, importId, imageRef]);

  if (!preview) return <span role="status">Henter billede …</span>;
  if (preview.error) return <span className={styles.rowError} role="alert">{preview.error}</span>;
  return <img className={styles.questionImage} src={preview.url} alt="Billede til spørgsmålet"
    onError={() => setPreview({ error: "Billedet kunne ikke vises." })} />;
}

function QuestionDetails({ row, busy, onSelectRow, onStep, onEdit, request, importId }) {
  const correct = asText(row.draft?.correctAnswer);
  const incorrect = Array.isArray(row.draft?.incorrectAnswers) ? row.draft.incorrectAnswers : [];
  const imageRef = row.draft?.image?.ref;

  return (
    <div className={styles.details}>
      <div className={styles.detailContent}>
        <div>
          <h3>Svarmuligheder <span>· Spørgsmål {row.questionId}</span></h3>
          <ul className={styles.answers}>
            <li className={correct ? styles.correctAnswer : styles.missingAnswer}>
              <AdminActionIcon name={correct ? "check" : "error"} />
              <span>{correct || "Mangler korrekt svar"}</span>
              {correct && <strong>Korrekt</strong>}
            </li>
            {incorrect.map((answer, index) => <li key={index}><span>{asText(answer) || "Mangler svar"}</span></li>)}
            {incorrect.length === 0 && <li className={styles.missingAnswer}>Mangler forkerte svar</li>}
          </ul>
        </div>
        {imageRef && <ExpandedImage key={imageRef} request={request} importId={importId} imageRef={imageRef} />}
      </div>
      {row.status === "duplicate" && asText(row.message) && (
        <p className={styles.duplicateMessage}><AdminActionIcon name="duplicate" />{row.message}</p>
      )}
      <div className={styles.detailActions}>
        {row.status === "valid" && (
          <label className={styles.selectRow}>
            <input type="checkbox" aria-label={`Medtag spørgsmål ${row.questionId} i import`} checked={row.selected}
              disabled={busy} onChange={event => onSelectRow(row.index, event.target.checked)} />Medtag i import
          </label>
        )}
        <div className={styles.editActions}>
          <div className={styles.detailDifficulty}>
            <DifficultyButtons bank difficulty={difficultyValue(row)} disabled={busy}
              onStep={direction => onStep(row, direction)} />
          </div>
          <button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => onEdit(row.index)}>
            <AdminActionIcon name="edit" />Redigér
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ImportPreview({ rows, counts, status, onStatusChange, busy, expanded, editing, onExpand, onEdit,
  onSelectRow, onStep, renderEditor, page, lastPage, pageSize, matches, onPageChange, onPageSizeChange,
  selectedCount, onSelectAll, onClearSelection, onRevalidate, request, importId }) {
  const actionsDisabled = busy || editing !== null;

  return (
    <section className={styles.previewCard} aria-label="Forhåndsvisning" aria-busy={busy}>
      <div className={styles.header}>
        <h2><AdminActionIcon name="preview" className={styles.headingIcon} />Forhåndsvisning</h2>
        <span className={styles.imageCount}><AdminActionIcon name="image" />{counts.withImage} med billede</span>
        <div className={styles.statusTabs} role="group" aria-label="Valideringsstatus">
          {statusFilters.map(filter => (
            <button type="button" key={filter.key} data-status={filter.value} aria-pressed={status === filter.value}
              disabled={busy} onClick={() => onStatusChange(filter.value)}>
              {filter.icon && <AdminActionIcon name={filter.icon} />}{filter.label} {counts[filter.key]}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableScroll} role="region" aria-label="Forhåndsvisning af spørgsmål" tabIndex={0}>
        <table className={styles.table}>
          <colgroup><col /><col className={styles.categoryCol} /><col className={styles.difficultyCol} /><col className={styles.statusCol} /></colgroup>
          <thead><tr><th scope="col">Spørgsmål</th><th scope="col">Kategori</th><th scope="col">Sværhedsgrad</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {rows.map(row => {
              const isEditing = editing === row.index;
              const isExpanded = expanded === row.index || isEditing;
              const question = asText(row.draft?.question) || `Række ${row.questionId} – spørgsmål mangler`;
              const detailsId = `import-question-${row.questionId}`;
              const error = row.status === "invalid" ? asText(row.message) : "";
              return (
                <Fragment key={row.index}>
                  <tr data-expanded={isExpanded}>
                    <td>
                      <button type="button" className={styles.questionToggle}
                        aria-label={`${isExpanded ? "Skjul" : "Vis"} svar${row.thumbnail ? " og billede" : ""} for spørgsmål ${row.questionId}: ${question}`}
                        aria-expanded={isExpanded} aria-controls={isExpanded ? detailsId : undefined}
                        aria-describedby={error ? `${detailsId}-error` : undefined}
                        disabled={busy || isEditing} onClick={() => onExpand(row.index)}>
                        <AdminActionIcon name={isExpanded ? "down" : "right"} className={styles.chevron} />
                        {row.thumbnail && <img className={styles.thumbnail} src={row.thumbnail} alt="Billede til spørgsmålet" loading="lazy" />}
                        <span className={styles.questionContent}>
                          <strong>{question}</strong>
                          {error && <span id={`${detailsId}-error`} className={styles.rowError}>{error}</span>}
                        </span>
                      </button>
                    </td>
                    <td>{asText(row.category) || "Ukendt"}</td>
                    <td><ImportDifficulty value={difficultyValue(row)} /></td>
                    <td><ImportStatus row={row} /></td>
                  </tr>
                  {isExpanded && (
                    <tr id={detailsId}>
                      <td colSpan={4} className={styles.detailsCell}>
                        {isEditing ? renderEditor(row) : <QuestionDetails row={row} busy={actionsDisabled}
                          request={request} importId={importId}
                          onSelectRow={onSelectRow} onStep={onStep} onEdit={onEdit} />}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={4} className={styles.empty}>Ingen spørgsmål matcher det valgte statusfilter.</td></tr>}
          </tbody>
        </table>
      </div>

      <QuestionBankPagination className={styles.pagination} ariaLabel="Sider i forhåndsvisningen"
        page={page} lastPage={lastPage} pageSize={pageSize} matches={matches} pageSizes={[5, 10, 25, 50, 100]}
        showAllPagesUpTo={5} disabled={busy} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />

      <div className={styles.bulkActions}>
        <span aria-live="polite">{selectedCount} valgt til import</span>
        <div className={styles.bulkButtons}>
          <button type="button" disabled={actionsDisabled || selectedCount === counts.valid} onClick={onSelectAll}>Vælg alle gyldige</button>
          <button type="button" disabled={actionsDisabled || selectedCount === 0} onClick={onClearSelection}>Fravælg alle</button>
          <button type="button" disabled={actionsDisabled || counts.all === 0} onClick={onRevalidate}><AdminActionIcon name="reset" />Kontrollér igen</button>
        </div>
      </div>
    </section>
  );
}
