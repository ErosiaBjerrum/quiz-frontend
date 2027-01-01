import { useState } from "react";
import AvatarPicker from "./AvatarPicker";
import Icon from "../components/Icon";
import { theme } from "../theme";
import { isMultiplayerNameValid } from "../quiz/quizSettings";
import styles from "./Avatar.module.css";

export default function DisplayNameField({ id = "display-name", name = "displayName", label = "Visningsnavn",
  defaultValue, value, onChange, onBlur, onKeyDown, avatarId, onAvatarChange, disabled, prominent, joinLayout, showValidation }) {
  const [chosenAvatar, setChosenAvatar] = useState(avatarId ?? null);
  const [inputValue, setInputValue] = useState(defaultValue ?? "");
  const [nameBlurred, setNameBlurred] = useState(false);
  const displayName = value ?? inputValue;
  const selectedAvatar = onAvatarChange ? avatarId : chosenAvatar;
  const showAvatarError = joinLayout && showValidation && !selectedAvatar;
  const showNameError = joinLayout && !isMultiplayerNameValid(displayName)
    && (showValidation || (nameBlurred && displayName.length > 0));
  const picker = <AvatarPicker avatarId={selectedAvatar} onChange={onAvatarChange ?? setChosenAvatar}
    disabled={disabled} prominent={prominent} themed
    anonymousPlaceholder={joinLayout}
    describedBy={showAvatarError ? `${id}-avatar-error` : undefined}
    changeIcon={joinLayout ? "refresh" : undefined} fieldClassName={joinLayout ? theme.surface : undefined} />;
  const fieldLabel = (
    <label htmlFor={id}>{label}{joinLayout && <Icon name="edit" className={styles.nameEditIcon} />}</label>
  );
  return (
    <div className={`${styles.nameField} ${prominent ? styles.profileNameField : ""} ${joinLayout ? styles.joinNameField : ""}`}>
      {prominent && picker}
      {!joinLayout && fieldLabel}
      <div className={styles.nameRow}>
        {!prominent && picker}
        <div className={styles.nameInput}>
          {joinLayout && fieldLabel}
          <input id={id} name={name} value={displayName} maxLength={15} pattern={".*\\S.*"}
            placeholder={joinLayout ? undefined : "Skriv dit navn her"}
            onChange={event => {
              const nextName = event.target.value;
              if (value == null) setInputValue(nextName);
              if (nameBlurred && (!nextName || isMultiplayerNameValid(nextName))) setNameBlurred(false);
              onChange?.(event);
            }} onBlur={event => {
              if (joinLayout) setNameBlurred(displayName.length > 0 && !isMultiplayerNameValid(displayName));
              onBlur?.(event);
            }} onKeyDown={onKeyDown}
            autoComplete="nickname" required disabled={disabled}
            aria-invalid={showNameError || undefined}
            aria-describedby={showNameError ? `${id}-count ${id}-error` : `${id}-count`} />
        </div>
        {showAvatarError && <p id={`${id}-avatar-error`} className={styles.joinAvatarError} role="alert">Vælg avatar</p>}
        {showNameError && <p id={`${id}-error`} className={styles.joinNameError} role="alert">Vælg et navn</p>}
      </div>
      <span id={`${id}-count`} className={styles.nameCounter}>{displayName.length}/15</span>
      {selectedAvatar && <input type="hidden" name="avatarId" value={selectedAvatar} />}
    </div>
  );
}
