import { useState } from "react";
import screen from "./Screen.module.css";

function LoginScreen({ onLogin, error }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    onLogin({ username, password });
  }

  return (
    <form className={screen.form} onSubmit={handleSubmit}>
      <h2>Log på</h2>

      <label htmlFor="login-username">Brugernavn</label>
      <input
        id="login-username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />

      <label htmlFor="login-password">Adgangskode</label>
      <input
        id="login-password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />

      {error && <p className={screen.error} role="alert">{error}</p>}

      <button type="submit">Log på</button>
    </form>
  );
}

export default LoginScreen;
