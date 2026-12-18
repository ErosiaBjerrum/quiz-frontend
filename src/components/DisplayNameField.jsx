import { useState } from "react";
import AvatarPicker from "./AvatarPicker";
import styles from "./Avatar.module.css";

export default function DisplayNameField({ id = "display-name", name = "displayName", label = "Visningsnavn",
  defaultValue, value, onChange, onBlur, onKeyDown, avatarId, onAvatarChange, disabled, describedBy, prominent }) {
  const [chosenAvatar, setChosenAvatar] = useState(avatarId ?? null);
  const selectedAvatar = onAvatarChange ? avatarId : chosenAvatar;
  const picker = <AvatarPicker avatarId={selectedAvatar} onChange={onAvatarChange ?? setChosenAvatar}
    disabled={disabled} prominent={prominent} />;
  return (
    <div className={`${styles.nameField} ${prominent ? styles.profileNameField : ""}`}>
      {prominent && picker}
      <label htmlFor={id}>{label}</label>
      <div className={styles.nameRow}>
        {!prominent && picker}
        <input id={id} name={name} defaultValue={defaultValue} value={value} onChange={onChange} onBlur={onBlur} onKeyDown={onKeyDown}
          autoComplete="nickname" required disabled={disabled} aria-describedby={describedBy} />
      </div>
      {selectedAvatar && <input type="hidden" name="avatarId" value={selectedAvatar} />}
    </div>
  );
}
