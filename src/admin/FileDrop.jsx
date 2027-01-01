import { useState } from "react";
import styles from "./AdminShared.module.css";

export default function FileDrop({ accept, disabled, onFile, onFiles, multiple = false, children, className = "", inputRef, inputLabel }) {
  const [dragging, setDragging] = useState(false);

  function pickFiles(files) {
    if (disabled || files.length === 0) return;
    if (multiple) onFiles(Array.from(files));
    else onFile(files[0]);
  }

  return (
    <label className={`${styles.drop}${className ? " " + className : ""}`} data-dragging={dragging && !disabled}
      onDragOver={event => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
        setDragging(!disabled);
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        pickFiles(event.dataTransfer.files);
      }}>
      <span>{children}</span>
      <input ref={inputRef} aria-label={inputLabel} type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={event => {
        pickFiles(event.target.files);
        event.target.value = "";
      }} />
    </label>
  );
}
