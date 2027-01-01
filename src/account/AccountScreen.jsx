import { useState } from "react";
import { Navigate } from "react-router";
import { postAuth } from "./auth";
import BackButton from "../components/BackButton";
import DisplayNameField from "../player/DisplayNameField";
import Button from "../components/Button";
import { theme } from "../theme";
import screen from "../styles/Screen.module.css";

function AccountScreen({ user, onLogin, register = false }) {
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="../spil" replace />;

  async function submitCredentials(event) {
    event.preventDefault();
    if (submitting) return;
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    setSubmitting(true);

    const { status, data } = await postAuth(register ? "register" : "login", credentials);
    if (status === 200 || status === 201) {
      onLogin(data);
    } else if (status >= 500) {
      setError(register ? "Kontoen kunne ikke oprettes lige nu. Prøv igen senere."
        : "Login er midlertidigt utilgængeligt. Prøv igen senere.");
    } else {
      setError(data?.title ?? data?.msg ?? "Kunne ikke gennemføre handlingen. Prøv igen.");
    }
    setSubmitting(false);
  }

  return (
    <>
      <BackButton to=".." />
      <main className={`${theme.surface} ${theme.panel}`}>
      <form className={screen.form} onSubmit={submitCredentials}>
        <h2>{register ? "Opret bruger" : "Log ind"}</h2>

        <label htmlFor="email">E-mailadresse</label>
        <input id="email" name="email" type="email" autoComplete="email" required />

        {register && <DisplayNameField disabled={submitting} />}

        <label htmlFor="password">Adgangskode</label>
        <input id="password" name="password" type="password"
          autoComplete={register ? "new-password" : "current-password"} required />

        {register && <>
          <label htmlFor="password-confirmation">Gentag adgangskode</label>
          <input id="password-confirmation" name="passwordConfirmation" type="password"
            autoComplete="new-password" required />
        </>}

        {error && <p className={screen.error} role="alert">{error}</p>}
        <Button type="submit" disabled={submitting}>{register ? "Opret bruger" : "Log ind"}</Button>
      </form>
      </main>
    </>
  );
}

export default AccountScreen;
