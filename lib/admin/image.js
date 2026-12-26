/** The API takes a JPEG inside a request of up to 1 MB. */
const MAX_BYTES = 690_000;
const SIDE = 1600;

/** A chosen picture as a base64 JPEG that fits; an error with the text to show when it cannot be read. */
export async function jpegOf(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('Снимок не подошёл. Попробуйте другой.'); });
  const canvas = document.createElement('canvas');
  for (let side = SIDE; ; side *= 0.75) {
    const scale = Math.min(1, side / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const draw = canvas.getContext('2d');
    // A JPEG has no transparency: what was clear becomes white, not black.
    draw.fillStyle = '#fff';
    draw.fillRect(0, 0, canvas.width, canvas.height);
    draw.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = url.slice(url.indexOf(',') + 1);
    if (base64.length * 0.75 <= MAX_BYTES) return base64;
  }
}
