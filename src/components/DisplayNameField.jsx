import { useState } from "react";
import AvatarPicker from "./AvatarPicker";
import styles from "./Avatar.module.css";

export default function DisplayNameField({ id = "display-name", name = "displayName", label = "Visningsnavn",
  defaultValue, value, onChange, onBlur, onKeyDown, avatarId, onAvatarChange, disabled, prominent }) {
  const [chosenAvatar, setChosenAvatar] = useState(avatarId ?? null);
  const [inputValue, setInputValue] = useState(defaultValue ?? "");
  const displayName = value ?? inputValue;
  const selectedAvatar = onAvatarChange ? avatarId : chosenAvatar;
  const picker = <AvatarPicker avatarId={selectedAvatar} onChange={onAvatarChange ?? setChosenAvatar}
    disabled={disabled} prominent={prominent} themed />;
  return (
    <div className={`${styles.nameField} ${prominent ? styles.profileNameField : ""}`}>
      {prominent && picker}
      <label htmlFor={id}>{label}</label>
      <div className={styles.nameRow}>
        {!prominent && picker}
        <input id={id} name={name} value={displayName} maxLength={15} pattern={".*\\S.*"} placeholder="Skriv dit navn her"
          onChange={event => {
            if (value == null) setInputValue(event.target.value);
            onChange?.(event);
          }} onBlur={onBlur} onKeyDown={onKeyDown}
          autoComplete="nickname" required disabled={disabled} aria-describedby={`${id}-count`} />
      </div>
      <span id={`${id}-count`} className={styles.nameCounter}>{displayName.length}/15</span>
      {selectedAvatar && <input type="hidden" name="avatarId" value={selectedAvatar} />}
    </div>
  );
}
