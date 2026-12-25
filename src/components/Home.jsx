import { useRef, useState } from 'react';
import HouseWalk from './HouseWalk';
import JoinButton from './JoinButton';
import { CursorFX, Fly, Split, useFlyIn } from './Effects';

const CATS = [['Video Editing', /video edit/i], ['Thumbnail Design', /thumbnail/i], ['Graphic Design', /graphic|design/i], ['Motion Graphics', /motion/i], ['Social Media Management', /social/i], ['Photography & Videography', /photo|camera|videograph|drone/i], ['Scriptwriting', /script|writ/i], ['Web Development', /web|develop/i]];
const NEXT = { pending: [['Accept', 'accepted'], ['Reject', 'rejected']], accepted: [['Mark delivered', 'delivered']], delivered: [['Complete and rate 5★', 'completed', 5]] };

export default function Home({ user, onLogout, onJoin, onPostJob, youtube, creators, jobs, deals, tab, setTab, onStatus, onView, onApply }) {
  useFlyIn();
  const [cat, setCat] = useState(null);
  const talent = cat === null ? creators : creators.filter((c) => CATS[cat][1].test([c.role, c.category, ...(c.skills || [])].join(' ')));
  const walk = useRef(null);
  const pickCraft = (i) => { setCat(i); setTab('freelancers'); requestAnimationFrame(() => document.getElementById('marketplace')?.scrollIntoView({ behavior: 'instant' })); };
  const go = (next) => { setTab(next); document.getElementById('marketplace')?.scrollIntoView(); };

  return (
    <>
      <header className="bar">
        <a href="#" className="brand">Creators <b>Ghar</b></a>
        <nav><a href="#marketplace" onClick={() => setTab('freelancers')}>Talent</a><a href="#marketplace" onClick={() => setTab('jobs')}>Opportunities</a><button type="button" onClick={() => walk.current?.walkTo(0)}>Crafts</button><a href="#how">How it works</a><a href={youtube} target="_blank" rel="noreferrer">MrXetri</a></nav>
        <div className="actions">
          {user ? (<><span className="who" title={user.name}><i>{user.name[0].toUpperCase()}</i>{user.name}</span><button className="link" onClick={() => go('bookings')}>My dashboard</button><button className="link" onClick={onLogout}>Log out</button></>) : <button className="link" onClick={() => onJoin('Login')}>Log in</button>}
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
            <h2>{tab === 'jobs' ? 'Featured opportunities' : tab === 'bookings' ? 'Your bookings' : 'Talent'}</h2>
            {tab === 'jobs' && <button className="btn small" onClick={onPostJob}>Post a job</button>}
            <div className="tabs">{[['freelancers', 'Freelancers'], ['jobs', 'Jobs'], ['bookings', 'Bookings']].map(([k, label]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>)}</div>
          </div>

          {tab === 'freelancers' && (<>
            {cat !== null && <button className="link" onClick={() => setCat(null)}>Showing {CATS[cat][0]}. Show everyone</button>}
            {!talent.length && <p className="empty">No one is listed in this craft yet. <button className="link" onClick={() => onJoin('Freelancer')}>Create the first profile</button></p>}
            <div className="people">{talent.map((c) => (
              <article key={c.id}>
                {c.avatarUrl ? <img src={c.avatarUrl} alt="" loading="lazy" decoding="async" /> : <span className="face">{c.name?.[0]}</span>}
                <h3>{c.name}{!c.isDbProfile && <em>Sample</em>}</h3>
                <p>{c.role}<br />{c.location}</p>
                <footer><strong>{c.rate}</strong><button className="btn ghost small" onClick={() => onView(c)}>View and book</button></footer>
              </article>
            ))}</div>
          </>)}

          {tab === 'jobs' && <div className="jobs">{jobs.map((j) => (
            <article key={j.id}>
              <div><h3>{j.title}{!String(j.id).startsWith('job-') && <em>Sample</em>}</h3><p>{j.tag}, posted by {j.creator}</p><p>{j.shootDate ? `Shoot date ${j.shootDate}` : 'Flexible date'}</p></div>
              <strong>{j.budget}</strong>
              <button className="btn small" onClick={() => onApply(j)}>Apply</button>
            </article>
          ))}</div>}

          {tab === 'bookings' && <div className="jobs">
            {!deals.length && <p className="empty">No bookings to show yet. Private bookings arrive with secure accounts.</p>}
            {deals.map((d) => (
              <article key={d.id}>
                <div><h3>{d.freelancer_name} and {d.client_name}</h3><p>{d.project_details}</p><p>Status: {d.status || 'pending'}</p></div>
                <strong>{d.offered_budget && `NPR ${d.offered_budget}`}</strong>
                <span className="row">{(NEXT[d.status || 'pending'] || []).map(([label, status, rating]) => <button key={status} className="btn ghost small" onClick={() => onStatus(d.id, status, rating)}>{label}</button>)}</span>
              </article>
            ))}
          </div>}
        </section>

        <section className="wrap why">
          <h2>Why Creators Ghar</h2>
          <ul>{[['Made for Nepal', 'A marketplace focused on Nepali creators and freelancers.'], ['Direct connections', 'Creators and freelancers talk to each other.'], ['Budgets in NPR', 'Rates and budgets are stated in rupees.'], ['Room to grow', 'New freelancers can list their work and apply.'], ['A creative community', 'Built around people who make things.']].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
        </section>

        <section className="cta wrap">
          <h2>Your Next Big Opportunity Starts Here.</h2>
          <div className="row"><button className="btn" onClick={() => onJoin('Freelancer')}>Join Creators Ghar</button><button className="btn ghost" onClick={() => go('jobs')}>Explore Opportunities</button></div>
        </section>
      </main>

      <button className="btn fab" onClick={onPostJob}>+ Post a job</button>
      <CursorFX />
    </>
  );
}