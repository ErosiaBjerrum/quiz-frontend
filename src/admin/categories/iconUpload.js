const maxBytes = 2 * 1024 * 1024;
const maxEdge = 512;

export async function validateIconFile(file) {
  if (file.size > maxBytes) throw new Error("Filen må højst fylde 2 MB.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
    && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  const type = png ? "image/png" : webp ? "image/webp" : "";
  if (!type) throw new Error("Filindholdet er ikke PNG eller WebP.");
  return type;
}

export async function prepareIcon(file) {
  const type = await validateIconFile(file);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file.slice(0, file.size, type));
  } catch {
    throw new Error("Billedet kunne ikke læses.");
  }
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!png || png.size > maxBytes) throw new Error("Ikonet kunne ikke klargøres til upload.");
    return png;
  } finally {
    bitmap.close();
  }
}
