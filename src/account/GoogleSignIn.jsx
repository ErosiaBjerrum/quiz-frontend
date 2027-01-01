import { useEffect, useRef, useState } from "react";
import { postAuth } from "./auth";
import { loadGoogleIdentity } from "./googleIdentity";
import DisplayNameField from "../player/DisplayNameField";
import screen from "../styles/Screen.module.css";
import Button from "../components/Button";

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
    const container = target.parentElement;
    let active = true;
    let submitting = false;
    let readyTimer;
    target.inert = true;

    function revealButton(event) {
      if (event.target.tagName !== "IFRAME") return;
      clearTimeout(readyTimer);
      readyTimer = setTimeout(() => {
        if (!active) return;
        target.inert = false;
        container.classList.add(screen.googleButtonReady);
      }, 120);
    }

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
        // Google can show a temporary button before its iframe has finished loading.
        target.addEventListener("load", revealButton, true);
        readyTimer = setTimeout(() => {
          if (active) setFeedback({ restart: true, message: unavailable });
        }, 10_000);
        google.renderButton(target, {
          type: "standard", theme: "outline", size: "medium", shape: "rectangular",
          text: "signin_with", locale: "da", logo_alignment: "left",
          width: Math.min(400, Math.floor(target.clientWidth)),
        });
      } catch {
        if (active) setFeedback({ restart: true, message: unavailable });
      }
    }

    renderButton();
    return () => {
      active = false;
      clearTimeout(readyTimer);
      target.removeEventListener("load", revealButton, true);
      container.classList.remove(screen.googleButtonReady);
      target.inert = true;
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
            <Button type="submit" disabled={saving}>Fortsæt med Google</Button>
          </form>
        : !restart && (
          <div className={screen.googleButton}>
            <div ref={button} className={screen.googleButtonContent} inert />
          </div>
        )}
      {feedback && <p className={screen.error} role="alert">{feedback.message}</p>}
      {restart && <Button variant="secondary" onClick={() => setFeedback(null)}>
        Prøv Google-login igen
      </Button>}
    </>
  );
}
