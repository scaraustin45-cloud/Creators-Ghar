import { cloneElement, isValidElement, useSyncExternalStore } from 'react';

// The site is written in English; `t` swaps in Nepali. The Nepali words are only downloaded when someone picks Nepali.
const KEY = 'cg_lang', FONT = 'https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600&family=Rozha+One&display=swap';
const listeners = new Set();
let lang = 'en', words = null;

const saved = () => { try { const l = localStorage.getItem(KEY); return l === 'ne' || l === 'en' ? l : null; } catch { return null; } };
export const hasChosen = () => saved() !== null;

export async function setLang(next, keep = true) {
  if (next === 'ne' && !words) {
    words = await import('./nepali');
    if (!document.getElementById('nepali-font')) document.head.append(Object.assign(document.createElement('link'), { id: 'nepali-font', rel: 'stylesheet', href: FONT }));
  }
  lang = next;
  if (keep) try { localStorage.setItem(KEY, next); } catch { /* storage is off: asked again next time */ }
  document.documentElement.lang = next;
  document.title = t('Creators Ghar: Hire Nepali Creators and Freelancers');
  listeners.forEach((tell) => tell());
}
// Runs before the first drawing, so a Nepali visitor never sees English flash by.
export const startLang = () => (saved() === 'ne' ? setLang('ne').catch(() => {}) : Promise.resolve());

const listen = (tell) => { listeners.add(tell); return () => listeners.delete(tell); };
export const useLang = () => useSyncExternalStore(listen, () => lang);
export const isNepali = () => lang === 'ne';
// Browsers often have no Nepali month names, so ours are used.
export const showDate = (day, year = true) => (lang === 'ne'
  ? `${words.MONTHS[day.getMonth()]} ${day.getDate()}${year ? `, ${day.getFullYear()}` : ''}`
  : day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year && { year: 'numeric' }) }));

function translate(text) {
  if (lang !== 'ne' || !text) return text;
  if (words.NEPALI[text]) return words.NEPALI[text];
  for (const [shape, nepali] of words.SENTENCES) {
    const found = shape.exec(text);
    if (found) return nepali.replace(/\{(\d)\}/g, (_, i) => found[i]);
  }
  return text;
}

export const localPrice = (text) => (lang === 'ne' && text ? words.NEPALI[text] ?? words.price(text) : text);

// t('Hire {name}', { name }) fills the gaps. A gap can also be a piece of the page, such as a button.
export function t(text, gaps) {
  const said = translate(text);
  if (!gaps) return said;
  const parts = said.split(/\{(\w+)\}/).map((part, i) => (i % 2 ? gaps[part] : part));
  if (!parts.some(isValidElement)) return parts.join('');
  return parts.map((part, i) => (isValidElement(part) ? cloneElement(part, { key: i }) : part));
}
