import { kindOf } from '../lib/kinds';
import { t } from '../lib/lang';
import { money } from '../lib/profile';
import Stars from './Stars';
import { workOf } from '../lib/works';

// People in the same craft share a room, so each one gets a different corner of it: [zoom, focus point].
const CORNERS = [[1, '50% 50%'], [1.9, '76% 58%'], [1.9, '22% 62%'], [1.7, '56% 88%']];

// The person's photo pops up out of the card on hover, on keyboard focus, and in the middle of a phone screen.
export default function Talent({ people, stars, onView }) {
  const seen = {};
  const cards = people.map((c) => {
    const room = kindOf(`${c.role} ${c.category}`)[1], sample = c.portfolioUrls?.[0];
    if (sample) { const { thumb, video } = workOf(sample); return { c, cover: thumb, corner: video ? [1.36, '50% 50%'] : CORNERS[0] }; }
    seen[room] = (seen[room] ?? -1) + 1;
    return { c, cover: `/crafts/${room}.webp`, corner: CORNERS[seen[room] % CORNERS.length] };
  });
  return (
    <div className="people">
      {cards.map(({ c, cover, corner: [zoom, focus] }) => (
        // The button inside is the keyboard way in; a click anywhere on the card does the same.
        <article key={c.id} onClick={() => onView(c)}>
          <div className="person-room"><img src={cover} alt="" loading="lazy" decoding="async" style={{ '--zoom': zoom, transformOrigin: focus }} /></div>
          <span className="person-face">{c.avatarUrl ? <img src={c.avatarUrl} alt="" loading="lazy" decoding="async" /> : <span className="face">{c.name?.[0]?.toUpperCase()}</span>}</span>
          <h3>{c.name}{!c.isDbProfile && <em>{t('Sample')}</em>}</h3>
          <p>{t(c.role)}<br />{t(c.location)}</p>
          <Stars rated={stars[c.userId]} />
          <strong>{money(c.rate)}</strong>
          <button type="button" className="btn ghost small">{t('See profile')}</button>
        </article>
      ))}
    </div>
  );
}
