import { useLocation, useOutletContext } from "react-router";
import { QuestionEditor } from "./questions/QuestionTable";
import QuestionBank from "./questions/QuestionBank";
import QuestionImport from "./question-import/QuestionImport";
import Overview from "./overview/Overview";
import CategoryManagement from "./categories/CategoryManagement";

export function AdminOverview() {
  const { request } = useOutletContext();
  return <Overview request={request} />;
}

export function AdminCreateQuestion() {
  const { categories, request } = useOutletContext();
  return <QuestionEditor categories={categories} onSave={draft => request("questions", "POST", draft)} create />;
}

export function AdminQuestionBank() {
  const { categories, request } = useOutletContext();
  const { search } = useLocation();
  return <QuestionBank key={search} categories={categories} request={request} initialSearch={search} />;
}

export function AdminQuestionImport() {
  const { categories, request, addCategory } = useOutletContext();
  return <QuestionImport categories={categories} request={request} addCategory={addCategory} />;
}

export function AdminCategories() {
  const { request, updateCategory, removeCategory } = useOutletContext();
  return <CategoryManagement request={request} onSaved={updateCategory} onDeleted={removeCategory} />;
}
