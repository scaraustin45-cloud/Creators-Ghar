// The eight kinds of work people hire for: [name, words that match, picture in public/crafts/tile-*.webp].
export const CRAFTS = [
  ['Video Editing', /video edit/i, 'video'],
  ['Thumbnail Design', /thumbnail/i, 'thumbnail'],
  ['Graphic Design', /graphic des|design/i, 'graphic'],
  ['Motion Graphics', /motion/i, 'motion'],
  ['Social Media Management', /social/i, 'social'],
  ['Photography & Videography', /photo|camera|videograph|drone/i, 'camera'],
  ['Scriptwriting', /script|writ/i, 'writing'],
  ['Web Development', /web|develop/i, 'web'],
];
export const inCraft = (i, words) => CRAFTS[i][1].test(words);
export const wordsOf = (person) => [person.role, person.category, ...(person.skills || [])].join(' ');
