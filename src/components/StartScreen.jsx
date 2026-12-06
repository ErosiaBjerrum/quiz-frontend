import { useState, useEffect } from "react";

function StartScreen({ onStart, error }) {
  const [username, setUsername] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");

  useEffect(() => {
    fetch("https://quizapi.bybjerrum.dk/categories")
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
    </form>
  );
}

export default StartScreen;
