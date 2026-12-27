import { useEffect, useState } from 'react';
import { KINDS, kindOf } from '../lib/kinds';
import { cleanName } from '../lib/profile';

const DAY = 86400000;
const midnight = () => new Date().setHours(0, 0, 0, 0);

function when(date) {
  if (!date) return { label: 'Flexible date', past: false };
  const d = new Date(`${date}T00:00:00`), left = Math.round((d - midnight()) / DAY);
  if (left < 0) return { label: 'Date passed', past: true };
  if (left < 2) return { label: left ? 'Tomorrow' : 'Today', soon: true };
  return { label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }), soon: left < 7 };
}
function posted(iso) {
  if (!iso) return '';
  const days = Math.round((midnight() - new Date(iso).setHours(0, 0, 0, 0)) / DAY);
  return days < 1 ? ', today' : days === 1 ? ', yesterday' : days < 30 ? `, ${days} days ago` : '';
}

// Old jobs without an account, and jobs whose date has passed, cannot take applications.
const isClosed = (job) => Boolean(job.jobId) && (!job.userId || Boolean(when(job.shootDate).past));

// Edit and delete for your own job. Deleting asks first.
function Manage({ job, answers, onEdit, onDelete }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const remove = async () => { setBusy(true); const failed = await onDelete(job); if (failed) { setError(failed); setBusy(false); } };
  if (!asking) return <div className="job-manage"><button type="button" className="link" onClick={() => onEdit(job)}>Edit</button><button type="button" className="link" onClick={() => setAsking(true)}>Delete</button></div>;
  return (
    <div className="job-manage">
      <p>Delete this job for good?{answers > 0 && ' Anyone still waiting for your answer will be told.'}</p>
      <button type="button" className="btn small danger" disabled={busy} onClick={remove}>{busy ? 'Deleting...' : 'Yes, delete'}</button>
      <button type="button" className="link" disabled={busy} onClick={() => setAsking(false)}>Keep it</button>
      {error && <p role="alert" className="booking-error">{error}</p>}
    </div>
  );
}

function Job({ job, me, person, fresh, answers, onPerson, onApply, onOpen, onEdit, onDelete }) {
  const date = when(job.shootDate), mine = job.userId && job.userId === me, closed = isClosed(job);
  return (
    <article id={job.id} data-closed={(closed && !mine) || undefined} data-fresh={fresh ? true : undefined}>
      <div className="job-pic">
        <img src={job.coverUrl || `/crafts/${kindOf(job.tag)[1]}.webp`} alt="" loading="lazy" decoding="async" />
        <span data-soon={date.soon || undefined}>{date.label}</span>
      </div>
      <div className="job-info">
        {fresh && <p role="status" className="job-live">{fresh.edited ? 'Your changes are live.' : 'Your job is live. Freelancers can apply now.'}</p>}
        <p className="job-kind">{job.tag}{!job.jobId && <em>Sample</em>}</p>
        <h3>{job.title}</h3>
        <p>{person ? <button type="button" className="name" onClick={() => onPerson(person)}>{cleanName(job.creator?.trim())}</button> : cleanName(job.creator?.trim())}{posted(job.createdAt)}</p>
        <footer>
          <strong>{job.budget}</strong>
          {job.userId && !mine && !closed && <button className="btn small" onClick={() => onApply(job)}>Apply</button>}
          {mine && <button className="btn ghost small" onClick={onOpen}>{answers ? `Your job, ${answers} applied` : 'Your job'}</button>}
          {closed && !mine && <span className="empty">Closed</span>}
        </footer>
        {mine && <Manage job={job} answers={answers} onEdit={onEdit} onDelete={onDelete} />}
      </div>
    </article>
  );
}

// `fresh` is the job this person just posted or changed: the page goes straight to it.
export default function Jobs({ jobs, me, people, fresh, bookings, onPerson, onApply, onOpen, onEdit, onDelete }) {
  const [kind, setKind] = useState('All');
  const [showClosed, setShowClosed] = useState(false);
  useEffect(() => { if (fresh) document.getElementById(`job-${fresh.id}`)?.scrollIntoView({ block: 'center', behavior: 'instant' }); }, [fresh]);
  const kinds = KINDS.filter((k) => jobs.some((j) => kindOf(j.tag) === k)).map(([name]) => name);
  const current = kinds.includes(kind) ? kind : 'All';
  // Open jobs first, then the samples. Closed ones stay out of the way until asked for.
  const matching = jobs.filter((j) => current === 'All' || kindOf(j.tag)[0] === current);
  const hidden = matching.filter((j) => isClosed(j) && !(me && j.userId === me));
  const list = [...matching.filter((j) => !hidden.includes(j)), ...(showClosed ? hidden : [])];
  return (
    <>
      {kinds.length > 1 && <div className="kinds" role="group" aria-label="Kind of work">{['All', ...kinds].map((k) => <button key={k} type="button" aria-pressed={current === k} onClick={() => setKind(k)}>{k}</button>)}</div>}
      {!list.length && <p className="empty">No open jobs here yet. Post the first one.</p>}
      <div className="board">{list.map((j) => <Job key={j.id} job={j} me={me} person={people[j.userId]} fresh={fresh?.id === j.jobId ? fresh : null} onPerson={onPerson} answers={bookings.filter((b) => j.jobId && b.gig_id === j.jobId).length} onApply={onApply} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />)}</div>
      {hidden.length > 0 && <button type="button" className="link show-closed" onClick={() => setShowClosed(!showClosed)}>{showClosed ? 'Hide closed jobs' : `Show ${hidden.length} closed job${hidden.length > 1 ? 's' : ''}`}</button>}
    </>
  );
}
