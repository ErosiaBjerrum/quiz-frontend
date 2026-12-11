import { useState } from "react";
import { Link } from "react-router";
import styles from "../pages/Navigation.module.css";
import screen from "./Screen.module.css";
import { isMultiplayerNameValid, multiplayerNameError } from "./quizSettings";

function JoinScreen({ onJoinRoom, onVerifyToken, onLogout, user, error }) {
  const [guestName, setGuestName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const useAccountName = user && isMultiplayerNameValid(user.username);
  const username = (useAccountName ? user.username : guestName).trim();
  const nameInvalid = !isMultiplayerNameValid(username);

  function handleSubmit(event) {
    event.preventDefault();
    if (!nameInvalid && roomCode.trim()) onJoinRoom(username, roomCode);
  }

  return (
    <form className={screen.form} onSubmit={handleSubmit}>
      <h2>Deltag i quiz</h2>

      {user && (
        <p className={screen.signedIn}>Logget på som: {user.username}</p>
      )}
      {!useAccountName && (
        <>
          <label htmlFor="username">Dit navn</label>
          <input
            id="username"
            value={guestName}
            aria-describedby={nameInvalid ? "player-name-error" : undefined}
            onChange={(e) => setGuestName(e.target.value)}
            required
          />
        </>
      )}
      {nameInvalid && <p id="player-name-error" className={screen.error}>{multiplayerNameError}</p>}

      <label htmlFor="room-code">Rumkode</label>
      <input
        id="room-code"
        value={roomCode}
        onChange={(e) => setRoomCode(e.target.value)}
        required
      />

      {error && <p className={screen.error} role="alert">{error}</p>}

      <button type="submit" disabled={nameInvalid || !roomCode.trim()}>
        Deltag i multiplayer
      </button>

      {user && (
        <div className={screen.buttons}>
          <button className={screen.secondary} type="button" onClick={onVerifyToken}>Test JWT</button>
          <button className={screen.secondary} type="button" onClick={onLogout}>Log af</button>
        </div>
      )}

      <Link className={styles.back} to={user ? "/" : ".."}>Tilbage</Link>
    </form>
  );
}

export default JoinScreen;
