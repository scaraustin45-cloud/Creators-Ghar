import { useState } from 'react';
import HouseNetwork from './HouseNetwork';
import { CursorFX, Fly, Split, useFlyIn } from './Effects';

const CATS = [['Video Editing', /video edit/i], ['Thumbnail Design', /thumbnail/i], ['Graphic Design', /graphic|design/i], ['Motion Graphics', /motion/i], ['Social Media Management', /social/i], ['Photography & Videography', /photo|camera|videograph|drone/i], ['Scriptwriting', /script|writ/i], ['Web Development', /web|develop/i]];
const ART = [['M3 6h12v12H3zM15 10l6-3v10l-6-3', 'Cuts that keep people watching'], ['M3 5h18v14H3zM10 9l5 3-5 3z', 'Earn the click honestly'], ['M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', 'Brands, posters and posts'], ['M3 17c4 0 4-10 9-10s5 10 9 10M3 17h.1M21 17h.1M12 7h.1', 'Make ideas move'], ['M4 5h16v11H9l-5 4zM8 9h8M8 12h5', 'Plan, post and reply'], ['M3 7h4l2-2h6l2 2h4v12H3zM12 16a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7', 'Shoots, drones and events'], ['M6 3h9l4 4v14H6zM9 10h7M9 14h7M9 18h4', 'Words before the camera rolls'], ['M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', 'Sites for your channel']];
const OBJECTS = [['🎬', '🎞️', '✂️'], ['🖼️', '✨', '👆'], ['🎨', '✏️', '📐'], ['🌀', '⭐', '🔷'], ['▶️', '❤️', '💬'], ['camera', '🚁', '💡'], ['📝', '☕', '✒️'], ['💻', '⚙️', '🌐']];
const Camera = () => (
  <svg viewBox="0 0 120 90" className="camera">
    <defs><linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#55575c" /><stop offset="1" stopColor="#121316" /></linearGradient><radialGradient id="glass" cx=".35" cy=".3"><stop offset="0" stopColor="#bfe3ff" /><stop offset=".35" stopColor="#2b5c8a" /><stop offset="1" stopColor="#060a12" /></radialGradient></defs>
    <path d="M38 20l8-14h28l8 14" fill="url(#body)" /><rect x="6" y="18" width="108" height="66" rx="11" fill="url(#body)" /><rect x="6" y="30" width="26" height="54" rx="8" fill="#0d0e10" /><rect x="14" y="11" width="16" height="8" rx="3" fill="#c9cbd0" />
    <circle cx="66" cy="52" r="29" fill="#0b0c0e" stroke="#8b8e95" strokeWidth="3" /><circle cx="66" cy="52" r="21" fill="#191b1f" stroke="#3c3f46" strokeWidth="4" /><circle cx="66" cy="52" r="14" fill="url(#glass)" /><circle cx="61" cy="46" r="4" fill="#fff" opacity=".7" /><circle cx="101" cy="28" r="3.5" fill="#e5484d" />
  </svg>
);
const NEXT = { pending: [['Accept', 'accepted'], ['Reject', 'rejected']], accepted: [['Mark delivered', 'delivered']], delivered: [['Complete and rate 5★', 'completed', 5]] };

export default function Home({ user, onLogout, onJoin, onPostJob, youtube, creators, jobs, deals, tab, setTab, onStatus, onView, onApply }) {
  useFlyIn();
  const [cat, setCat] = useState(null);
  const talent = cat === null ? creators : creators.filter((c) => CATS[cat][1].test([c.role, c.category, ...(c.skills || [])].join(' ')));
  const go = (next) => { setTab(next); document.getElementById('marketplace')?.scrollIntoView(); };

  return (
    <>
      <header className="bar">
        <a href="#" className="brand">Creators <b>Ghar</b></a>
        <nav><a href="#marketplace" onClick={() => setTab('freelancers')}>Talent</a><a href="#marketplace" onClick={() => setTab('jobs')}>Opportunities</a><a href="#how">How it works</a><a href={youtube} target="_blank" rel="noreferrer">MrXetri</a></nav>
        <div className="actions">
          {user ? (<><span className="who" title={user.name}><i>{user.name[0].toUpperCase()}</i>{user.name}</span><button className="link" onClick={() => go('bookings')}>My dashboard</button><button className="link" onClick={onLogout}>Log out</button></>) : <button className="link" onClick={() => onJoin('Login')}>Log in</button>}
        </div>
      </header>

      <main>
        <section className="hero wrap">
          <div>
            <h1 aria-label="Show your work to creators and get hired."><Split text="Show your work to creators and get hired." /></h1>
            <p>Discover talented freelancers, connect with creators, and turn your creative ideas into reality.</p>
            <div className="row">{[['Creator', 'Hire talent for your project'], ['Freelancer', 'Find work and get paid']].map(([role, line]) => <button key={role} className="join" onClick={() => onJoin(role)}><span><b>Join as {role}</b><small>{line}</small></span><i>↗</i></button>)}</div>
          </div>
          <HouseNetwork />
        </section>

        <div className="ticker" aria-hidden="true"><div>{[...CATS, ...CATS].map(([name], i) => <span key={i}>{name}</span>)}</div></div>

        <section id="how" className="wrap how">
          <h2 aria-label="How it works"><Fly text="How it works" letters /></h2>
          {[['For creators', ['Create an account', 'Post your project', 'Discover and hire freelancers', 'Receive completed work']], ['For freelancers', ['Create your profile', 'Discover available projects', 'Apply for opportunities', 'Deliver work and earn money']]].map(([who, steps]) => (
            <div key={who}><h3 aria-label={who}><Fly text={who} /></h3><ol>{steps.map((s) => <li key={s} aria-label={s}><span><Fly text={s} /></span></li>)}</ol></div>
          ))}
        </section>

        <section className="wrap craft">
          <h2>Find your craft</h2>
          <div className="tiles">{CATS.map(([name], i) => { const slug = name.split(' ')[0].toLowerCase(); return (
            <button key={name} onClick={() => { setCat(i); go('freelancers'); }}>
              <u><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ART[i][0]} /></svg></u>
              <s aria-hidden="true">{OBJECTS[i].map((o, j) => <i key={o}>{o === 'camera' ? <Camera /> : o}{i === 4 && <img src={`/brands/${['youtube', 'instagram', 'facebook'][j]}.png`} alt="" onError={(e) => e.currentTarget.remove()} />}</i>)}<img className="photo" src={`/crafts/${slug}.png`} alt="" onError={(e) => e.currentTarget.remove()} /></s>
              <b>{name}</b><small>{ART[i][1]}</small>
            </button>); })}</div>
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
                {c.avatarUrl ? <img src={c.avatarUrl} alt="" /> : <span className="face">{c.name?.[0]}</span>}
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
