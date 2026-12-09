import { useState } from "react";
import screen from "./Screen.module.css";

function RegisterScreen({ onRegister, error }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    onRegister({ username, password });
  }

  return (
    <form className={screen.form} onSubmit={handleSubmit}>
      <h2>Opret bruger</h2>

      <label htmlFor="register-username">Brugernavn</label>
      <input
        id="register-username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />

      <label htmlFor="register-password">Adgangskode</label>
      <input
        id="register-password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />

      {error && <p className={screen.error} role="alert">{error}</p>}

      <button type="submit">Opret bruger</button>
    </form>
  );
}

export default RegisterScreen;
