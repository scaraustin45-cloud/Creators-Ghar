import { inCraft, wordsOf } from './crafts';
import { cityOf } from './filters';
import { t } from './lang';

// What people type, and the crafts they mean (numbers from crafts.js). English, Nepali and Roman Nepali.
const MEANS = [
  [/^(video|edit|vlog|youtub|premiere|davinci|capcut|colou?r|भिडियो|एडिट|सम्पादन)/, [0]],
  [/^(reel|short|tiktok|रिल|टिकटक)/, [0, 4]],
  [/^(thumb|थम्बनेल)/, [1]],
  [/^(design|graphic|logo|poster|banner|brand|flyer|packag|photoshop|canva|डिजाइन|ग्राफिक|लोगो|पोस्टर|ब्यानर)/, [1, 2]],
  [/^(motion|animat|intro|after|explainer|एनिमेसन|मोसन)/, [3]],
  [/^(social|facebook|instagram|insta|page|market|सामाजिक|फेसबुक|इन्स्टाग्राम)/, [4]],
  [/^(photo|camera|cinemat|videograph|drone|shoot|video|event|फोटो|क्यामेरा|ड्रोन|खिच्ने|भिडियो)/, [5]],
  [/^(wedding|bihe|bibaha|बिहे|विवाह)/, [0, 5]],
  [/^(script|writ|content|caption|story|copy|लेख|स्क्रिप्ट|कथा)/, [6]],
  [/^(web|site|develop|app|code|coding|programm|shop|वेब|एप)/, [7]],
];
const FILLER = new Set('a an and the for my me i in of to with need want looking who can someone person people hire from मा को का की लागि चाहियो चाहिन्छ मलाई एक जना र ma ko lagi chahiyo malai'.split(' '));

const clean = (text) => String(text || '').normalize('NFC').toLowerCase();
const meaning = (word) => MEANS.flatMap(([shape, crafts]) => (shape.test(word) ? crafts : []));

// Gives back a test for one search. Every word has to fit: "wedding pokhara" is a wedding person in Pokhara.
function finder(query) {
  const words = clean(query).split(/[\s,.;:!?/&()"'’]+/).filter((w) => w && !FILLER.has(w)).map((w) => [w, meaning(w)]);
  return (text, craftWords) => {
    const all = clean(text);
    return words.every(([word, crafts]) => all.includes(word) || crafts.some((i) => inCraft(i, craftWords)));
  };
}
export function findPeople(people, query) {
  const fits = finder(query);
  return people.filter((p) => fits([p.name, wordsOf(p), t(p.role), p.location, cityOf(p.location), t(cityOf(p.location)), p.isDbProfile ? p.bio : ''].join(' '), wordsOf(p)));
}
export function findJobs(jobs, query) {
  const fits = finder(query);
  return jobs.filter((j) => fits([j.title, j.jobId ? '' : t(j.title), j.tag, t(j.tag), j.creator, j.description].join(' '), `${j.tag} ${j.title}`));
}
