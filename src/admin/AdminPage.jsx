
import { useCallback, useEffect, useState } from "react";
import { matchPath, Outlet, useLocation } from "react-router";
import { API_URL } from "../backendConfig";
import { expiresSoon } from "../account/auth";
import AdminLayout from "./AdminLayout";

export default function AdminPage({ session, renewSession }) {
  const { token, user } = session;
  const { pathname } = useLocation();
  const isCategoriesPage = matchPath({ path: "/administration/kategorier", end: true }, pathname);
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState("");

  const request = useCallback(async (endpoint, method = "GET", data, timeout = 45_000) => {
    const file = data instanceof Blob;
    async function send(accessToken) {
      return fetch(API_URL + "/admin/" + endpoint, {
        method,
        headers: {
          Accept: "application/json, image/*",
          Authorization: "Bearer " + accessToken,
          ...(data !== undefined && { "Content-Type": file ? data.type : "application/json" }),
        },
        body: file || typeof data === "string" ? data : JSON.stringify(data),
        signal: AbortSignal.timeout(timeout),
      });
    }

    try {
      let response = expiresSoon(token) ? null : await send(token);
      if (!response || response.status === 401) {
        const renewed = await renewSession(user.id);
        if (renewed.status !== 200 || renewed.data.user.role !== "ADMIN") {
          throw new Error("Log ind igen med en administratorkonto.");
        }
        response = await send(renewed.data.token);
      }
      if (response.ok && response.headers.get("Content-Type")?.startsWith("image/")) return response.blob();
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const messages = {
          401: "Log ind igen med en administratorkonto.",
          403: "Handlingen kræver en administratorkonto.",
          404: "Det ønskede indhold findes ikke.",
          413: "Filen eller forespørgslen overskrider uploadgrænsen.",
          500: "Der opstod en uventet serverfejl. Prøv igen senere.",
        };
        const detail = [409, 503].includes(response.status) ? result?.title : response.status === 400 ? result?.msg : null;
        throw Object.assign(new Error(detail || messages[response.status] || "Handlingen kunne ikke gennemføres. Kontrollér værdierne, og prøv igen."), {
          status: response.status, code: result?.details?.code,
        });
      }
      return result;
    } catch (error) {
      if (error instanceof TypeError || error.name === "TimeoutError") {
        throw new Error("Serveren kunne ikke nås. Kontrollér resultatet, før du prøver igen.", { cause: error });
      }
      throw error;
    }
  }, [token, user.id, renewSession]);

  useEffect(() => {
    let current = true;
    request("categories").then(
      result => { if (current) { setCategories(result); setCategoryError(""); } },
      error => { if (current) setCategoryError(error.message); },
    );
    return () => { current = false; };
  }, [request]);

  async function addCategory(name) {
    const category = await request("categories", "POST", { name });
    updateCategory(category);
    return category;
  }

  function updateCategory(category) {
    setCategories(current => [...current.filter(item => item.id !== category.id), category]
      .sort((a, b) => a.name.localeCompare(b.name, "da")));
  }

  function removeCategory(id) {
    setCategories(current => current.filter(category => category.id !== id));
  }

  return (
    <AdminLayout user={user}>
      {categoryError && !isCategoriesPage && <p role="alert">{categoryError}</p>}
      <Outlet context={{ categories, request, addCategory, updateCategory, removeCategory }} />
    </AdminLayout>
  );
}
