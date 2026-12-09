import { useState, useEffect } from "react";
import { API_URL } from "../backendConfig";

function StartScreen({
  onStart,
  onCreateRoom,
  onJoinRoom,
  onShowRegister,
  onShowLogin,
  onVerifyToken,
  onLogout,
  user,
  error,
}) {
  const [username, setUsername] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [roomCode, setRoomCode] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/categories`)
      .then((response) => response.json())
      .then(setCategories)
      .catch(console.error);
  }, []);

  function handleSubmit(event) {
    event.preventDefault();

    onStart({
      username,
      numberOfQuestions,
      difficulty: difficulty || null,
      categoryId: categoryId ? Number(categoryId) : null,
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Start en quiz</h2>

      {user ? (
        <p>Logget på som: {user.username}</p>
      ) : (
        <p>Du spiller som gæst</p>
      )}

      <label htmlFor="username">Dit navn</label>
      <input
        id="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />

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

      {error && <p style={{ color: "salmon" }}>{error}</p>}
      <button type="submit">Start quiz</button>

      <button
        type="button"
        onClick={() =>
          onCreateRoom({
            username,
            numberOfQuestions,
            difficulty: difficulty || null,
            categoryId: categoryId ? Number(categoryId) : null,
          })
        }
      >
        Opret multiplayer
      </button>

      <hr />

      <label htmlFor="room-code">Rumkode</label>
      <input
        id="room-code"
        value={roomCode}
        onChange={(e) => setRoomCode(e.target.value)}
      />

      <button
        type="button"
        disabled={!username.trim() || !roomCode.trim()}
        onClick={() => onJoinRoom(username, roomCode)}
      >
        Deltag i multiplayer
      </button>

      <button type="button" onClick={onShowRegister}>
        Opret bruger
      </button>

      <button type="button" onClick={onShowLogin}>
        Log på
      </button>

      {user && (
        <button type="button" onClick={onVerifyToken}>
          Test JWT
        </button>
      )}

      {user && (
        <button type="button" onClick={onLogout}>
          Log af
        </button>
      )}
    </form>
  );
}

export default StartScreen;
