import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import dialogStyles from "../components/LeaveQuizButton.module.css";
import screen from "../components/Screen.module.css";
import navigation from "./Navigation.module.css";
import styles from "./ProfilePage.module.css";

const memberDate = new Intl.DateTimeFormat("da-DK", { dateStyle: "long", timeZone: "Europe/Copenhagen" });
const loginMethods = { email: "E-mail og adgangskode", google: "Google" };

function ProfilePage({ user, onChangeProfile, onLogout }) {
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function perform(action, error, success) {
    setPending(true);
    setFeedback(null);
    const result = await action();
    setPending(false);
    if (result === true || result.status === 200 || result.status === 204) {
      success?.();
    } else {
      setFeedback({ error: true, text: result.data?.title ?? result.data?.msg ?? error });
    }
  }

  function saveName(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const displayName = new FormData(form).get("displayName");
    perform(
      () => onChangeProfile("PATCH", { displayName }),
      "Visningsnavnet kunne ikke gemmes. Prøv igen.",
      () => {
        form.reset();
        setFeedback({ text: "Dit visningsnavn er gemt." });
      },
    );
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
      <h1>Min profil</h1>
      <dl className={styles.details}>
        <div><dt>E-mailadresse</dt><dd>{user.email}</dd></div>
        <div><dt>Medlem siden</dt><dd>{memberDate.format(new Date(user.createdAt))}</dd></div>
        <div><dt>Loginmetode</dt><dd>{loginMethods[user.loginMethod]}</dd></div>
      </dl>

      <form className={screen.form} onSubmit={saveName}>
        <label htmlFor="display-name">Visningsnavn</label>
        <input key={`${user.id}:${user.displayName}`} id="display-name" name="displayName"
          defaultValue={user.displayName} autoComplete="nickname" required disabled={pending} />
        <button type="submit" disabled={pending}>Gem visningsnavn</button>
      </form>

      {feedback && <p role={feedback.error ? "alert" : "status"}
        className={feedback.error ? screen.error : screen.signedIn}>{feedback.text}</p>}

      <div className={styles.actions}>
        <Link className={navigation.back} to="/">Til forsiden</Link>
        <button type="button" className={screen.secondary} disabled={pending}
          onClick={() => perform(onLogout, "Kunne ikke logge ud. Prøv igen.", () => navigate("/", { replace: true }))}>
          Log ud
        </button>
        <button type="button" className={dialogStyles.leaveButton} disabled={pending} aria-haspopup="dialog"
          onClick={() => dialog.current.showModal()}>Slet konto</button>
      </div>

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
