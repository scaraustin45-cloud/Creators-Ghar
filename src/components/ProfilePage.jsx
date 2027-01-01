import { useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { uploadMedia } from '../lib/uploadMedia';
import { t } from '../lib/lang';
import { money, longDay, PROFILE_COLUMNS, today } from '../lib/profile';
import { MAX_WORKS, videoLink, workOf } from '../lib/works';
import { kindOf } from '../lib/kinds';
import { shareLink } from '../lib/links';
import { useScreen } from '../lib/screen';
import { onPhone } from '../lib/place';
import Face from './Face';
import Photo from './Photo';
import Stars from './Stars';
import './ProfilePage.css';

// One work, large. Arrow keys and buttons go to the next one.
function Viewer({ works, at, name, onMove, onClose, onRemove }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  useScreen(onClose, { lock: true });
  const work = works[at], move = (by) => { setAsking(false); onMove((at + by + works.length) % works.length); };
  const onKey = (e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); };
  const remove = async () => { setBusy(true); await onRemove(work.url); setBusy(false); };
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={t('Work {n} of {all} by {name}', { n: at + 1, all: works.length, name })} onKeyDown={onKey} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {work.video
        ? <iframe key={work.url} data-tall={work.tall || undefined} src={`https://www.youtube-nocookie.com/embed/${work.video}`} title={t('Video by {name}', { name })} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
        : <Photo key={work.url} src={work.url} width={onPhone() ? 1200 : undefined} alt={t('Work {n} by {name}', { n: at + 1, name })} />}
      {works.length > 1 && <><button type="button" className="viewer-move" aria-label={t('Previous work')} onClick={() => move(-1)}>‹</button><button type="button" className="viewer-move" aria-label={t('Next work')} onClick={() => move(1)}>›</button></>}
      <button type="button" className="round-close" autoFocus aria-label={t('Close this work')} onClick={onClose}>✕</button>
      <p>
        <span>{t('{n} of {all}', { n: at + 1, all: works.length })}</span>
        {work.video && <a className="link" href={work.url} target="_blank" rel="noopener noreferrer">{t('Open on YouTube')}</a>}
        {onRemove && (asking
          ? <><button type="button" className="btn small danger" disabled={busy} onClick={remove}>{busy ? t('Removing') : t('Yes, remove it')}</button><button type="button" className="link" onClick={() => setAsking(false)}>{t('Keep it')}</button></>
          : <button type="button" className="link" onClick={() => setAsking(true)}>{t('Remove')}</button>)}
      </p>
    </div>
  );
}

// Someone's own page: who they are, all their work, and the jobs they have open.
export default function ProfilePage({ person, rated, isMe, jobs, chatWith, onClose, onHire, onMessage, onEdit, onApply, onJob, onSaved }) {
  const [viewing, setViewing] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState(null); // text of the YouTube link box, or null when it is closed
  const [shared, setShared] = useState('');
  const picker = useRef(null);
  useScreen(onClose, { lock: true });

  const works = (person.portfolioUrls || []).map(workOf);
  const cover = works[0] || { thumb: `/crafts/${kindOf(`${person.role} ${person.category}`)[1]}.webp` };
  const open = jobs.filter((j) => j.jobId && j.userId === person.userId && person.userId && !(j.shootDate && j.shootDate < today()));

  // Reads the newest list first, so a second phone or tab never undoes the other's changes.
  const change = async (edit) => {
    const { data, error: failed } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', person.profileId).limit(1);
    if (failed || !data[0]) throw new Error('Your work was not saved. Check your internet and try again.');
    const { data: saved, error: refused } = await supabase.from('profiles').update({ portfolio_urls: edit(data[0].portfolio_urls || []) }).eq('id', person.profileId).select(PROFILE_COLUMNS);
    if (refused || !saved.length) throw new Error('Your work was not saved. Log in again and retry.');
    onSaved(saved[0]);
  };
  const add = async (e) => {
    const files = [...e.target.files], room = MAX_WORKS - works.length;
    e.target.value = '';
    if (!files.length) return;
    setError(files.length > room ? `A profile holds ${MAX_WORKS} works, so only the first ${Math.max(room, 0)} were added.` : '');
    const chosen = files.slice(0, Math.max(room, 0)), done = [];
    try {
      for (const file of chosen) {
        setBusy(chosen.length > 1 ? `Adding ${done.length + 1} of ${chosen.length}` : 'Adding your photo');
        done.push(await uploadMedia(file, 'portfolios'));
      }
    } catch (err) { setError(err.message); }
    try { if (done.length) await change((now) => [...done, ...now]); } catch (err) { setError(err.message); }
    setBusy('');
  };
  const addVideo = async (e) => {
    e.preventDefault();
    const url = videoLink(link);
    if (!url) { setError('That is not a YouTube video link. Open the video, tap Share, and copy the link.'); return; }
    if (works.length >= MAX_WORKS) { setError(`A profile holds ${MAX_WORKS} works. Remove one first.`); return; }
    setError(''); setBusy('Adding your video');
    try { await change((now) => [url, ...now.filter((u) => u !== url)]); setLink(null); } catch (err) { setError(err.message); }
    setBusy('');
  };
  const remove = async (url) => {
    try { await change((now) => now.filter((u) => u !== url)); } catch (err) { setError(err.message); }
    setViewing(null);
  };
  const share = async () => setShared(await shareLink(t('{name} on Creators Ghar', { name: person.name }), `profile-${person.key}`));

  return (
    <div className="page" role="dialog" aria-modal="true" aria-labelledby="page-name">
      <div className="page-cover" aria-hidden="true"><Photo src={cover.thumb} width={1200} data-video={cover.video ? true : undefined} /></div>
      <button type="button" className="round-close" autoFocus aria-label={t('Close profile')} onClick={onClose}>✕</button>
      <div className="page-in">
        <header>
          <Face name={person.name} photo={person.avatarUrl} />
          <div>
            <h2 id="page-name">{person.name}</h2>
            <p>{[t(person.role), t(person.location)].filter(Boolean).join(', ')}{!person.isDbProfile && `. ${t('This is a sample profile.')}`}</p>
            <Stars rated={rated} long />
          </div>
          <div className="row">
            {isMe && <button type="button" className="btn ghost small" onClick={onEdit}>{t('Edit details')}</button>}
            {!isMe && !person.isCreator && person.userId && <button type="button" className="btn" onClick={() => onHire(person)}>{t('Hire {name}', { name: person.name.split(' ')[0] })}</button>}
            {!isMe && chatWith && <button type="button" className="btn ghost" onClick={() => onMessage(chatWith)}>{t('Message')}</button>}
            {person.isDbProfile && <button type="button" className="btn ghost small" onClick={share}>{shared === 'Link copied' ? t(shared) : t('Share profile')}</button>}
          </div>
        </header>
        {shared && shared !== 'Link copied' && <p className="page-note">{t('Copy this link: {link}', { link: shared })}</p>}
        {!person.userId && <p className="page-note">{person.isDbProfile ? t('Not linked to an account yet, so they can’t be booked.') : t('You can look around, but samples can’t be booked.')}</p>}
        {!person.isCreator && person.rate && <p className="page-rate"><span>{t('Starting rate')}</span><strong>{money(person.rate)}</strong></p>}
        {person.bio ? <p className="page-bio">{person.isDbProfile ? person.bio : t(person.bio)}</p> : isMe && <p className="page-note page-ask">{t('People hire who they know something about. Say what you do and what you are good at.')} <button type="button" className="btn small" onClick={onEdit}>{t('Write about yourself')}</button></p>}
        {person.skills?.length > 0 && <ul className="page-skills" aria-label={t('Skills')}>{person.skills.map((s) => <li key={s}>{s}</li>)}</ul>}

        <section aria-label={t('Work')}>
          <div className="page-head">
            <h3>{isMe ? t('My work') : t('Work')}{works.length > 0 && <em>{works.length}</em>}</h3>
            {isMe && <span className="row">
              <input ref={picker} type="file" accept="image/*" multiple hidden onChange={add} />
              <button type="button" className="btn small" disabled={Boolean(busy)} onClick={() => picker.current.click()}>{t(busy) || t('Add photos')}</button>
              <button type="button" className="btn ghost small" disabled={Boolean(busy)} aria-expanded={link !== null} onClick={() => { setError(''); setLink(link === null ? '' : null); }}>{t('Add a YouTube video')}</button>
            </span>}
          </div>
          {link !== null && isMe && <form className="page-link" onSubmit={addVideo}><label>{t('YouTube link')}<input autoFocus required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/..." /></label><button className="btn small" disabled={Boolean(busy)}>{t('Add video')}</button></form>}
          {error && <p role="alert" className="page-error">{t(error)}</p>}
          {works.length > 0 ? (
            <ul className="page-works">{works.map((w, i) => (
              <li key={`${w.url}-${i}`}><button type="button" aria-label={t(w.video ? 'Open video {n}' : 'Open photo {n}', { n: i + 1 })} onClick={() => setViewing(i)}><Photo src={w.thumb} width={640} data-video={w.video ? true : undefined} />{w.video && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>}</button></li>
            ))}</ul>
          ) : <p className="page-empty">{isMe ? t('Nothing here yet. Add your best photos, designs or videos so people can see what you do.') : t('{name} has not added any work yet.', { name: person.name })}</p>}
        </section>

        {person.isCreator && (open.length > 0 || !isMe) && (
          <section aria-label={t('Open jobs')}>
            <div className="page-head"><h3>{t('Open jobs')}{open.length > 0 && <em>{open.length}</em>}</h3></div>
            {open.length ? <ul className="page-jobs">{open.map((j) => (
              <li key={j.id}><div><b><button type="button" className="job-open" onClick={() => onJob(j)}>{j.title}</button></b><span>{t(j.tag)}, {j.shootDate ? longDay(j.shootDate) : t('flexible date')}</span></div><strong>{money(j.budget)}</strong>{!isMe && <button type="button" className="btn small" onClick={() => onApply(j)}>{t('Apply')}</button>}</li>
            ))}</ul> : <p className="page-empty">{t('No open jobs right now.')}</p>}
          </section>
        )}
      </div>
      {viewing !== null && works[viewing] && <Viewer works={works} at={viewing} name={person.name} onMove={setViewing} onClose={() => setViewing(null)} onRemove={isMe ? remove : null} />}
    </div>
  );
}
