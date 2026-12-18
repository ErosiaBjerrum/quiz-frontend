import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import AvatarPicker from "../components/AvatarPicker";
import dialogStyles from "../components/LeaveQuizButton.module.css";
import screen from "../components/Screen.module.css";
import styles from "./ProfilePage.module.css";
import { isMultiplayerNameValid } from "../components/quizSettings";

const memberDate = new Intl.DateTimeFormat("da-DK", { dateStyle: "long", timeZone: "Europe/Copenhagen" });
function ProfileIcon({ type }) {
  const paths = {
    mail: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="m3 7 9 7 9-7" /></>,
    calendar: <><rect x="2" y="4" width="20" height="18" rx="2" /><path d="M7 2v4m10-4v4M2 9h20M7 13h.1m4.9 0h.1m4.9 0h.1M7 17h.1m4.9 0h.1m4.9 0h.1" /></>,
    logout: <><path d="M14 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1M10 12h12m-5-5 5 5-5 5" /></>,
    trash: <><path d="M3 6h18M9 6V3h6v3M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14M10 10v8m4-8v8" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

function ProfilePage({ user, onChangeProfile, onLogout }) {
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarId, setAvatarId] = useState(user.avatarId ?? null);
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState(0);
  const [editing, setEditing] = useState(false);
  const nameInput = useRef(null);
  const [errors, setErrors] = useState({});
  const confirmed = useRef({ displayName: user.displayName, avatarId: user.avatarId ?? null });
  const latest = useRef({});
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    if (editing) {
      nameInput.current.focus();
      nameInput.current.select();
    }
  }, [editing]);

  function setError(field, message) {
    setErrors(previous => ({ ...previous, [field]: message }));
  }

  function saveField(field, value) {
    const previous = latest.current[field];
    if ((previous ? previous.value : confirmed.current[field]) === value) return;
    const edit = { value };
    latest.current[field] = edit;
    setSaving(count => count + 1);
    setError(field, null);
    // Serialize writes so older responses cannot replace a newer profile in App.
    saveQueue.current = saveQueue.current.then(async () => {
      let failure = "Ændringen kunne ikke gemmes. Prøv igen.";
      try {
        if (latest.current[field] !== edit || confirmed.current[field] === value) return;
        const result = await onChangeProfile("PATCH", { [field]: value });
        if (result.status !== 200) {
          failure = result.data?.title ?? result.data?.msg ?? failure;
          throw new Error(failure);
        }
        confirmed.current = { displayName: result.data.displayName, avatarId: result.data.avatarId ?? null };
        if (field === "displayName") {
          setDisplayName(current => current === value ? result.data.displayName : current);
        }
      } catch {
        if (latest.current[field] === edit) {
          setError(field, failure);
          if (field === "avatarId") setAvatarId(confirmed.current.avatarId);
        }
      } finally {
        if (latest.current[field] === edit) delete latest.current[field];
        setSaving(count => count - 1);
      }
    });
  }

  function saveName(value) {
    const name = value.trim();
    if (!isMultiplayerNameValid(name)) {
      setError("displayName", "Visningsnavnet skal være mellem 1 og 15 tegn.");
      return;
    }
    setDisplayName(name);
    setEditing(false);
    setError("displayName", null);
    saveField("displayName", name);
  }

  function saveAvatar(id) {
    setAvatarId(id);
    saveField("avatarId", id);
  }

  async function perform(action, error, success) {
    setPending(true);
    setError("action", null);
    const result = await action();
    setPending(false);
    if (result === true || result.status === 200 || result.status === 204) {
      success?.();
    } else {
      setError("action", result.data?.title ?? result.data?.msg ?? error);
    }
  }

  function deleteAccount() {
    dialog.current.close();
    perform(
      () => onChangeProfile("DELETE"),
      "Kontoen kunne ikke slettes. Prøv igen.",
    );
  }

  return (
    <main className={styles.profile}>
      <header className={styles.hero}>
        <div className={styles.identity}>
          <div className={styles.portrait}>
            <AvatarPicker avatarId={avatarId} onChange={saveAvatar} disabled={pending} prominent />
          </div>
          <h1 className={styles.name}>
            {editing ? <input ref={nameInput} id="display-name" aria-label="Visningsnavn" value={displayName}
              aria-invalid={Boolean(errors.displayName)} aria-describedby={errors.displayName ? "profile-name-error" : undefined}
              onChange={event => {
                setDisplayName(event.target.value);
                setError("displayName", null);
              }} onBlur={event => saveName(event.target.value)} onKeyDown={event => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  saveName(event.currentTarget.value);
                }
              }} /> :
              <button type="button" className={styles.editName} disabled={pending}
                aria-label={`Rediger visningsnavn: ${displayName}`} onClick={() => setEditing(true)}>
                <span>{displayName}</span>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m3 17 12-12 4 4L7 21l-5 1zM17 3l1-1a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3l-1 1z" /></svg>
              </button>}
          </h1>
        </div>
        {errors.displayName && <p id="profile-name-error" role="alert" className={screen.error}>{errors.displayName}</p>}
        {errors.avatarId && <p role="alert" className={screen.error}>{errors.avatarId}</p>}
      </header>

      <section className={styles.account} aria-label="Kontooplysninger">
        <dl className={styles.details}>
          <div><dt><ProfileIcon type="mail" />Mail</dt><dd>{user.email}</dd></div>
          <div><dt><ProfileIcon type="calendar" />Medlem siden</dt><dd>{memberDate.format(new Date(user.createdAt))}</dd></div>
        </dl>
        {errors.action && <p role="alert" className={screen.error}>{errors.action}</p>}
        <div className={styles.actions}>
          <button type="button" disabled={pending || saving > 0}
            onClick={() => perform(onLogout, "Kunne ikke logge ud. Prøv igen.", () => navigate("/", { replace: true }))}>
            <ProfileIcon type="logout" />Log af
          </button>
          <button type="button" className={styles.deleteAccount} disabled={pending || saving > 0} aria-haspopup="dialog"
            onClick={() => dialog.current.showModal()}><ProfileIcon type="trash" />Slet konto</button>
        </div>
      </section>

      <Link className={`button ${styles.homeLink}`} to="/">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2 1 11h3v11h6v-7h4v7h6V11h3z" />
        </svg>
        Tilbage
      </Link>

      <dialog ref={dialog} className={dialogStyles.dialog}
        aria-labelledby="delete-title" aria-describedby="delete-description">
        <h2 id="delete-title">Slet din konto?</h2>
        <p id="delete-description">Din konto slettes permanent, og du bliver logget ud på alle enheder.</p>
        <div className={dialogStyles.actions}>
          <button type="button" className={screen.secondary} onClick={() => dialog.current.close()}>Annuller</button>
          <button type="button" onClick={deleteAccount}>Slet konto permanent</button>
        </div>
      </dialog>
    </main>
  );
}

export default ProfilePage;
