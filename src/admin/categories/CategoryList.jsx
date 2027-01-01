import { useState } from "react";
import { getCategoryIcon } from "../../theme/categoryIcons";
import { BankIcon, QuestionBankPagination } from "../questions/QuestionBankTable";
import { matchingCategories } from "./categoryData";
import styles from "./CategoryManagement.module.css";

const pageSize = 8;

export default function CategoryList({ categories, loading, busy, selectedId, onEdit, onToggleActive, statusFeedback }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [order, setOrder] = useState("name-asc");
  const [page, setPage] = useState(1);
  const matching = matchingCategories(categories, search, status, order);
  const lastPage = Math.max(1, Math.ceil(matching.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const visible = matching.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const sortDirection = order.endsWith("asc") ? "ascending" : "descending";
  const sortByName = order.startsWith("name");

  function sort(nextOrder) {
    setOrder(nextOrder);
    setPage(1);
  }

  return (
    <section className={styles.listPanel} aria-label="Kategorioversigt">
      <div className={styles.filters}>
        <label className={styles.search}><BankIcon name="search" /><input type="search" aria-label="Søg i kategorier" placeholder="Søg i kategorier" value={search}
          onChange={event => { setSearch(event.target.value); setPage(1); }} /></label>
        <div className={styles.statusTabs} role="group" aria-label="Filtrér kategoristatus">
          {[["all", "Alle"], ["active", "Aktive"], ["inactive", "Inaktive"]].map(([value, label]) => (
            <button type="button" key={value} aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{label}</button>
          ))}
        </div>
      </div>
      {statusFeedback?.error && <p className={styles.error} role="alert">{statusFeedback.error}</p>}
      <div className={styles.tableScroll} role="region" aria-label="Kategorier" tabIndex={0}>
        <table className={styles.categoryTable}>
          <thead><tr>
            <th scope="col" aria-sort={sortByName ? sortDirection : "none"}><button type="button" className={styles.sortButton} aria-label="Sortér efter kategori" onClick={() => sort(order === "name-asc" ? "name-desc" : "name-asc")}>
              Kategori{sortByName && <span aria-hidden="true">{order === "name-asc" ? "↑" : "↓"}</span>}
            </button></th>
            <th scope="col" aria-sort={!sortByName ? sortDirection : "none"}><button type="button" className={styles.sortButton} aria-label="Sortér efter antal spørgsmål" onClick={() => sort(order === "count-desc" ? "count-asc" : "count-desc")}>
              Spørgsmål{!sortByName && <span aria-hidden="true">{order === "count-asc" ? "↑" : "↓"}</span>}
            </button></th>
            <th scope="col">Status</th><th scope="col"><span className={styles.srOnly}>Redigér</span></th></tr></thead>
          <tbody>
            {visible.map(category => <tr key={category.id} data-selected={category.id === selectedId}>
              <th scope="row"><button type="button" className={styles.categoryName} onClick={() => onEdit(category)} disabled={busy}>
                <img src={getCategoryIcon(category.name, category.iconKey)} alt="" /><span>{category.name}</span>
              </button></th>
              <td className={styles.questionCount}>{category.questionCount.toLocaleString("da-DK")}</td>
              <td><div className={styles.rowStatus}>
                <span className={styles.status} data-active={category.active}><i />{category.active ? "Aktiv" : "Inaktiv"}</span>
                <button type="button" className={styles.activeToggle} role="switch" aria-label={`Aktiv kategori: ${category.name}`}
                  aria-checked={category.active} disabled={busy} onClick={() => onToggleActive(category)}><span aria-hidden="true" /></button>
              </div></td>
              <td><button type="button" className={styles.editButton} aria-label={`Redigér ${category.name}`} title={`Redigér ${category.name}`}
                aria-pressed={category.id === selectedId} disabled={busy} onClick={() => onEdit(category)}><BankIcon name="edit" /></button></td>
            </tr>)}
            {visible.length === 0 && <tr><td colSpan={4} className={styles.empty}>{loading ? "Indlæser kategorier …" : "Ingen kategorier matcher dine filtre."}</td></tr>}
          </tbody>
        </table>
      </div>
      <span className={styles.srOnly} role="status">{statusFeedback?.message}</span>
      <QuestionBankPagination page={currentPage} lastPage={lastPage} pageSize={pageSize} matches={matching.length}
        disabled={loading} onPageChange={setPage}
        pageSizes={[]} ariaLabel="Sider i kategorioversigten" itemLabel="kategorier" className={styles.pagination} showAllPagesUpTo={5} />
    </section>
  );
}
