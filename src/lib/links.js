// Web links that people type in.
export const MAX_LINKS = 5;

// The full address, or null when it is not a normal web link.
export function webLink(text) {
  const typed = text.trim();
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`);
    if (!/^https?:$/.test(url.protocol) || !/^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname) || url.username || /[\s<>"]/.test(url.href) || url.href.length > 480) return null;
    return url.href;
  } catch { return null; }
}
export const siteOf = (link) => new URL(link).hostname.replace(/^(www|m)\./, '');

// Uses the phone's share sheet, or copies the link. Gives back what to tell the person.
export async function shareLink(title, hash) {
  const url = `${window.location.origin}/#${hash}`;
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { navigator.share({ title, url }).catch(() => {}); return ''; }
  try { await navigator.clipboard.writeText(url); return 'Link copied'; } catch { return url; }
}
