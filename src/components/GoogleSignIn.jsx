import { useEffect, useRef, useState } from "react";
import { postAuth } from "../auth";
import { loadGoogleIdentity } from "../googleIdentity";
import DisplayNameField from "./DisplayNameField";
import screen from "./Screen.module.css";

const unavailable = "Google-login er ikke tilgængeligt lige nu. Du kan stadig spille som gæst eller logge ind med e-mail.";
const messageFrom = ({ status, data }, fallback) => status >= 500 ? fallback : data?.title ?? data?.msg ?? fallback;

export default function GoogleSignIn({ clientId, onLogin }) {
  const button = useRef(null);
  const [registrationId, setRegistrationId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const restart = feedback?.restart ?? false;

  useEffect(() => {
    if (registrationId || restart) return;
    const target = button.current;
    let active = true;
    let submitting = false;

    async function receive({ credential }) {
      if (!active || submitting) return;
      submitting = true;
      const result = await postAuth("google", { credential });
      if (!active) return;
      if (result.status === 200) {
        onLogin(result.data);
      } else if (result.status === 202) {
        setRegistrationId(result.data.registrationId);
      } else {
        setFeedback({ restart: true, message: messageFrom(result, unavailable) });
      }
    }

    async function renderButton() {
      try {
        const google = await loadGoogleIdentity();
        if (!active) return;
        const { status, data } = await postAuth("google/challenge");
        if (!active) return;
        if (status !== 200 || !data?.nonce) throw new Error("Google challenge unavailable");
        google.initialize({ client_id: clientId, ux_mode: "popup", nonce: data.nonce, callback: receive });
        google.renderButton(target, {
          theme: "outline", size: "large", text: "continue_with", locale: "da",
          width: Math.floor(target.clientWidth),
        });
      } catch {
        if (active) setFeedback({ restart: true, message: unavailable });
      }
    }

    renderButton();
    return () => {
      active = false;
      target.replaceChildren();
    };
  }, [clientId, onLogin, registrationId, restart]);

  async function register(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const displayName = form.get("displayName");
    const avatarId = form.get("avatarId");
    setSaving(true);
    setFeedback(null);
    const result = await postAuth("google/register", { registrationId, displayName, avatarId });
    setSaving(false);
    if (result.status === 201) {
      onLogin(result.data);
    } else {
      const restart = result.status === 401 || result.status === 409;
      if (restart) setRegistrationId(null);
      setFeedback({ restart, message: messageFrom(result, "Kontoen kunne ikke oprettes. Prøv igen.") });
    }
  }

  return (
    <>
      {registrationId
        ? <form className={screen.form} onSubmit={register}>
            <h2>Vælg dit visningsnavn</h2>
            <DisplayNameField disabled={saving} />
            <button type="submit" disabled={saving}>Fortsæt med Google</button>
          </form>
        : <div ref={button} />}
      {feedback && <p className={screen.error} role="alert">{feedback.message}</p>}
      {restart && <button type="button" className={screen.secondary} onClick={() => setFeedback(null)}>
        Prøv Google-login igen
      </button>}
    </>
  );
}
