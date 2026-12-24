export const emptyCategory = { id: null, name: "", iconKey: "default", active: true };

export async function loadCategoryManagement(request) {
  try {
    return await Promise.all([request("categories/overview"), request("category-icons")]);
  } catch (reason) {
    throw new Error(reason.status === 404
      ? "Den tilsluttede backend mangler kategoriadministrationen. Genstart backenden med den nyeste kode, og prøv igen."
      : `Kategoriadministrationen kunne ikke indlæses. ${reason.message}`, { cause: reason });
  }
}

const nameKey = name => name.trim().toLocaleLowerCase("da-DK");

export function categoryNameError(name, categories, id) {
  if (!name.trim()) return "Angiv et kategorinavn.";
  if (name.trim().length > 100) return "Kategorinavnet må højst have 100 tegn.";
  if (categories.some(category => category.id !== id && nameKey(category.name) === nameKey(name))) {
    return "Der findes allerede en kategori med dette navn.";
  }
  return "";
}

export function matchingCategories(categories, search, status, order) {
  const query = nameKey(search);
  const nameOrder = (a, b) => a.name.localeCompare(b.name, "da");
  const matching = categories.filter(category => nameKey(category.name).includes(query)
    && (status === "all" || category.active === (status === "active")));
  return matching.sort((a, b) => {
    if (order === "name-desc") return nameOrder(b, a);
    if (order === "count-desc") return b.questionCount - a.questionCount || nameOrder(a, b);
    if (order === "count-asc") return a.questionCount - b.questionCount || nameOrder(a, b);
    return nameOrder(a, b);
  });
}

export function categoryBankLink(id) {
  return "/administration/spoergsmaalsbank?" + new URLSearchParams({ categoryId: id });
}
