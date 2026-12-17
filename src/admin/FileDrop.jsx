import { useState } from "react";
import styles from "./AdminPage.module.css";

export default function FileDrop({ accept, disabled, onFile, children }) {
  const [dragging, setDragging] = useState(false);

  return (
    <label className={styles.drop} data-dragging={dragging && !disabled}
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
        const file = event.dataTransfer.files[0];
        if (!disabled && file) onFile(file);
      }}>
      <span>{children}</span>
      <input type="file" accept={accept} disabled={disabled} onChange={event => {
        const file = event.target.files[0];
        event.target.value = "";
        if (file) onFile(file);
      }} />
    </label>
  );
}
