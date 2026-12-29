import { useState } from 'react';
import { t } from '../lib/lang';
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
  return <div><dt>{t(v.includes('@') ? 'Email' : 'Contact')}</dt><dd>{href ? <a className="link" href={href}>{v}</a> : v}</dd></div>;
}

function Booking({ b, me, people, job, unseen, onChat, onStatus, onPerson }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { hiring, person, name, photo } = otherIn(b, me, people), sent = b.sender_id === me, status = stateOf(b), forJob = Boolean(b.gig_id);
  const act = async (next, rating) => { setBusy(true); setError(await onStatus(b.id, next, rating) || ''); setBusy(false); };
  const who = person ? <button type="button" className="name" onClick={() => onPerson(person)}>{name}</button> : name;
  const title = {
    pending: sent ? (forJob ? t('You applied to work for {who}', { who }) : t('You asked to hire {who}', { who })) : forJob ? t('{who} applied for your job', { who }) : t('{who} wants to hire you', { who }),
    accepted: hiring ? t('{who} is working for you', { who }) : t('You are working for {who}', { who }),
    delivered: hiring ? t('{who} finished the work', { who }) : t('You delivered to {who}', { who }),
    completed: t('Finished with {who}', { who }),
    rejected: t('Did not go ahead with {who}', { who }),
  }[status];
  const next = {
    pending: sent ? t('Waiting for {name} to answer. We will tell you.', { name }) : t('Do you want to go ahead? Accept, or talk first.'),
    accepted: hiring ? t('We will tell you when the work is delivered.') : t('When the work is done, mark it delivered.'),
    delivered: hiring ? t('Happy with it? Give stars to finish.') : t('Waiting for {name} to check it and give stars.', { name }),
    completed: b.rating ? t('{n} out of 5 stars', { n: b.rating }) : t('All done.'),
    rejected: t('This booking was turned down.'),
  }[status];
  return (
    <article id={`booking-${b.id}`} className="deal" data-turn={myTurn(b, me) || undefined}>
      <div className="deal-main">
        <Face name={name} photo={photo} />
        <div>
          <h3>{title}</h3>
          <p className="deal-next">{next}</p>
          {b.project_details && <blockquote><small>{sent ? t('You wrote') : t('{name} wrote', { name })}</small>{b.project_details}</blockquote>}
        </div>
      </div>
      <dl>
        {job && <div><dt>{t('Job')}</dt><dd>{job.title}</dd></div>}
        <div><dt>{t('Price')}</dt><dd>{money(b.offered_budget)}</dd></div>
        <div><dt>{t('Date')}</dt><dd>{b.proposed_date ? longDay(b.proposed_date) : t('Flexible')}</dd></div>
        <Contact value={hiring ? b.freelancer_contact : b.client_contact} />
      </dl>
      <footer>
        {status === 'rejected' ? <span /> : <ol aria-label={t('Step {n} of 4: {step}', { n: DONE[status], step: t(STEPS[DONE[status] - 1]) })}>{STEPS.map((s, i) => <li key={s} data-on={i < DONE[status] || undefined}>{t(s)}</li>)}</ol>}
        <span className="row">
          <button className="btn ghost small" data-new={unseen > 0 || undefined} onClick={() => onChat(b.id)}>{status === 'rejected' ? t('See messages') : unseen > 0 ? t('Message, {n} new', { n: unseen }) : t('Message')}</button>
          {status === 'pending' && !sent && <><button className="btn ghost small" disabled={busy} onClick={() => act('rejected')}>{t('Reject')}</button><button className="btn small" disabled={busy} onClick={() => act('accepted')}>{t('Accept')}</button></>}
          {status === 'accepted' && !hiring && <button className="btn small" disabled={busy} onClick={() => act('delivered')}>{t('Mark delivered')}</button>}
          {status === 'delivered' && hiring && <span className="stars" role="group" aria-label={t('Complete and rate')}>{[1, 2, 3, 4, 5].map((n) => <button key={n} disabled={busy} aria-label={n > 1 ? t('Complete with {n} stars', { n }) : t('Complete with 1 star')} onClick={() => act('completed', n)}>★</button>)}</span>}
        </span>
        {error && <p role="alert" className="booking-error">{t(error)}</p>}
      </footer>
    </article>
  );
}

// Shown once the database knows about emails.
function EmailSwitch({ emails }) {
  const [state, setState] = useState(''); // '', busy or failed
  if (emails.wanted === null) return null;
  const change = async (e) => { setState('busy'); setState(await emails.setWanted(e.target.checked) ? '' : 'failed'); };
  return (
    <div className="email-switch">
      <label><input type="checkbox" checked={emails.wanted} disabled={state === 'busy'} onChange={change} />{t('Email me about new offers and messages')}</label>
      <p>{t('We only email you when you have not seen the news on the site.')}</p>
      {state === 'failed' && <p role="alert" className="booking-error">{t('Your choice was not saved. Try again.')}</p>}
    </div>
  );
}

// Only the logged-in person's own profile and bookings, with the ones that need an answer on top.
export default function Dashboard({ emails, user, profile, people, jobs, bookings, unseen, onChat, onStatus, onEdit, onPerson, onLogin, onJoin, onOpen, onLogout }) {
  if (!user) return (
    <div className="guest">
      <p>{t('Log in to see your bookings and answers, your messages and your profile.')}</p>
      <div className="row"><button className="btn" onClick={onLogin}>{t('Log in')}</button><button className="btn ghost" onClick={onJoin}>{t('Create an account')}</button></div>
    </div>
  );
  const mine = people[user.id], name = profile?.full_name || user.name, works = profile?.portfolio_urls?.length || 0;
  const ended = (b) => ['completed', 'rejected'].includes(stateOf(b));
  const groups = [
    [t('Your turn'), bookings.filter((b) => myTurn(b, user.id))],
    [t('Waiting for them'), bookings.filter((b) => !ended(b) && !myTurn(b, user.id))],
    [t('Finished'), bookings.filter(ended)],
  ];
  return (
    <>
      <div className="me">
        <Face name={name} photo={profile?.avatar_url} />
        <div><h3>{name}</h3><p>{profile ? [t(profile.primary_role), t(profile.city)].filter(Boolean).join(', ') : t('Your profile is not finished, so nobody can find you yet.')}</p></div>
        <span className="row">
          {profile && mine && <button className="btn small" onClick={() => onPerson(mine)}>{works ? t('My profile') : t('Add my work')}</button>}
          <button className={`btn small${profile ? ' ghost' : ''}`} onClick={onEdit}>{profile ? t('Edit details') : t('Finish profile')}</button>
          <button className="link only-phone" onClick={onLogout}>{t('Log out')}</button>
        </span>
      </div>
      {!bookings.length && <div className="guest"><p>{t('No bookings yet. Send someone an offer or apply for a job, and it will show up here.')}</p><div className="row"><button className="btn small" onClick={() => onOpen('freelancers')}>{t('Find a freelancer')}</button><button className="btn ghost small" onClick={() => onOpen('jobs')}>{t('Find work')}</button></div></div>}
      {groups.map(([title, list]) => list.length > 0 && (
        <section key={title} className="deals" aria-label={title}>
          <h3 className="group">{title}<em>{list.length}</em></h3>
          {list.map((b) => <Booking key={b.id} b={b} me={user.id} people={people} job={jobs.find((j) => j.jobId && j.jobId === b.gig_id)} unseen={unseen.filter((m) => m.booking_id === b.id && m.sender_id !== user.id).length} onChat={onChat} onStatus={onStatus} onPerson={onPerson} />)}
        </section>
      ))}
      <EmailSwitch emails={emails} />
    </>
  );
}
