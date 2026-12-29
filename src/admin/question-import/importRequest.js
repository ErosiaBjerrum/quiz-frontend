const importTimeout = 5 * 60_000;
const statusTimeout = 5_000;

export function progressText({ type, phase, processed = 0, cancelling, cancelFailed }, total) {
  if (cancelling) return "Afventer bekræftelse på annullering …";
  if (cancelFailed) return "Annulleringen kunne ikke bekræftes. Afvent resultatet.";
  if (phase === "recovering") return "Forbindelsen blev afbrudt. Henter resultatet …";
  if (phase === "unavailable") return "Afventer status fra serveren …";
  if (phase === "checking") return "Kontrollerer spørgsmål og dubletter …";
  if (phase === "writing") return `Behandlet ${processed} af ${total}. Afventer samlet lagring …`;
  if (phase === "preparing") {
    return type === "upload" ? `Forhåndsvisning · ${processed} rækker læst` : `Forbereder ${processed} af ${total} rækker …`;
  }
  if (phase === "ready") return "Henter forhåndsvisning …";
  if (phase === "cancelled" || phase === "failed") return "Afventer svar fra serveren …";
  if (type === "upload") return "Sender filen …";
  return type === "import" ? "Afventer bekræftelse på import …" : "Kontrollerer rettelser …";
}

function connectionLost(error) {
  return error.cause || [408, 502, 504].includes(error.status);
}

// A lost response can hide a successful commit. Only GET the result of this exact operation.
async function recover(request, statusUrl, type, showProgress) {
  showProgress({ phase: "recovering" });
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    let status;
    try {
      status = await request(statusUrl + "&result=true", "GET", undefined, statusTimeout);
    } catch (error) {
      if (!connectionLost(error)) throw error;
    }
    if (status?.phase === "committed" && type === "import") return { imported: status.imported };
    if (status?.phase === "ready" && type !== "import") return status.preview;
    if (status?.phase === "cancelled") throw new Error("Importen blev annulleret.");
    if (status?.phase === "failed") throw new Error(status.message || "Importen mislykkedes.");
    if (status?.phase === "idle") break;
    await new Promise(resolve => setTimeout(resolve, 1_000));
  }
  throw new Error("Resultatet kunne ikke bekræftes. Kontrollér spørgsmålsbanken, før du prøver igen.");
}

export async function submitImport(request, type, id, body, showProgress) {
  const operationId = crypto.randomUUID();
  const path = type === "import" ? "questions/import" : "questions/import/preview";
  const query = `?importId=${id}&operationId=${operationId}${type === "validate" ? "&recheck=true" : ""}`;
  const statusUrl = `questions/import/${id}/progress?operationId=${operationId}`;
  let active = true;
  let inFlight;
  let timer = setTimeout(poll, 1_000);
  function poll() {
    inFlight = check();
  }
  async function check() {
    try {
      const progress = await request(statusUrl, "GET", undefined, statusTimeout);
      if (active && progress) showProgress(progress);
    } catch {
      if (active) showProgress({ phase: "unavailable" });
    }
    if (active) timer = setTimeout(poll, 1_000);
  }

  try {
    const result = await request(path + query, "POST", body, importTimeout);
    if (result !== null) return result;
  } catch (error) {
    if (!connectionLost(error) && error.code !== "IMPORT_REPLAY") throw error;
  } finally {
    active = false;
    clearTimeout(timer);
  }
  await inFlight;
  return recover(request, statusUrl, type, showProgress);
}
