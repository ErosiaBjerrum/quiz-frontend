import { useState } from "react";
import { Link } from "react-router";
import styles from "../pages/Navigation.module.css";
import screen from "./Screen.module.css";

function JoinScreen({ onJoinRoom, onVerifyToken, onLogout, user, error }) {
  const [guestName, setGuestName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const username = user?.username ?? guestName;

  function handleSubmit(event) {
    event.preventDefault();
    onJoinRoom(username, roomCode);
  }

  return (
    <form className={screen.form} onSubmit={handleSubmit}>
      <h2>Deltag i quiz</h2>

      {user ? (
        <p className={screen.signedIn}>Logget på som: {user.username}</p>
      ) : (
        <>
          <label htmlFor="username">Dit navn</label>
          <input
            id="username"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            required
          />
        </>
      )}

      <label htmlFor="room-code">Rumkode</label>
      <input
        id="room-code"
        value={roomCode}
        onChange={(e) => setRoomCode(e.target.value)}
        required
      />

      {error && <p className={screen.error} role="alert">{error}</p>}

      <button type="submit" disabled={!username.trim() || !roomCode.trim()}>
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
