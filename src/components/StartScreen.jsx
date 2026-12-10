import { useState, useEffect } from "react";
import { Link } from "react-router";
import { API_URL } from "../backendConfig";
import styles from "../pages/Navigation.module.css";
import screen from "./Screen.module.css";

function StartScreen({
  action,
  onStart,
  onCreateRoom,
  onJoinRoom,
  onVerifyToken,
  onLogout,
  user,
  error,
}) {
  const [guestName, setGuestName] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const isCreating = action === "opret";
  const username = user?.username ?? guestName;

  useEffect(() => {
    if (!isCreating) return;

    fetch(`${API_URL}/categories`)
      .then((response) => response.json())
      .then(setCategories)
      .catch(console.error);
  }, [isCreating]);

  function handleSubmit(event) {
    event.preventDefault();

    if (!isCreating) {
      onJoinRoom(username, roomCode);
      return;
    }

    const settings = {
      username,
      numberOfQuestions,
      difficulty: difficulty || null,
      categoryId: categoryId ? Number(categoryId) : null,
    };

    if (event.nativeEvent.submitter?.value === "multiplayer") {
      onCreateRoom(settings);
    } else {
      onStart(settings);
    }
  }

  return (
    <form className={screen.form} onSubmit={handleSubmit}>
      <h2>{isCreating ? "Start en quiz" : "Deltag i quiz"}</h2>

      {user ? (
        <p className={screen.signedIn}>Logget på som: {user.username}</p>
      ) : (
        <>
          <label htmlFor="username">Dit navn</label>
          <input
            id="username"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            required
          />
        </>
      )}

      {isCreating ? (
        <div className={screen.fields}>
          <div className={screen.field}>
            <label htmlFor="question-count">Antal spørgsmål</label>
            <select
              id="question-count"
              value={numberOfQuestions}
              onChange={(e) => setNumberOfQuestions(Number(e.target.value))}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={20}>20</option>
            </select>
          </div>
          <div className={screen.field}>
            <label htmlFor="difficulty">Sværhedsgrad</label>
            <select
              id="difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="">Blandet</option>
              <option value="EASY">Let</option>
              <option value="MEDIUM">Middel</option>
              <option value="HARD">Svær</option>
            </select>
          </div>
          <div className={screen.field}>
            <label htmlFor="category">Kategori</label>
            <select
              id="category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Alle kategorier</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <>
          <label htmlFor="room-code">Rumkode</label>
          <input
            id="room-code"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            required
          />
        </>
      )}

      {error && <p className={screen.error} role="alert">{error}</p>}

      {isCreating ? (
        <div className={`${screen.buttons} ${screen.compactActions}`}>
          <button type="submit" disabled={!username.trim()}>Start quiz</button>
          <button className={screen.secondary} type="submit" value="multiplayer" disabled={!username.trim()}>
            Opret multiplayer
          </button>
        </div>
      ) : (
        <button type="submit" disabled={!username.trim() || !roomCode.trim()}>
          Deltag i multiplayer
        </button>
      )}

      {user && (
        <div className={screen.buttons}>
          <button className={screen.secondary} type="button" onClick={onVerifyToken}>Test JWT</button>
          <button className={screen.secondary} type="button" onClick={onLogout}>Log af</button>
        </div>
      )}

      <Link className={styles.back} to={user ? "/" : ".."}>
        {user ? "Tilbage til forsiden" : "Tilbage til brugervalg"}
      </Link>
    </form>
  );
}

export default StartScreen;
