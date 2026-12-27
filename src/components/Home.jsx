import { useRef, useState } from 'react';
import HouseWalk from './HouseWalk';
import JoinButton from './JoinButton';
import Dashboard from './Dashboard';
import Jobs from './Jobs';
import Talent from './Talent';
import { MODEL_CREDITS } from '../data/credits';
import Inbox from './Inbox';
import NotificationBell from './NotificationBell';
import Face from './Face';
import { CursorFX, Fly, Split, useFlyIn } from './Effects';

const CATS = [['Video Editing', /video edit/i], ['Thumbnail Design', /thumbnail/i], ['Graphic Design', /graphic|design/i], ['Motion Graphics', /motion/i], ['Social Media Management', /social/i], ['Photography & Videography', /photo|camera|videograph|drone/i], ['Scriptwriting', /script|writ/i], ['Web Development', /web|develop/i]];

export default function Home({ user, people, freshJob, onPerson, onLogout, onJoin, onPostJob, youtube, creators, jobs, bookings, profile, onEditProfile, onEditJob, onDeleteJob, onNews, unseen, onChat, tab, setTab, onStatus, onApply }) {
  useFlyIn();
  const [cat, setCat] = useState(null);
  const talent = cat === null ? creators : creators.filter((c) => CATS[cat][1].test([c.role, c.category, ...(c.skills || [])].join(' ')));
  const walk = useRef(null);
  const pickCraft = (i) => { setCat(i); setTab('freelancers'); requestAnimationFrame(() => document.getElementById('marketplace')?.scrollIntoView({ behavior: 'instant' })); };
  const go = (next) => { setTab(next); document.getElementById('marketplace')?.scrollIntoView(); };

  const openBooking = (id) => { go('bookings'); setTimeout(() => document.getElementById(`booking-${id}`)?.scrollIntoView({ block: 'center' }), 500); };

  return (
    <>
      <header className="bar">
        <a href="#" className="brand">Creators <b>Ghar</b></a>
        <nav><a href="#marketplace" onClick={() => setTab('freelancers')}>Talent</a><a href="#marketplace" onClick={() => setTab('jobs')}>Opportunities</a><button type="button" onClick={() => walk.current?.walkTo(0)}>Crafts</button><a href="#how">How it works</a><a href={youtube} target="_blank" rel="noreferrer">MrXetri</a></nav>
        <div className="actions">
          {user ? (<><Inbox key={`dm-${user.id}`} me={user.id} people={people} bookings={bookings} unseen={unseen} onChat={onChat} /><NotificationBell key={user.id} userId={user.id} onNews={onNews} onOpen={openBooking} onChat={(id) => { go('bookings'); onChat(id); }} /><button className="who" title="My dashboard" aria-label="My dashboard" onClick={() => go('bookings')}><Face name={profile?.full_name || user.name} photo={profile?.avatar_url} /><span>My dashboard</span></button><button className="link logout" onClick={onLogout}>Log out</button></>) : <button className="link" onClick={() => onJoin('Login')}>Log in</button>}
        </div>
      </header>

      <main>
        <HouseWalk ref={walk} names={CATS.map(([name]) => name)} onPick={pickCraft}>
          <h1 aria-label="Show your work to creators and get hired."><Split text="Show your work to creators and get hired." /></h1>
          <p>Discover talented freelancers, connect with creators, and turn your creative ideas into reality.</p>
          <div className="row">{[['Creator', 'Hire talent for your project'], ['Freelancer', 'Find work and get paid']].map(([role, line]) => <JoinButton key={role} role={role} line={line} onClick={() => onJoin(role)} />)}</div>
        </HouseWalk>

        <div className="ticker" aria-hidden="true"><div>{[...CATS, ...CATS].map(([name], i) => <span key={i}>{name}</span>)}</div></div>

        <section id="how" className="wrap how">
          <h2 aria-label="How it works"><Fly text="How it works" letters /></h2>
          {[['For creators', ['Create an account', 'Post your project', 'Discover and hire freelancers', 'Receive completed work']], ['For freelancers', ['Create your profile', 'Discover available projects', 'Apply for opportunities', 'Deliver work and earn money']]].map(([who, steps]) => (
            <div key={who}><h3 aria-label={who}><Fly text={who} /></h3><ol>{steps.map((s) => <li key={s} aria-label={s}><span><Fly text={s} /></span></li>)}</ol></div>
          ))}
        </section>

        <section id="marketplace" className="wrap">
          <div className="head">
            <h2>{tab === 'jobs' ? 'Featured opportunities' : tab === 'bookings' ? 'My dashboard' : 'Talent'}</h2>
            {tab === 'jobs' && <button className="btn small" onClick={onPostJob}>Post a job</button>}
            <div className="tabs">{[['freelancers', 'Freelancers'], ['jobs', 'Jobs'], ['bookings', 'My dashboard']].map(([k, label]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>)}</div>
          </div>

          {tab === 'freelancers' && (<>
            {cat !== null && <button className="link" onClick={() => setCat(null)}>Showing {CATS[cat][0]}. Show everyone</button>}
            {!talent.length && <p className="empty">No one is listed in this craft yet. <button className="link" onClick={() => onJoin('Freelancer')}>Create the first profile</button></p>}
            <Talent people={talent} onView={onPerson} />
          </>)}

          {tab === 'jobs' && <Jobs key={freshJob?.at} jobs={jobs} me={user?.id} people={people} fresh={freshJob} onPerson={onPerson} bookings={bookings} onApply={onApply} onOpen={() => go('bookings')} onEdit={onEditJob} onDelete={onDeleteJob} />}

          {tab === 'bookings' && <Dashboard user={user} profile={profile} people={people} jobs={jobs} onPerson={onPerson} bookings={bookings} unseen={unseen} onChat={onChat} onStatus={onStatus} onEdit={onEditProfile} onLogin={() => onJoin('Login')} onLogout={onLogout} />}
        </section>

        <section className="wrap why">
          <h2>Why Creators Ghar</h2>
          <ul>{[['Made for Nepal', 'A marketplace focused on Nepali creators and freelancers.'], ['Direct connections', 'Creators and freelancers talk to each other.'], ['Budgets in NPR', 'Rates and budgets are stated in rupees.'], ['Room to grow', 'New freelancers can list their work and apply.'], ['A creative community', 'Built around people who make things.']].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
        </section>

        <section className="cta wrap">
          <h2>Your Next Big Opportunity Starts Here.</h2>
          <div className="row"><button className="btn" onClick={() => onJoin('Freelancer')}>Join Creators Ghar</button><button className="btn ghost" onClick={() => go('jobs')}>Explore Opportunities</button></div>
        </section>

        <details className="wrap credits">
          <summary>3D model credits</summary>
          <p>The cameras and gear in the house are by these makers, shared under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. We resized, simplified and recoloured them. Brand names belong to their owners, who are not connected with Creators Ghar.</p>
          <ul>{MODEL_CREDITS.map(([name, maker, id]) => <li key={id}><a href={`https://sketchfab.com/3d-models/${id}`} target="_blank" rel="noreferrer">{name}</a> by {maker}</li>)}</ul>
        </details>
      </main>

      <button className="btn fab" onClick={onPostJob}>+ Post a job</button>
      <CursorFX />
    </>
  );
}