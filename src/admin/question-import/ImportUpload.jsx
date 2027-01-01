import FileDrop from "../FileDrop";
import AdminActionIcon from "../AdminActionIcon";
import { maxImportMiB } from "./importRows";
import templateUrl from "./question-template.json?url";
import styles from "./ImportUpload.module.css";

const sizeFormatter = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 1 });

function fileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${sizeFormatter.format(bytes / 1024)} KB`;
  return `${sizeFormatter.format(bytes / (1024 * 1024))} MB`;
}

export function ImportTemplateLink() {
  return (
    <a className={styles.templateLink} href={templateUrl} download="bornquiz-skabelon.json">
      <AdminActionIcon name="download" />Hent JSON-skabelon
    </a>
  );
}

export default function ImportUpload({ file, busy, uploading, onFile }) {
  return (
    <FileDrop accept=".json,application/json" disabled={busy} onFile={onFile}
      className={styles.uploadZone} inputLabel="Vælg JSON-fil">
      {file ? (
        <span className={styles.selectedFile}>
          <span className={styles.fileInfo}>
            <span className={styles.fileIcon}><AdminActionIcon name="file" /></span>
            <span className={styles.fileDetails}>
              <strong className={styles.fileName}>{file.name}</strong>
              <span className={styles.fileMeta}>{file.count} spørgsmål · {fileSize(file.size)}</span>
            </span>
          </span>
          <span className={styles.selectedActions}>
            <span className={styles.fileMeta}>{uploading ? "Kontrollerer den nye fil …" : "Træk en ny JSON-fil hertil"}</span>
            <span className={styles.chooseButton}><AdminActionIcon name="upload" />Skift fil</span>
          </span>
        </span>
      ) : (
        <span className={styles.emptyUpload}>
          <span className={styles.fileIcon}><AdminActionIcon name="upload" /></span>
          <strong>Træk og slip en JSON-fil her</strong>
          <span className={styles.fileMeta}>Op til 500 spørgsmål og højst {maxImportMiB} MiB.</span>
          <span className={`${styles.chooseButton} ${styles.primaryButton}`}>
            <AdminActionIcon name="upload" />{uploading ? "Kontrollerer filen …" : "Vælg JSON-fil"}
          </span>
        </span>
      )}
    </FileDrop>
  );
}
