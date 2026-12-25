import { useState } from 'react';

const GROUPS = [['Waiting for an answer', ['pending']], ['In progress', ['accepted', 'delivered']], ['Finished', ['completed', 'rejected']]];
const money = (b) => (/^[\d,.\s]+$/.test(b || '') ? `NPR ${b}` : b);
const day = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function Contact({ value }) {
  if (!value) return null;
  const v = value.trim(), href = v.includes('@') ? `mailto:${v}` : /^[+\d][\d\s-]{5,}$/.test(v) ? `tel:${v.replace(/[^\d+]/g, '')}` : null;
  return <p>Contact: {href ? <a className="link" href={href}>{v}</a> : v}</p>;
}

function Booking({ b, me, unseen, onChat, onStatus }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hiring = b.client_id === me, sent = b.sender_id === me, status = b.status || 'pending';
  const other = hiring ? b.freelancer_name : b.client_name;
  const act = async (next, rating) => { setBusy(true); setError(await onStatus(b.id, next, rating) || ''); setBusy(false); };
  const line = {
    pending: sent ? `Waiting for ${other} to answer` : 'Needs your answer',
    accepted: hiring ? `${other} is working on it` : 'Confirmed. Mark it delivered when you are done',
    delivered: hiring ? 'Work delivered. How was it?' : `Waiting for ${other} to check the work`,
    completed: `Completed${b.rating ? `, ${b.rating} out of 5 stars` : ''}`,
    rejected: sent ? `${other} said no this time` : 'You said no',
  }[status];
  return (
    <article id={`booking-${b.id}`}>
      <div>
        <h3>{other}<em>{hiring ? 'You are hiring' : 'You are working'}</em></h3>
        <p className="booking-now">{line}</p>
        <p>{b.project_details}</p>
        <p>{b.proposed_date ? day(b.proposed_date) : 'Flexible date'}</p>
        <Contact value={hiring ? b.freelancer_contact : b.client_contact} />
        {error && <p role="alert" className="booking-error">{error}</p>}
      </div>
      <strong>{money(b.offered_budget)}</strong>
      <span className="row">
        <button className="btn ghost small" data-new={unseen > 0 || undefined} onClick={() => onChat(b.id)}>{status === 'rejected' ? 'See messages' : 'Message'}{unseen > 0 && `, ${unseen} new`}</button>
        {status === 'pending' && !sent && <><button className="btn small" disabled={busy} onClick={() => act('accepted')}>Accept</button><button className="btn ghost small" disabled={busy} onClick={() => act('rejected')}>Reject</button></>}
        {status === 'accepted' && !hiring && <button className="btn small" disabled={busy} onClick={() => act('delivered')}>Mark delivered</button>}
        {status === 'delivered' && hiring && <span className="stars" role="group" aria-label="Complete and rate">{[1, 2, 3, 4, 5].map((n) => <button key={n} disabled={busy} aria-label={`Complete with ${n} star${n > 1 ? 's' : ''}`} onClick={() => act('completed', n)}>★</button>)}</span>}
      </span>
    </article>
  );
}

// Only the logged-in person's own profile and bookings.
export default function Dashboard({ user, profile, bookings, unseen, onChat, onStatus, onEdit, onLogin, onLogout }) {
  if (!user) return <p className="empty">Log in to see your bookings and answers. <button className="link" onClick={onLogin}>Log in</button></p>;
  return (
    <>
      <div className="me">
        {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span className="face">{user.name[0]?.toUpperCase()}</span>}
        <div><h3>{profile?.full_name || user.name}</h3><p>{profile ? [profile.primary_role, profile.city].filter(Boolean).join(', ') : 'Your profile is not finished, so nobody can find you yet.'}</p></div>
        <span className="row"><button className={`btn small${profile ? ' ghost' : ''}`} onClick={onEdit}>{profile ? 'Edit profile' : 'Finish profile'}</button><button className="link" onClick={onLogout}>Log out</button></span>
      </div>
      {!bookings.length && <p className="empty">No bookings yet. Offers you send or receive will show up here.</p>}
      {GROUPS.map(([title, states]) => {
        const list = bookings.filter((b) => states.includes(b.status || 'pending'));
        return list.length > 0 && <section key={title} className="jobs" aria-label={title}><h3 className="group">{title}</h3>{list.map((b) => <Booking key={b.id} b={b} me={user.id} unseen={unseen.filter((m) => m.booking_id === b.id && m.sender_id !== user.id).length} onChat={onChat} onStatus={onStatus} />)}</section>;
      })}
    </>
  );
}
