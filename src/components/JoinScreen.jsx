import { useState } from "react";
import BackButton from "./BackButton";
import DisplayNameField from "./DisplayNameField";
import { PlayerName } from "./Avatar";
import Button from "./Button";
import { theme } from "../theme";
import screen from "./Screen.module.css";
import styles from "./JoinScreen.module.css";
import { isMultiplayerNameValid } from "./quizSettings";

const roomCodeLength = 4;

function GuestRoomCodeField({ value, onChange }) {
  const [selection, setSelection] = useState({ start: 0, end: 0 });

  function showSelection(event) {
    const { selectionStart, selectionEnd } = event.currentTarget;
    setSelection({ start: selectionStart, end: selectionEnd });
  }

  return (
    <div className={styles.roomField}>
      <label htmlFor="room-code">Rumkode</label>
      <div className={styles.roomInput}>
        <div className={styles.slots} aria-hidden="true">
          {Array.from({ length: roomCodeLength }, (_, index) => (
            <span key={index} className={`${theme.surface} ${styles.slot}`}
              data-current={index === Math.min(selection.start, roomCodeLength - 1)}
              data-selected={index >= selection.start && index < selection.end}>
              {value[index]}
            </span>
          ))}
        </div>
        <input id="room-code" type="text" inputMode="numeric" pattern={`[0-9]{${roomCodeLength}}`} required
          value={value} onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, "").slice(0, roomCodeLength))}
          onFocus={showSelection} onSelect={showSelection} />
      </div>
    </div>
  );
}

function JoinScreen({ onJoinRoom, onLogout, user, error, submitting }) {
  const [guestName, setGuestName] = useState("");
  const [avatarId, setAvatarId] = useState(null);
  const [roomCode, setRoomCode] = useState("");
  const username = guestName.trim();
  const nameInvalid = !user && !isMultiplayerNameValid(username);
  const normalizedRoomCode = roomCode.trim();
  const roomCodeReady = user ? normalizedRoomCode.length > 0 : roomCode.length === roomCodeLength;
  const canSubmit = !submitting && !nameInvalid && roomCodeReady;

  function handleSubmit(event) {
    event.preventDefault();
    if (canSubmit) onJoinRoom({ username: user ? undefined : username, roomCode: normalizedRoomCode,
      ...(!user && { avatarId }) });
  }

  return (
    <>
      <BackButton to={user ? "/" : ".."} label={user ? undefined : "Tilbage"} variant="secondary" />
      <form className={`${theme.surface} ${theme.panel} ${user ? screen.form : styles.guestCard}`} onSubmit={handleSubmit}>
        <h2>Deltag i quiz</h2>

        {user && (
          <p className={screen.signedIn}>Logget på som: <PlayerName name={user.displayName} avatarId={user.avatarId} /></p>
        )}
        {!user && (
          <DisplayNameField id="username" name="username" label="Dit navn" value={guestName}
            onChange={(event) => setGuestName(event.target.value)} avatarId={avatarId} onAvatarChange={setAvatarId}
            disabled={submitting} joinLayout />
        )}

        {user ? (
          <>
            <label htmlFor="room-code">Rumkode</label>
            <input id="room-code" className={screen.roomCodeInput} value={roomCode}
              onChange={(event) => setRoomCode(event.target.value)} required />
          </>
        ) : (
          <>
            <div className={styles.divider} aria-hidden="true"><span /></div>
            <GuestRoomCodeField value={roomCode} onChange={setRoomCode} />
          </>
        )}

        {error && <p className={screen.error} role="alert">{error}</p>}

        <Button type="submit" variant={user ? "forward" : "join"} disabled={!canSubmit} icon="join"
          className={user ? undefined : styles.joinButton}>
          {user ? "Deltag i multiplayer" : "Deltag"}
        </Button>

        {user && (
          <Button variant="secondary" onClick={onLogout} icon="logout">Log af</Button>
        )}
      </form>
    </>
  );
}

export default JoinScreen;
