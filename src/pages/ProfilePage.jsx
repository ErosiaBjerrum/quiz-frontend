import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import AvatarPicker from "../components/AvatarPicker";
import Button from "../components/Button";
import Icon from "../components/Icon";
import Scene from "../components/Scene";
import { theme } from "../theme";
import dialogStyles from "../components/LeaveQuizButton.module.css";
import screen from "../components/Screen.module.css";
import styles from "./ProfilePage.module.css";
import { isMultiplayerNameValid } from "../components/quizSettings";

const memberDate = new Intl.DateTimeFormat("da-DK", { dateStyle: "long", timeZone: "Europe/Copenhagen" });
function ProfilePage({ user, onChangeProfile, onLogout }) {
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarId, setAvatarId] = useState(user.avatarId ?? null);
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState(0);
  const [errors, setErrors] = useState({});
  const confirmed = useRef({ displayName: user.displayName, avatarId: user.avatarId ?? null });
  const latest = useRef({});
  const saveQueue = useRef(Promise.resolve());
  const nameValid = isMultiplayerNameValid(displayName);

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
    if (!isMultiplayerNameValid(name)) return;
    setDisplayName(name);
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

  const backClassName = `${theme.surface} ${styles.homeLink}`;
  const backContent = <><Icon name="back" /><span>Tilbage</span></>;

  return (
    <main className={`${theme.theme} ${styles.profile}`}>
      <Scene />
      {nameValid ? <Link to="/" className={backClassName}>{backContent}</Link>
        : <button type="button" className={backClassName} disabled>{backContent}</button>}
      <div className={`${theme.surface} ${styles.card}`}>
        <header className={styles.identity}>
          <div className={styles.portrait}>
            <AvatarPicker avatarId={avatarId} onChange={saveAvatar} disabled={pending} prominent themed changeIcon="refresh"
              fieldClassName={`${theme.surface} ${styles.avatarFrame}`} />
          </div>
          <div className={styles.nameField}>
            <h1 className={styles.name} aria-label={displayName}>
              <input id="display-name" aria-label="Visningsnavn" value={displayName} maxLength={15}
                placeholder="Skriv dit navn her" size={displayName.length || 18} disabled={pending} required
                aria-invalid={!nameValid || Boolean(errors.displayName)}
                aria-describedby={errors.displayName ? "profile-name-count profile-name-error" : "profile-name-count"}
                onChange={event => {
                  setDisplayName(event.target.value);
                  setError("displayName", null);
                }} onBlur={event => saveName(event.target.value)} onKeyDown={event => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.currentTarget.blur();
                  }
                }} />
              <Icon name="edit" className={styles.nameIndicator} />
            </h1>
            <span id="profile-name-count" className={styles.nameCounter}>{displayName.length}/15</span>
          </div>
          {errors.displayName && <p id="profile-name-error" role="alert" className={screen.error}>{errors.displayName}</p>}
          {errors.avatarId && <p role="alert" className={screen.error}>{errors.avatarId}</p>}
        </header>

        <section className={styles.account} aria-label="Kontooplysninger">
          <div className={styles.divider} aria-hidden="true"><span /></div>
          <dl className={styles.details}>
            <div><dt><Icon name="mail" />Mail</dt><dd>{user.email}</dd></div>
            <div><dt><Icon name="calendar" />Medlem siden</dt><dd>{memberDate.format(new Date(user.createdAt))}</dd></div>
          </dl>
          {errors.action && <p role="alert" className={screen.error}>{errors.action}</p>}
          <div className={styles.actions}>
            <Button icon="logout" variant="secondary" className={styles.logout} disabled={pending || saving > 0}
              onClick={() => perform(onLogout, "Kunne ikke logge ud. Prøv igen.", () => navigate("/", { replace: true }))}>Log af</Button>
            <Button icon="delete" variant="answer" className={styles.deleteAccount} disabled={pending || saving > 0} aria-haspopup="dialog"
              onClick={() => dialog.current.showModal()}>Slet konto</Button>
          </div>
        </section>
      </div>

      <dialog ref={dialog} className={`${dialogStyles.dialog} ${theme.dialog} ${styles.confirmation}`}
        aria-labelledby="delete-title" aria-describedby="delete-description">
        <h2 id="delete-title">Slet din konto?</h2>
        <p id="delete-description">Din konto slettes permanent, og du bliver logget ud på alle enheder.</p>
        <div className={dialogStyles.actions}>
          <Button variant="secondary" onClick={() => dialog.current.close()}>Annuller</Button>
          <Button variant="answer" className={styles.deleteAccount} onClick={deleteAccount}>Slet konto permanent</Button>
        </div>
      </dialog>
    </main>
  );
}

export default ProfilePage;
