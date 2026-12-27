import { supabase } from './supabaseClient';
import { shrinkPhoto } from './shrinkPhoto';

const ENDING = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png', 'image/gif': 'gif' };

// Shrinks a photo on the person's own device, uploads it and returns its public address.
export async function uploadMedia(file, folder = 'avatars') {
  if (!file) return null;
  // Redrawing a GIF would stop it moving, so GIFs go up as they are.
  const photo = file.type === 'image/gif' ? file : await shrinkPhoto(file, { max: folder === 'avatars' ? 1000 : 1600, keepClear: true });
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ENDING[photo.type]}`;
  // Every upload gets a new name, so browsers can keep it for a year.
  const { error } = await supabase.storage.from('media').upload(path, photo, { contentType: photo.type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}
