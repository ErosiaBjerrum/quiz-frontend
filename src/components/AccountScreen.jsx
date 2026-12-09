import { useState } from "react";
import { Link, Navigate } from "react-router";
import { API_URL } from "../backendConfig";
import styles from "../pages/Navigation.module.css";
import LoginScreen from "./LoginScreen";
import RegisterScreen from "./RegisterScreen";

function AccountScreen({ user, onLogin, register = false }) {
  const [error, setError] = useState(null);
  const [registered, setRegistered] = useState(false);

  if (user) {
    return <Navigate to="../spil" replace />;
  }
  if (registered) {
    return <Navigate to="../log-ind" replace />;
  }

  async function submitCredentials(credentials) {
    setError(null);
    const endpoint = register ? "register" : "login";

    try {
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        setError(register ? (await response.json()).msg : await response.text());
      } else if (register) {
        setRegistered(true);
      } else {
        const { id, username, token } = await response.json();
        onLogin({ id, username, token });
      }
    } catch {
      setError("Kunne ikke kommunikere med serveren.");
    }
  }

  return (
    <main>
      {register
        ? <RegisterScreen onRegister={submitCredentials} error={error} />
        : <LoginScreen onLogin={submitCredentials} error={error} />}
      <Link className={styles.back} to="..">Tilbage til brugervalg</Link>
    </main>
  );
}

export default AccountScreen;
