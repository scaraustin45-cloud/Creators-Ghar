// Tapped instead of typed on the profile form. Each list goes with the main roles that match its words.
const SKILLS = [
  [/video edit/i, ['Premiere Pro', 'DaVinci Resolve', 'CapCut', 'Final Cut Pro', 'Reels and Shorts', 'Color grading', 'Subtitles', 'Sound design']],
  [/thumbnail|graphic design/i, ['Photoshop', 'Illustrator', 'Canva', 'Figma', 'Thumbnails', 'Logos', 'Posters', 'Social media posts']],
  [/camera|drone|photo/i, ['Weddings', 'Product photos', 'Events', 'Drone shots', 'Gimbal', 'Interviews', 'Lighting', 'Photo editing']],
  [/motion/i, ['After Effects', 'Blender', 'Logo animation', 'Explainer videos', 'Intros and outros', 'Lyric videos']],
  [/social/i, ['Facebook pages', 'Instagram', 'TikTok', 'YouTube channels', 'Content calendar', 'Captions', 'Facebook ads']],
  [/script|writ/i, ['YouTube scripts', 'Ad copy', 'Nepali writing', 'English writing', 'Research', 'Voice-over', 'Storytelling']],
  [/web|app/i, ['WordPress', 'React', 'Online shops', 'Landing pages', 'Mobile apps', 'SEO', 'Figma']],
];
export const MAX_SKILLS = 12;
// Adds typed skills, split at commas, without repeats.
export function addSkills(skills, text) {
  const next = [...skills];
  for (const part of text.split(',')) {
    const skill = part.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (skill && next.length < MAX_SKILLS && !next.some((s) => s.toLowerCase() === skill.toLowerCase())) next.push(skill);
  }
  return next;
}
export const skillsFor = (role) => SKILLS.filter(([shape]) => shape.test(role)).flatMap(([, list]) => list);
