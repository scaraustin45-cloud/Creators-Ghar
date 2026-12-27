import { useState } from 'react';
import { longDay, money, otherIn } from '../lib/profile';
import Face from './Face';

const STEPS = ['Asked', 'Agreed', 'Delivered', 'Finished'];
const DONE = { pending: 1, accepted: 2, delivered: 3, completed: 4 };
const stateOf = (b) => b.status || 'pending';
// Is it this person's turn to do something?
const myTurn = (b, me) => ({ pending: b.sender_id !== me, accepted: b.client_id !== me, delivered: b.client_id === me })[stateOf(b)] || false;

function Contact({ value }) {
  if (!value?.trim()) return null;
  const v = value.trim(), href = v.includes('@') ? `mailto:${v}` : /^[+\d][\d\s-]{5,}$/.test(v) ? `tel:${v.replace(/[^\d+]/g, '')}` : null;
  return <div><dt>{v.includes('@') ? 'Email' : 'Contact'}</dt><dd>{href ? <a className="link" href={href}>{v}</a> : v}</dd></div>;
}

function Booking({ b, me, people, job, unseen, onChat, onStatus, onPerson }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { hiring, person, name, photo } = otherIn(b, me, people), sent = b.sender_id === me, status = stateOf(b), forJob = Boolean(b.gig_id);
  const act = async (next, rating) => { setBusy(true); setError(await onStatus(b.id, next, rating) || ''); setBusy(false); };
  const who = person ? <button type="button" className="name" onClick={() => onPerson(person)}>{name}</button> : name;
  const title = {
    pending: sent ? (forJob ? <>You applied to work for {who}</> : <>You asked to hire {who}</>) : forJob ? <>{who} applied for your job</> : <>{who} wants to hire you</>,
    accepted: hiring ? <>{who} is working for you</> : <>You are working for {who}</>,
    delivered: hiring ? <>{who} finished the work</> : <>You delivered to {who}</>,
    completed: <>Finished with {who}</>,
    rejected: <>Did not go ahead with {who}</>,
  }[status];
  const next = {
    pending: sent ? `Waiting for ${name} to answer. We will tell you.` : 'Do you want to go ahead? Accept, or talk first.',
    accepted: hiring ? 'We will tell you when the work is delivered.' : 'When the work is done, mark it delivered.',
    delivered: hiring ? 'Happy with it? Give stars to finish.' : `Waiting for ${name} to check it and give stars.`,
    completed: b.rating ? `${b.rating} out of 5 stars` : 'All done.',
    rejected: 'This booking was turned down.',
  }[status];
  return (
    <article id={`booking-${b.id}`} className="deal" data-turn={myTurn(b, me) || undefined}>
      <div className="deal-main">
        <Face name={name} photo={photo} />
        <div>
          <h3>{title}</h3>
          <p className="deal-next">{next}</p>
          {b.project_details && <blockquote><small>{sent ? 'You wrote' : `${name} wrote`}</small>{b.project_details}</blockquote>}
        </div>
      </div>
      <dl>
        {job && <div><dt>Job</dt><dd>{job.title}</dd></div>}
        <div><dt>Price</dt><dd>{money(b.offered_budget)}</dd></div>
        <div><dt>Date</dt><dd>{b.proposed_date ? longDay(b.proposed_date) : 'Flexible'}</dd></div>
        <Contact value={hiring ? b.freelancer_contact : b.client_contact} />
      </dl>
      <footer>
        {status === 'rejected' ? <span /> : <ol aria-label={`Step ${DONE[status]} of 4: ${STEPS[DONE[status] - 1]}`}>{STEPS.map((s, i) => <li key={s} data-on={i < DONE[status] || undefined}>{s}</li>)}</ol>}
        <span className="row">
          <button className="btn ghost small" data-new={unseen > 0 || undefined} onClick={() => onChat(b.id)}>{status === 'rejected' ? 'See messages' : 'Message'}{unseen > 0 && `, ${unseen} new`}</button>
          {status === 'pending' && !sent && <><button className="btn ghost small" disabled={busy} onClick={() => act('rejected')}>Reject</button><button className="btn small" disabled={busy} onClick={() => act('accepted')}>Accept</button></>}
          {status === 'accepted' && !hiring && <button className="btn small" disabled={busy} onClick={() => act('delivered')}>Mark delivered</button>}
          {status === 'delivered' && hiring && <span className="stars" role="group" aria-label="Complete and rate">{[1, 2, 3, 4, 5].map((n) => <button key={n} disabled={busy} aria-label={`Complete with ${n} star${n > 1 ? 's' : ''}`} onClick={() => act('completed', n)}>★</button>)}</span>}
        </span>
        {error && <p role="alert" className="booking-error">{error}</p>}
      </footer>
    </article>
  );
}

// Only the logged-in person's own profile and bookings, with the ones that need an answer on top.
export default function Dashboard({ user, profile, people, jobs, bookings, unseen, onChat, onStatus, onEdit, onPerson, onLogin, onJoin, onOpen, onLogout }) {
  if (!user) return (
    <div className="guest">
      <p>Log in to see your bookings and answers, your messages and your profile.</p>
      <div className="row"><button className="btn" onClick={onLogin}>Log in</button><button className="btn ghost" onClick={onJoin}>Create an account</button></div>
    </div>
  );
  const mine = people[user.id], name = profile?.full_name || user.name, works = profile?.portfolio_urls?.length || 0;
  const ended = (b) => ['completed', 'rejected'].includes(stateOf(b));
  const groups = [
    ['Your turn', bookings.filter((b) => myTurn(b, user.id))],
    ['Waiting for them', bookings.filter((b) => !ended(b) && !myTurn(b, user.id))],
    ['Finished', bookings.filter(ended)],
  ];
  return (
    <>
      <div className="me">
        <Face name={name} photo={profile?.avatar_url} />
        <div><h3>{name}</h3><p>{profile ? [profile.primary_role, profile.city].filter(Boolean).join(', ') : 'Your profile is not finished, so nobody can find you yet.'}</p></div>
        <span className="row">
          {profile && mine && <button className="btn small" onClick={() => onPerson(mine)}>{works ? 'My profile' : 'Add my work'}</button>}
          <button className={`btn small${profile ? ' ghost' : ''}`} onClick={onEdit}>{profile ? 'Edit details' : 'Finish profile'}</button>
          <button className="link only-phone" onClick={onLogout}>Log out</button>
        </span>
      </div>
      {!bookings.length && <div className="guest"><p>No bookings yet. Send someone an offer or apply for a job, and it will show up here.</p><div className="row"><button className="btn small" onClick={() => onOpen('freelancers')}>Find a freelancer</button><button className="btn ghost small" onClick={() => onOpen('jobs')}>Find work</button></div></div>}
      {groups.map(([title, list]) => list.length > 0 && (
        <section key={title} className="deals" aria-label={title}>
          <h3 className="group">{title}<em>{list.length}</em></h3>
          {list.map((b) => <Booking key={b.id} b={b} me={user.id} people={people} job={jobs.find((j) => j.jobId && j.jobId === b.gig_id)} unseen={unseen.filter((m) => m.booking_id === b.id && m.sender_id !== user.id).length} onChat={onChat} onStatus={onStatus} onPerson={onPerson} />)}
        </section>
      ))}
    </>
  );
}
