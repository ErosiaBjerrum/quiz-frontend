import { useEffect, useRef, useState } from "react";
import { builtInCategoryIcons, getCategoryIcon } from "../../components/categoryIcons";
import FileDrop from "../FileDrop";
import ImportIcon from "../question-import/ImportIcon";
import { prepareIcon } from "./iconUpload";
import styles from "./CategoryManagement.module.css";

export default function IconLibrary({ icons, selected, onSelect, onUploaded, request, disabled }) {
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const gridRef = useRef(null);
  const allIcons = [...builtInCategoryIcons, ...icons];

  useEffect(() => {
    const grid = gridRef.current;
    const selectedIcon = grid?.querySelector("input:checked")?.closest("label");
    if (!selectedIcon) return;
    const { top, bottom } = grid.getBoundingClientRect();
    const icon = selectedIcon.getBoundingClientRect();
    if (icon.top < top) grid.scrollTop += icon.top - top;
    else if (icon.bottom > bottom) grid.scrollTop += icon.bottom - bottom;
  }, [selected, icons]);

  async function upload(files) {
    if (uploading || files.length === 0) return;
    setUploading(true);
    const errors = [];
    let uploaded = 0;
    setFeedback({ uploaded, total: files.length, errors });
    for (const file of files) {
      try {
        const png = await prepareIcon(file);
        const icon = await request("category-icons?" + new URLSearchParams({ name: file.name }), "POST", png);
        onUploaded(icon);
        uploaded++;
      } catch (error) {
        errors.push({ name: file.name, message: error.message });
      }
      setFeedback({ uploaded, total: files.length, errors: [...errors] });
    }
    setUploading(false);
  }

  return (
    <div className={styles.iconLibrary}>
      <div className={styles.iconHeading}>
        <h3 id="category-icon-heading">Kategoriikon</h3>
        <FileDrop accept=".png,.webp,image/png,image/webp" multiple disabled={uploading} onFiles={upload}
          className={styles.uploadZone} inputLabel="Vælg en eller flere ikonfiler">
          <ImportIcon name="upload" /><span className={styles.uploadDetails}>
            <strong>{uploading ? "Uploader ikoner …" : "Upload ikon(er)"}</strong>
            <small>PNG eller WebP · Maks. 2 MB pr. fil</small>
          </span>
        </FileDrop>
      </div>
      <fieldset className={styles.iconFieldset} disabled={disabled} aria-labelledby="category-icon-heading">
        <div ref={gridRef} className={styles.iconGrid} role="region" aria-label="Tilgængelige kategoriikoner" tabIndex={0}>
          {allIcons.map(icon => <label key={icon.iconKey} className={styles.iconChoice} title={icon.name}>
            <input type="radio" name="categoryIcon" value={icon.iconKey} checked={selected === icon.iconKey} onChange={() => onSelect(icon.iconKey)} aria-label={icon.name} />
            <img src={getCategoryIcon(icon.name, icon.iconKey)} alt="" loading="lazy" />
            {selected === icon.iconKey && <span className={styles.iconCheck}><ImportIcon name="check" /></span>}
          </label>)}
        </div>
      </fieldset>
      {feedback && <div className={styles.uploadFeedback} role="status">
        <strong>{uploading ? `${feedback.uploaded + feedback.errors.length} af ${feedback.total} filer behandlet` : `${feedback.uploaded} af ${feedback.total} ikoner uploadet`}</strong>
        {feedback.errors.length > 0 && <ul className={styles.error}>{feedback.errors.map((error, index) => <li key={index}>{error.name} – {error.message}</li>)}</ul>}
      </div>}
    </div>
  );
}
