import { useState } from "react";
import BackButton from "../../components/BackButton";
import DisplayNameField from "../../player/DisplayNameField";
import { PlayerName } from "../../player/Avatar";
import Button from "../../components/Button";
import CategoryCatalogButton from "./CategoryCatalogButton";
import { theme } from "../../theme";
import screen from "../../styles/Screen.module.css";
import styles from "./JoinScreen.module.css";
import { isMultiplayerNameValid } from "../quizSettings";

const roomCodeLength = 4;
const roomCodePattern = `[0-9]{${roomCodeLength}}`;
const completeRoomCode = new RegExp(`^${roomCodePattern}$`);

function GuestRoomCodeField({ value, onChange, onBlur, invalid }) {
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
        <input id="room-code" type="text" inputMode="numeric" pattern={roomCodePattern} required
          value={value} onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, "").slice(0, roomCodeLength))}
          onFocus={showSelection} onSelect={showSelection} onBlur={onBlur}
          aria-invalid={invalid || undefined} aria-describedby={invalid ? "room-code-error" : undefined} />
      </div>
      {invalid && <p id="room-code-error" className={styles.validation} role="alert">Skriv hele rumkoden</p>}
    </div>
  );
}

function JoinScreen({ onJoinRoom, onLogout, user, error, submitting }) {
  const [guestName, setGuestName] = useState("");
  const [avatarId, setAvatarId] = useState(null);
  const [roomCode, setRoomCode] = useState("");
  const [roomCodeBlurred, setRoomCodeBlurred] = useState(false);
  const [joinAttempted, setJoinAttempted] = useState(false);
  const username = guestName.trim();
  const normalizedRoomCode = roomCode.trim();
  const roomCodeReady = completeRoomCode.test(normalizedRoomCode);
  const showRoomCodeError = !roomCodeReady && (joinAttempted || (roomCodeBlurred && normalizedRoomCode.length > 0));
  const guestReady = avatarId !== null && isMultiplayerNameValid(username);
  const canSubmit = !submitting && roomCodeReady && (Boolean(user) || guestReady);

  function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) {
      if (!submitting) setJoinAttempted(true);
      return;
    }
    onJoinRoom({ username: user ? undefined : username, roomCode: normalizedRoomCode, ...(!user && { avatarId }) });
  }

  function updateRoomCode(value) {
    setRoomCode(value);
    if (!value.trim() || completeRoomCode.test(value.trim())) setRoomCodeBlurred(false);
  }

  function handleRoomCodeBlur() {
    setRoomCodeBlurred(Boolean(normalizedRoomCode) && !roomCodeReady);
  }

  return (
    <>
      <BackButton to={user ? "/" : ".."} label={user ? undefined : "Tilbage"} variant="secondary" />
      <form className={`${theme.surface} ${theme.panel} ${user ? screen.form : styles.guestCard}`} onSubmit={handleSubmit} noValidate>
        <h2>Deltag i quiz</h2>

        {user && (
          <p className={screen.signedIn}>Logget på som: <PlayerName name={user.displayName} avatarId={user.avatarId} /></p>
        )}
        {!user && (
          <DisplayNameField id="username" name="username" label="Dit navn" value={guestName}
            onChange={(event) => setGuestName(event.target.value)} avatarId={avatarId} onAvatarChange={setAvatarId}
            disabled={submitting} joinLayout showValidation={joinAttempted} />
        )}

        {user ? (
          <>
            <label htmlFor="room-code">Rumkode</label>
            <input id="room-code" className={screen.roomCodeInput} value={roomCode}
              onChange={(event) => updateRoomCode(event.target.value)} onBlur={handleRoomCodeBlur} required
              aria-invalid={showRoomCodeError || undefined} aria-describedby={showRoomCodeError ? "room-code-error" : undefined} />
            {showRoomCodeError && <p id="room-code-error" className={styles.validation} role="alert">Skriv hele rumkoden</p>}
          </>
        ) : (
          <>
            <div className={styles.divider} aria-hidden="true"><span /></div>
            <GuestRoomCodeField value={roomCode} onChange={updateRoomCode}
              onBlur={handleRoomCodeBlur} invalid={showRoomCodeError} />
          </>
        )}

        {error && <p className={screen.error} role="alert">{error}</p>}

        <CategoryCatalogButton />

        <Button type="submit" variant={user ? "forward" : "join"} disabled={submitting} aria-disabled={!canSubmit || undefined} icon="join"
          className={styles.joinButton}>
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
