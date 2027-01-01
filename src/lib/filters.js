// People type their city and price freely ("pokhara", "Pokhara, Nepal", "500-1000", "NPR 3.5k / day"), so these read what they meant.
const CITIES = [
  ['Kathmandu', /kathmandu|\bktm\b|काठमाड/], ['Pokhara', /pokhara|पोखरा/], ['Lalitpur', /lalitpur|\bpatan\b|ललितपुर|पाटन/], ['Bhaktapur', /bhaktapur|भक्तपुर/],
  ['Chitwan', /chitwan|bharatpur|चितवन|भरतपुर/], ['Butwal', /butwal|बुटवल/], ['Biratnagar', /biratnagar|विराटनगर|बिराटनगर/], ['Birgunj', /birgunj|birganj|वीरगन्ज|वीरगञ्ज|बिरगंज/],
  ['Dharan', /dharan|धरान/], ['Nepalgunj', /nepalgunj|nepalganj|नेपालगन्ज|नेपालगञ्ज/], ['Hetauda', /hetauda|हेटौ/], ['Itahari', /itahari|इटहरी/], ['Janakpur', /janakpur|जनकपुर/], ['Dhangadhi', /dhangadhi|धनगढी/],
];
export function cityOf(text) {
  const typed = String(text || '').normalize('NFC').trim(), small = typed.toLowerCase();
  const known = CITIES.map(([name, shape]) => [small.search(shape), name]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0])[0];
  if (known) return known[1];
  const first = typed.split(',')[0].trim();
  return !first || /^(nepal|नेपाल)$/i.test(first) ? null : first[0].toUpperCase() + first.slice(1);
}

const latin = (text) => String(text || '').normalize('NFC').replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x966);
const TIMES = (unit) => (/^(k|thousand|ha[jz]ar|हजार)/i.test(unit) ? 1000 : /^(lakh|lac|लाख)/i.test(unit) ? 100000 : 1);
const AMOUNT = String.raw`(\d[\d,]*(?:\.\d+)?)\s*(k(?![a-z])|thousand|ha[jz]ar|हजार|lakhs?|lac|लाख)?`;
const RANGE = new RegExp(String.raw`(npr|rs\.?|रु\.?)?\s*${AMOUNT}(?:\s*(?:-|–|to|देखि)\s*(?:npr|rs\.?|रु\.?)?\s*${AMOUNT})?`, 'gi');
const rupees = (digits, unit) => Number(digits.replace(/,/g, '')) * TIMES(unit || '');

// The lowest and highest price in the text, or null when there is none. A number after NPR or Rs wins over others ("2 videos for Rs 5000").
export function priceOf(text) {
  const seen = [...latin(text).matchAll(RANGE)].map(([, sign, a, aUnit, b, bUnit]) => {
    const high = b ? rupees(b, bUnit) : 0, low = rupees(a, aUnit || (b && Number(a) < Number(b) ? bUnit : ''));
    return { sign, low, high: Math.max(low, high) };
  }).filter((p) => p.high >= 50);
  const best = seen.find((p) => p.sign) || seen[0];
  return best ? { low: best.low, high: best.high } : null;
}

// "video editor under 5000" is a search for "video editor" with a price limit.
const LIMITS = [
  new RegExp(String.raw`(?:^|\s)(?:under|below|less than|up ?to|max(?:imum)?|within|<)\s*(?:npr|rs\.?|रु\.?)?\s*${AMOUNT}(?=\s|$)`, 'i'),
  new RegExp(String.raw`(?:^|\s)(?:npr|rs\.?|रु\.?)?\s*${AMOUNT}\s*(?:भन्दा कम|भन्दा मुनि|सम्म|samma|bhanda kam)(?=\s|$)`, 'i'),
];
export function splitPrice(query) {
  const text = latin(query);
  for (const shape of LIMITS) {
    const found = shape.exec(text), under = found && rupees(found[1], found[2]);
    if (under >= 50) return { words: text.replace(found[0], ' ').replace(/\s+/g, ' ').trim(), under };
  }
  return { words: query, under: 0 };
}
