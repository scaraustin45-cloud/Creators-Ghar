export const MAX_WORKS = 60;

const YOUTUBE = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|(shorts)\/|live\/|embed\/))([\w-]{11})(?![\w-])/i;

// A work is a photo address or a YouTube link.
export function workOf(url) {
  const [, short, video] = YOUTUBE.exec(url || '') || [];
  return video ? { url, video, tall: Boolean(short), thumb: `https://i.ytimg.com/vi/${video}/hqdefault.jpg` } : { url, thumb: url };
}

// The tidy link to save, or nothing when it is not a YouTube video.
export function videoLink(text) {
  const { video, tall } = workOf(text.trim());
  return video && (tall ? `https://www.youtube.com/shorts/${video}` : `https://youtu.be/${video}`);
}
