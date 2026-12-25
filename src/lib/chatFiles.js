import { supabase } from './supabaseClient';

export const MAX_SECONDS = 120;
// AAC plays on every phone, so it is tried first.
const SOUND = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'];
export const canRecord = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

// Smaller and quicker to send. Redrawing also drops hidden details such as where the photo was taken.
export async function shrinkPhoto(file) {
  let picture;
  try { picture = await createImageBitmap(file); } catch { throw new Error('This photo could not be opened. Try a JPG or PNG.'); }
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale)); canvas.height = Math.max(1, Math.round(picture.height * scale));
  const paint = canvas.getContext('2d');
  paint.fillStyle = '#fff'; paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/jpeg', 0.82); });
  if (!blob) throw new Error('This photo could not be opened. Try another one.');
  return blob;
}

// Starts the microphone. `onDone` gets the recording, or nothing if it was thrown away.
export async function startRecording(onDone) {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (err) {
    throw new Error(err.name === 'NotFoundError' ? 'No microphone was found.' : 'Allow the microphone in your browser to record a voice message.', { cause: err });
  }
  const off = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const mimeType = SOUND.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 48000 });
    const parts = [], began = Date.now();
    let keep = true;
    recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    recorder.onstop = () => {
      off();
      const type = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
      onDone(keep && parts.length ? { blob: new Blob(parts, { type }), seconds: Math.max(1, Math.round((Date.now() - began) / 1000)) } : null);
    };
    recorder.start();
    const end = (keepIt) => { keep = keepIt; if (recorder.state !== 'inactive') recorder.stop(); };
    return { stop: () => end(true), cancel: () => end(false) };
  } catch (err) { off(); throw new Error('This browser cannot record voice messages.', { cause: err }); }
}

export async function sendFile(bookingId, blob, kind, seconds = null) {
  const path = `${bookingId}/${crypto.randomUUID()}.${{ 'image/jpeg': 'jpg', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' }[blob.type] || 'webm'}`;
  const { error } = await supabase.storage.from('chat').upload(path, blob, { contentType: blob.type, cacheControl: '3600' });
  if (error) throw new Error(`The ${kind === 'photo' ? 'photo' : 'voice message'} did not upload. Check your internet and try again.`, { cause: error });
  const { error: failed } = await supabase.rpc('send_attachment', { p_booking: bookingId, p_path: path, p_kind: kind, p_seconds: seconds });
  if (failed) throw new Error(failed.message);
}

// Private files need a fresh link. Links last an hour and are renewed shortly before that.
export async function openFiles(messages, known) {
  const paths = messages.map((m) => m.attachment_path).filter((p) => p && !(known[p]?.until > Date.now()));
  if (!paths.length) return known;
  const { data } = await supabase.storage.from('chat').createSignedUrls(paths, 3600);
  const until = Date.now() + 55 * 60000;
  return { ...known, ...Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, { url: d.signedUrl, until }])) };
}
