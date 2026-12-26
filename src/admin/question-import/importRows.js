export const maxImportMiB = 64;

export function mergePreviewRows(result, previous = []) {
  return result.map(row => {
    const excluded = previous[row.index]?.excluded ?? false;
    return { ...row, excluded, selected: row.status === "valid" && !excluded };
  });
}

export function countImportStatuses(rows) {
  return {
    all: rows.length,
    withImage: rows.filter(row => row.thumbnail).length,
    valid: rows.filter(row => row.status === "valid").length,
    duplicate: rows.filter(row => row.status === "duplicate").length,
    invalid: rows.filter(row => row.status === "invalid").length,
  };
}

export function selectedImportRows(rows) {
  return rows.filter(row => row.status === "valid" && row.selected);
}

export function importPage(rows, status, page, pageSize) {
  const filtered = rows.filter(row => !status || row.status === status);
  const size = Number(pageSize);
  const lastPage = Math.max(1, Math.ceil(filtered.length / size));
  const currentPage = Math.max(1, Math.min(page, lastPage));
  return {
    rows: filtered.slice((currentPage - 1) * size, currentPage * size),
    matches: filtered.length,
    page: currentPage,
    lastPage,
  };
}
