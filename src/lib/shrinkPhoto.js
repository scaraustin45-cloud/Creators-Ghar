const save = (canvas, type, quality) => new Promise((done) => { canvas.toBlob(done, type, quality); });

function seeThrough(paint, { width, height }) {
  const { data } = paint.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

// Smaller and quicker to load. Redrawing also drops hidden details such as where the photo was taken.
// `keepClear` keeps see-through backgrounds, for logos. Otherwise they turn white and the result is always a JPEG.
export async function shrinkPhoto(file, { max = 1600, keepClear = false } = {}) {
  let picture;
  try { picture = await createImageBitmap(file); } catch { throw new Error('This photo could not be opened. Try a JPG or PNG.'); }
  const scale = Math.min(1, max / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale)); canvas.height = Math.max(1, Math.round(picture.height * scale));
  const paint = canvas.getContext('2d');
  paint.imageSmoothingQuality = 'high';
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  let blob;
  if (keepClear && file.type !== 'image/jpeg' && seeThrough(paint, canvas)) blob = await save(canvas, 'image/webp', 0.85); // Safari gives a PNG here, which is fine too.
  else {
    paint.globalCompositeOperation = 'destination-over';
    paint.fillStyle = '#fff'; paint.fillRect(0, 0, canvas.width, canvas.height);
    blob = await save(canvas, 'image/jpeg', 0.82);
  }
  if (!blob) throw new Error('This photo could not be opened. Try another one.');
  return blob;
}
