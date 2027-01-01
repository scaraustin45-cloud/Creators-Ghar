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
import SearchBox from './SearchBox';
import { CRAFTS, inCraft, wordsOf } from '../lib/crafts';
import { addressOf } from '../lib/place';
import { findJobs, findPeople } from '../lib/search';
import { CursorFX, Fly, Split, useFlyIn } from './Effects';

const HEADS = {
  freelancers: ['Find a freelancer', 'Open a profile to see their work, then send them an offer.'],
  jobs: ['Find work', 'Open jobs from creators. Apply to the ones that fit you.'],
  bookings: ['My dashboard', 'Your profile, your offers and the work in progress.'],
};
const HOW = [
  ['For creators', 'I want to hire', ['Create an account', 'Post a job, or pick a freelancer', 'Agree on the price and date in chat', 'Get the work and give stars']],
  ['For freelancers', 'I want work', ['Create your profile and add your work', 'Apply for jobs you like', 'Agree on the price and date in chat', 'Deliver, and the creator pays you']],
];

// Real people come before samples, and people who show a photo and their work come first.
const worth = (p, stars) => (p.isDbProfile ? 8 : 0) + (p.avatarUrl ? 3 : 0) + (p.portfolioUrls?.length ? 3 : 0) + (stars[p.userId] ? 1 : 0);

export default function Home({ user, people, stars, emails, onInfo, freshJob, onPerson, onLogout, onJoin, onPostJob, youtube, creators, jobs, bookings, profile, onEditProfile, onJob, onEditJob, onDeleteJob, onNews, unseen, onChat, place, onOpen, onStatus, onApply }) {
  useFlyIn();
  const { tab, home, goHome } = place;
  const [craft, setCraft] = useState(null);
  const [words, setWords] = useState(''); // what they searched for
  const [side, setSide] = useState(0); // which half of "How it works" a phone shows
  const walk = useRef(null);
  const found = findPeople(creators, words), fitting = findJobs(jobs, words), jobsFound = freshJob ? jobs.filter((j) => fitting.includes(j) || j.jobId === freshJob.id) : fitting; // a job they just posted always shows
  const having = (i) => found.filter((c) => inCraft(i, wordsOf(c)));
  const talent = craft === null ? found : having(craft);
  const best = [...creators].sort((a, b) => worth(b, stars) - worth(a, stars)).slice(0, 4);

  const go = (next) => { setWords(''); onOpen(next); };
  const pickCraft = (i) => { setCraft(i); go('freelancers'); };
  // Shows people first; a search that only fits jobs goes to the jobs.
  const search = (next) => { setWords(next); setCraft(null); if (home) onOpen(!findPeople(creators, next).length && findJobs(jobs, next).length ? 'jobs' : 'freelancers'); };
  const toHow = () => { if (!home) goHome(); setTimeout(() => document.getElementById('how').scrollIntoView(), home ? 0 : 150); };
  const link = (next, label) => <a href={addressOf(next)} aria-current={!home && tab === next ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go(next); }}>{t(label)}</a>;
  const [title, line] = HEADS[tab];

  const openBooking = (id) => { go('bookings'); setTimeout(() => document.getElementById(`booking-${id}`)?.scrollIntoView({ block: 'center' }), 500); };

  return (
    <>
      <header className="bar">
        <a href="#" className="brand" onClick={(e) => { e.preventDefault(); goHome(); }}>Creators <b>Ghar</b></a>
        <nav>{link('freelancers', 'Talent')}{link('jobs', 'Jobs')}<button type="button" onClick={() => walk.current?.enter()}>{t('Inside the house')}</button><button type="button" onClick={toHow}>{t('How it works')}</button><a href={youtube} target="_blank" rel="noreferrer">MrXetri</a></nav>
        <div className="actions">
          <LanguageButton />
          {user ? (<><Inbox key={`dm-${user.id}`} me={user.id} people={people} bookings={bookings} unseen={unseen} onChat={onChat} /><NotificationBell key={user.id} userId={user.id} onNews={onNews} onOpen={openBooking} onChat={(id) => { go('bookings'); onChat(id); }} /><button className="who" title={t('My dashboard')} aria-label={t('My dashboard')} onClick={() => go('bookings')}><Face name={profile?.full_name || user.name} photo={profile?.avatar_url} /><span>{t('My dashboard')}</span></button><button className="link logout" onClick={onLogout}>{t('Log out')}</button></>) : <><button className="link" onClick={() => onJoin('Login')}>{t('Log in')}</button><button className="btn small on-wide" onClick={() => onJoin('Freelancer')}>{t('Join free')}</button></>}
        </div>
      </header>

      <main data-screen={home ? 'home' : 'market'}>
        <HouseWalk ref={walk} names={CRAFTS.map(([name]) => t(name))} people={best} onPick={pickCraft} onOpen={go} onPerson={onPerson} onPost={onPostJob}>
          <h1 aria-label={t('Hire Nepal’s creative people, or get hired.')}><Split text={t('Hire Nepal’s creative people, or get hired.')} /></h1>
          <p className="on-wide">{t('Creators Ghar is where YouTubers and brands find video editors, designers, camera people and writers.')}</p>
          <SearchBox key={home} onSearch={search} />
        </HouseWalk>

        {home && <section className="wrap peek">
          <div className="head"><div><h2>{t('People ready to work')}</h2><p>{t('Open a profile to see their work, then send them an offer.')}</p></div><button type="button" className="link" onClick={() => go('freelancers')}>{t('See everyone')}</button></div>
          <Talent people={best} stars={stars} onView={onPerson} />
        </section>}

        {home && <section className="wrap peek">
          <div className="head"><div><h2>{t('Open jobs')}</h2><p>{t('Open jobs from creators. Apply to the ones that fit you.')}</p></div><button type="button" className="link" onClick={() => go('jobs')}>{t('See all jobs')}</button></div>
          <Jobs few={3} onJob={onJob} jobs={jobs} me={user?.id} people={people} onPerson={onPerson} bookings={bookings} onApply={onApply} onOpen={() => go('bookings')} onEdit={onEditJob} onDelete={onDeleteJob} />
        </section>}

        <section className="wrap tiles">
          <h2>{t('What do you need?')}</h2>
          <ul>{CRAFTS.map(([name, , tile], i) => <li key={name}><button type="button" onClick={() => pickCraft(i)}><img src={`/crafts/tile-${tile}.webp`} alt="" width="480" height="320" loading="lazy" decoding="async" /><span>{t(name)}</span></button></li>)}</ul>
        </section>

        <section id="how" className="wrap how">
          <h2 aria-label={t('How it works')}><Fly text={t('How it works')} letters /></h2>
          <div className="how-pick" role="group" aria-label={t('What do you want to do?')}>{HOW.map(([who, want], i) => <button key={who} type="button" aria-pressed={side === i} onClick={() => setSide(i)}>{t(want)}</button>)}</div>
          {HOW.map(([who, , steps], i) => (
            <div key={who} className="how-side" data-picked={side === i}><h3 aria-label={t(who)}><Fly text={t(who)} /></h3><ol>{steps.map((s) => <li key={s} aria-label={t(s)}><span><Fly text={t(s)} /></span></li>)}</ol></div>
          ))}
          <div className="row how-join">{[['Creator', 'Join as a creator', 'See freelancers', 'freelancers'], ['Freelancer', 'Join as a freelancer', 'See open jobs', 'jobs']].map(([role, join, look, next]) => <JoinButton key={role} role={role} line={t(user ? look : join)} onClick={() => (user ? go(next) : onJoin(role))} />)}</div>
        </section>

        {!home && <section id="marketplace" className="wrap">
          <div className="head">
            <div><h2>{t(title)}</h2>{(user || tab !== 'bookings') && <p>{t(line)}</p>}</div>
            {tab === 'jobs' && <button className="btn small" onClick={onPostJob}>{t('Post a job')}</button>}
          </div>
          {tab !== 'bookings' && <SearchBox key={words} value={words} onSearch={search} />}
          {words && tab === 'freelancers' && jobsFound.length > 0 && <p className="also">{t('{n} jobs fit this search too.', { n: jobsFound.length })} <button type="button" className="link" onClick={() => onOpen('jobs')}>{t('See the jobs')}</button></p>}
          {words && tab === 'jobs' && found.length > 0 && <p className="also">{t('{n} people fit this search too.', { n: found.length })} <button type="button" className="link" onClick={() => onOpen('freelancers')}>{t('See the people')}</button></p>}

          {tab === 'freelancers' && (<>
            {found.length > 0 && <div className="kinds" role="group" aria-label={t('Skill')}><button type="button" aria-pressed={craft === null} onClick={() => setCraft(null)}>{t('Everyone')}</button>{CRAFTS.map(([name], i) => (craft === i || having(i).length > 0) && <button key={name} type="button" aria-pressed={craft === i} onClick={() => setCraft(i)}>{t(name)}</button>)}</div>}
            {!talent.length && (words
              ? <div className="nobody"><p>{t('Nobody fits “{words}” yet. Post it as a job and let freelancers come to you.', { words })}</p><div className="row"><button type="button" className="btn small" onClick={onPostJob}>{t('Post a job')}</button><button type="button" className="btn ghost small" onClick={() => search('')}>{t('See everyone')}</button></div></div>
              : <p className="empty">{t('No one is listed in this craft yet.')} <button className="link" onClick={() => onJoin('Freelancer')}>{t('Create the first profile')}</button></p>)}
            <Talent people={talent} stars={stars} onView={onPerson} />
          </>)}

          {tab === 'jobs' && <Jobs key={freshJob?.at} onJob={onJob} jobs={jobsFound} searched={words} me={user?.id} people={people} fresh={freshJob} onPerson={onPerson} bookings={bookings} onApply={onApply} onOpen={() => go('bookings')} onEdit={onEditJob} onDelete={onDeleteJob} />}

          {tab === 'bookings' && <Dashboard emails={emails} user={user} profile={profile} people={people} jobs={jobs} onPerson={onPerson} bookings={bookings} unseen={unseen} onChat={onChat} onStatus={onStatus} onEdit={onEditProfile} onLogin={() => onJoin('Login')} onJoin={() => onJoin('Freelancer')} onOpen={go} onLogout={onLogout} />}
        </section>}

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