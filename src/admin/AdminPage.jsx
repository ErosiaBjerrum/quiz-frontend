
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { API_URL } from "../backendConfig";
import { expiresSoon } from "../auth";
import { QuestionEditor } from "./QuestionTable";
import QuestionBank from "./QuestionBank";
import QuestionImport from "./QuestionImport";
import styles from "./AdminPage.module.css";

const sections = ["Opret spørgsmål", "Importér spørgsmål", "Spørgsmålsbank"];

export default function AdminPage({ session, renewSession }) {
  const { token, user } = session;
  const [section, setSection] = useState(sections[0]);
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [categoryMessage, setCategoryMessage] = useState("");

  const request = useCallback(async (endpoint, method = "GET", data) => {
    const file = data instanceof Blob;
    async function send(accessToken) {
      return fetch(API_URL + "/admin/" + endpoint, {
        method,
        headers: {
          Accept: "application/json",
          Authorization: "Bearer " + accessToken,
          ...(data !== undefined && { "Content-Type": file ? data.type : "application/json" }),
        },
        body: file || typeof data === "string" ? data : JSON.stringify(data),
        signal: AbortSignal.timeout(45_000),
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
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const messages = {
          401: "Log ind igen med en administratorkonto.",
          403: "Handlingen kræver en administratorkonto.",
          404: "Det ønskede indhold findes ikke.",
          413: "Filen eller forespørgslen overskrider uploadgrænsen.",
          500: "Der opstod en uventet serverfejl. Prøv igen senere.",
        };
        const detail = response.status === 409 ? result?.title : response.status === 400 ? result?.msg : null;
        throw new Error(detail || messages[response.status] || "Handlingen kunne ikke gennemføres. Kontrollér værdierne, og prøv igen.");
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
      result => { if (current) setCategories(result); },
      error => { if (current) setCategoryMessage(error.message); },
    );
    return () => { current = false; };
  }, [request]);

  async function addCategory(name) {
    const category = await request("categories", "POST", { name });
    setCategories(current => [...current, category].sort((a, b) => a.name.localeCompare(b.name, "da")));
    return category;
  }

  async function createCategory(event) {
    event.preventDefault();
    setCategoryMessage("");
    setCategoryBusy(true);
    try {
      await addCategory(categoryName);
      setCategoryName("");
      setCategoryMessage("Kategorien er oprettet.");
    } catch (error) {
      setCategoryMessage(error.message);
    } finally {
      setCategoryBusy(false);
    }
  }

  return (
    <main className={styles.admin} onFocusCapture={event => {
      if (categoryMessage && !event.target.closest("details")) setCategoryMessage("");
    }}>
      <header className={styles.bar}>
        <h1>Administration</h1>
        <Link to="/">Til forsiden</Link>
      </header>
      <nav className={styles.bar} aria-label="Administration">
        {sections.map(label => (
          <button type="button" aria-pressed={section === label} key={label} onClick={() => {
            setSection(label);
            setCategoryMessage("");
          }}>
            {label}
          </button>
        ))}
      </nav>
      <details onToggle={event => { if (!event.currentTarget.open) setCategoryMessage(""); }}>
        <summary>Opret kategori</summary>
        <form className={styles.bar} onSubmit={createCategory}>
          <label>Kategorinavn
            <input value={categoryName} maxLength={100} required disabled={categoryBusy} onChange={event => {
              setCategoryName(event.target.value);
              setCategoryMessage("");
            }} />
          </label>
          <button disabled={categoryBusy}>Opret kategori</button>
        </form>
      </details>
      <p role="status">{categoryMessage}</p>
      {section === sections[0] && (
        <QuestionEditor categories={categories} onSave={draft => request("questions", "POST", draft)}
          create />
      )}
      {section === sections[1] && <QuestionImport categories={categories} request={request} addCategory={addCategory} />}
      {section === sections[2] && <QuestionBank categories={categories} request={request} />}
    </main>
  );
}
