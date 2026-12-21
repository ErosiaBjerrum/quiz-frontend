import { useState } from "react";
import BackButton from "./BackButton";
import DisplayNameField from "./DisplayNameField";
import { PlayerName } from "./Avatar";
import Button from "./Button";
import { theme } from "../theme";
import screen from "./Screen.module.css";
import { isMultiplayerNameValid } from "./quizSettings";

function JoinScreen({ onJoinRoom, onLogout, user, error, submitting }) {
  const [guestName, setGuestName] = useState("");
  const [avatarId, setAvatarId] = useState(null);
  const [roomCode, setRoomCode] = useState("");
  const username = guestName.trim();
  const nameInvalid = !user && !isMultiplayerNameValid(username);
  const normalizedRoomCode = roomCode.trim();
  const canSubmit = !submitting && !nameInvalid && normalizedRoomCode.length > 0;

  function handleSubmit(event) {
    event.preventDefault();
    if (canSubmit) onJoinRoom({ username: user ? undefined : username, roomCode: normalizedRoomCode,
      ...(!user && { avatarId }) });
  }

  return (
    <>
      <BackButton to={user ? "/" : ".."} />
      <form className={`${theme.surface} ${theme.panel} ${screen.form}`} onSubmit={handleSubmit}>
        <h2>Deltag i quiz</h2>

        {user && (
          <p className={screen.signedIn}>Logget på som: <PlayerName name={user.displayName} avatarId={user.avatarId} /></p>
        )}
        {!user && (
          <DisplayNameField id="username" name="username" label="Dit navn" value={guestName}
            onChange={(event) => setGuestName(event.target.value)} avatarId={avatarId} onAvatarChange={setAvatarId}
            disabled={submitting} />
        )}

        <label htmlFor="room-code">Rumkode</label>
        <input
          id="room-code"
          className={screen.roomCodeInput}
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value)}
          required
        />

        {error && <p className={screen.error} role="alert">{error}</p>}

        <Button type="submit" disabled={!canSubmit} icon="join">
          Deltag i multiplayer
        </Button>

        {user && (
          <Button variant="secondary" onClick={onLogout} icon="logout">Log af</Button>
        )}
      </form>
    </>
  );
}

export default JoinScreen;
