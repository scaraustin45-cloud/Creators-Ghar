import { useRef, useState } from 'react';
import HouseWalk from './HouseWalk';
import JoinButton from './JoinButton';
import Dashboard from './Dashboard';
import Jobs from './Jobs';
import Talent from './Talent';
import { MODEL_CREDITS } from '../data/credits';
import Inbox from './Inbox';
import { isNepali, setLang, t } from '../lib/lang';
import { isLight, pickHouse } from '../house/power';
import { LanguageButton } from './Language';
import NotificationBell from './NotificationBell';
import Face from './Face';
import Dock from './Dock';
import { onPhone } from '../lib/place';
import { CursorFX, Fly, Split, useFlyIn } from './Effects';

const CATS = [['Video Editing', /video edit/i], ['Thumbnail Design', /thumbnail/i], ['Graphic Design', /graphic|design/i], ['Motion Graphics', /motion/i], ['Social Media Management', /social/i], ['Photography & Videography', /photo|camera|videograph|drone/i], ['Scriptwriting', /script|writ/i], ['Web Development', /web|develop/i]];
const TILES = ['video', 'thumbnail', 'graphic', 'motion', 'social', 'camera', 'writing', 'web']; // public/crafts/tile-*.webp, same order

const HEADS = {
  freelancers: ['Find a freelancer', 'Open a profile to see their work, then send them an offer.'],
  jobs: ['Find work', 'Open jobs from creators. Apply to the ones that fit you.'],
  bookings: ['My dashboard', 'Your profile, your offers and the work in progress.'],
};
const HOW = [
  ['For creators', 'I want to hire', ['Create an account', 'Post a job, or pick a freelancer', 'Agree on the price and date in chat', 'Get the work and give stars']],
  ['For freelancers', 'I want work', ['Create your profile and add your work', 'Apply for jobs you like', 'Agree on the price and date in chat', 'Deliver, and the creator pays you']],
];

export default function Home({ user, people, stars, onInfo, freshJob, onPerson, onLogout, onJoin, onPostJob, youtube, creators, jobs, bookings, profile, onEditProfile, onEditJob, onDeleteJob, onNews, unseen, onChat, place, onOpen, onStatus, onApply }) {
  useFlyIn();
  const { tab, home, goHome, toMarket } = place;
  const [cat, setCat] = useState(null);
  const [side, setSide] = useState(0); // which half of "How it works" a phone shows
  const inCraft = (i) => creators.filter((c) => CATS[i][1].test([c.role, c.category, ...(c.skills || [])].join(' ')));
  const talent = cat === null ? creators : inCraft(cat);
  const walk = useRef(null);
  const pickCraft = (i) => { setCat(i); onOpen('freelancers'); if (!onPhone()) requestAnimationFrame(toMarket); };
  const go = (next) => { onOpen(next); if (!onPhone()) document.getElementById('marketplace')?.scrollIntoView(); };
  const [title, line] = HEADS[tab];

  const openBooking = (id) => { go('bookings'); setTimeout(() => document.getElementById(`booking-${id}`)?.scrollIntoView({ block: 'center' }), 500); };

  return (
    <>
      <header className="bar">
        <a href="#" className="brand" onClick={(e) => { if (onPhone()) { e.preventDefault(); goHome(); } }}>Creators <b>Ghar</b></a>
        <nav><a href="#marketplace" onClick={() => onOpen('freelancers')}>{t('Talent')}</a><a href="#marketplace" onClick={() => onOpen('jobs')}>{t('Opportunities')}</a><button type="button" onClick={() => walk.current?.walkTo(0)}>{t('Crafts')}</button><a href="#how">{t('How it works')}</a><a href={youtube} target="_blank" rel="noreferrer">MrXetri</a></nav>
        <div className="actions">
          <LanguageButton />
          {user ? (<><Inbox key={`dm-${user.id}`} me={user.id} people={people} bookings={bookings} unseen={unseen} onChat={onChat} /><NotificationBell key={user.id} userId={user.id} onNews={onNews} onOpen={openBooking} onChat={(id) => { go('bookings'); onChat(id); }} /><button className="who" title={t('My dashboard')} aria-label={t('My dashboard')} onClick={() => go('bookings')}><Face name={profile?.full_name || user.name} photo={profile?.avatar_url} /><span>{t('My dashboard')}</span></button><button className="link logout" onClick={onLogout}>{t('Log out')}</button></>) : <button className="link" onClick={() => onJoin('Login')}>{t('Log in')}</button>}
        </div>
      </header>

      <main data-screen={home ? 'home' : 'market'}>
        <HouseWalk ref={walk} names={CATS.map(([name]) => t(name))} onPick={pickCraft} onOpen={go}>
          <h1 aria-label={t('Hire Nepal’s creative people, or get hired.')}><Split text={t('Hire Nepal’s creative people, or get hired.')} /></h1>
          <p>{t('Creators Ghar is where YouTubers and brands find video editors, designers, camera people and writers.')}</p>
          <div className="row">{[['Creator', 'Join as a creator', 'See freelancers', 'freelancers'], ['Freelancer', 'Join as a freelancer', 'See open jobs', 'jobs']].map(([role, join, look, next]) => <JoinButton key={role} role={role} line={t(user ? look : join)} onClick={() => (user ? go(next) : onJoin(role))} />)}</div>
        </HouseWalk>

        <div className="ticker" aria-hidden="true"><div>{[...CATS, ...CATS].map(([name], i) => <span key={i}>{t(name)}</span>)}</div></div>

        <section className="wrap tiles">
          <h2>{t('What do you need?')}</h2>
          <ul>{CATS.map(([name], i) => <li key={name}><button type="button" onClick={() => pickCraft(i)}><img src={`/crafts/tile-${TILES[i]}.webp`} alt="" width="480" height="320" loading="lazy" decoding="async" /><span>{t(name)}</span></button></li>)}</ul>
        </section>

        <section id="how" className="wrap how">
          <h2 aria-label={t('How it works')}><Fly text={t('How it works')} letters /></h2>
          <div className="how-pick" role="group" aria-label={t('What do you want to do?')}>{HOW.map(([who, want], i) => <button key={who} type="button" aria-pressed={side === i} onClick={() => setSide(i)}>{t(want)}</button>)}</div>
          {HOW.map(([who, , steps], i) => (
            <div key={who} className="how-side" data-picked={side === i}><h3 aria-label={t(who)}><Fly text={t(who)} /></h3><ol>{steps.map((s) => <li key={s} aria-label={t(s)}><span><Fly text={t(s)} /></span></li>)}</ol></div>
          ))}
        </section>

        <section id="marketplace" className="wrap">
          <div className="head">
            <div><h2>{t(title)}</h2>{(user || tab !== 'bookings') && <p>{t(line)}</p>}</div>
            {tab === 'jobs' && <button className="btn small" onClick={onPostJob}>{t('Post a job')}</button>}
            <div className="tabs">{[['freelancers', 'Freelancers'], ['jobs', 'Jobs'], ['bookings', 'My dashboard']].map(([k, label]) => <button key={k} aria-pressed={tab === k} onClick={() => onOpen(k)}>{t(label)}</button>)}</div>
          </div>

          {tab === 'freelancers' && (<>
            <div className="kinds" role="group" aria-label={t('Skill')}><button type="button" aria-pressed={cat === null} onClick={() => setCat(null)}>{t('Everyone')}</button>{CATS.map(([name], i) => (cat === i || inCraft(i).length > 0) && <button key={name} type="button" aria-pressed={cat === i} onClick={() => setCat(i)}>{t(name)}</button>)}</div>
            {!talent.length && <p className="empty">{t('No one is listed in this craft yet.')} <button className="link" onClick={() => onJoin('Freelancer')}>{t('Create the first profile')}</button></p>}
            <Talent people={talent} stars={stars} onView={onPerson} />
          </>)}

          {tab === 'jobs' && <Jobs key={freshJob?.at} jobs={jobs} me={user?.id} people={people} fresh={freshJob} onPerson={onPerson} bookings={bookings} onApply={onApply} onOpen={() => go('bookings')} onEdit={onEditJob} onDelete={onDeleteJob} />}

          {tab === 'bookings' && <Dashboard user={user} profile={profile} people={people} jobs={jobs} onPerson={onPerson} bookings={bookings} unseen={unseen} onChat={onChat} onStatus={onStatus} onEdit={onEditProfile} onLogin={() => onJoin('Login')} onJoin={() => onJoin('Freelancer')} onOpen={go} onLogout={onLogout} />}
        </section>

        <section className="wrap why">
          <h2>{t('Why Creators Ghar')}</h2>
          <ul>{[['Made for Nepal', 'A marketplace focused on Nepali creators and freelancers.'], ['Direct connections', 'Creators and freelancers talk to each other.'], ['Budgets in NPR', 'Rates and budgets are stated in rupees.'], ['Room to grow', 'New freelancers can list their work and apply.'], ['A creative community', 'Built around people who make things.']].map(([what, why]) => <li key={what}><b>{t(what)}</b><span>{t(why)}</span></li>)}</ul>
        </section>

        <section className="cta wrap">
          <h2>{t('Your next big opportunity starts here.')}</h2>
          <div className="row"><button className="btn" onClick={() => (user ? go('freelancers') : onJoin('Freelancer'))}>{user ? t('Find a freelancer') : t('Join Creators Ghar')}</button><button className="btn ghost" onClick={() => go('jobs')}>{t('See open jobs')}</button></div>
        </section>

        <div className="wrap prefs">
          <div role="group" aria-label={t('Language')}><span>{t('Language')}</span><button type="button" lang="ne" aria-pressed={isNepali()} onClick={() => setLang('ne').catch(() => {})}>नेपाली</button><button type="button" lang="en" aria-pressed={!isNepali()} onClick={() => setLang('en')}>English</button></div>
          <div role="group" aria-label={t('House')}><span>{t('House')}</span>{[['3d', 'Live 3D'], ['pictures', 'Pictures, faster']].map(([kind, label]) => <button key={kind} type="button" aria-pressed={isLight() === (kind === 'pictures')} onClick={() => pickHouse(kind)}>{t(label)}</button>)}</div>
          <div>{[['privacy', 'Privacy'], ['terms', 'Terms'], ['contact', 'Contact us']].map(([page, label]) => <a key={page} href={`#${page}`} onClick={(e) => { e.preventDefault(); onInfo(page); }}>{t(label)}</a>)}</div>
        </div>

        <details className="wrap credits">
          <summary>{t('3D model credits')}</summary>
          <p>{t('The cameras, computers and gear in the house are by these makers, shared under {licence}. We resized, simplified and recoloured them. Brand names belong to their owners, who are not connected with Creators Ghar.', { licence: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> })}</p>
          <ul>{MODEL_CREDITS.map(([name, maker, id]) => <li key={id}>{t('{name} by {maker}', { name: <a href={`https://sketchfab.com/3d-models/${id}`} target="_blank" rel="noreferrer">{name}</a>, maker })}</li>)}</ul>
        </details>
      </main>

      <Dock here={home ? 'home' : tab} me={user && { name: profile?.full_name || user.name, photo: profile?.avatar_url }} onHome={goHome} onOpen={go} onPost={onPostJob} />
      <button className="btn fab" onClick={onPostJob}>{t('+ Post a job')}</button>
      <CursorFX />
    </>
  );
}