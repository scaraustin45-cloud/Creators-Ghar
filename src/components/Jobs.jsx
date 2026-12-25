import { useState } from 'react';

// Each kind of work borrows a picture from its own room in the 3D house.
const KINDS = [['Camera', 'camera', /camera|photo|videograph|drone|production/i], ['Design', 'design', /design|thumbnail|graphic/i], ['Writing', 'writing', /writ|script/i], ['Web', 'web', /web|app|develop/i], ['Video editing', 'video', /./]];
const kindOf = (job) => KINDS.find(([, , test]) => test.test(job.tag || ''));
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

function Job({ job, me, answers, onApply, onOpen, onEdit, onDelete }) {
  const date = when(job.shootDate), mine = job.userId && job.userId === me, closed = isClosed(job);
  return (
    <article data-closed={(closed && !mine) || undefined}>
      <div className="job-pic">
        <img src={job.coverUrl || `/crafts/${kindOf(job)[1]}.webp`} alt="" loading="lazy" decoding="async" />
        <span data-soon={date.soon || undefined}>{date.label}</span>
      </div>
      <div className="job-info">
        <p className="job-kind">{job.tag}{!job.jobId && <em>Sample</em>}</p>
        <h3>{job.title}</h3>
        <p>{job.creator?.trim()}{posted(job.createdAt)}</p>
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

export default function Jobs({ jobs, me, bookings, onApply, onOpen, onEdit, onDelete }) {
  const [kind, setKind] = useState('All');
  const [showClosed, setShowClosed] = useState(false);
  const kinds = KINDS.filter((k) => jobs.some((j) => kindOf(j) === k)).map(([name]) => name);
  const current = kinds.includes(kind) ? kind : 'All';
  // Open jobs first, then the samples. Closed ones stay out of the way until asked for.
  const matching = jobs.filter((j) => current === 'All' || kindOf(j)[0] === current);
  const hidden = matching.filter((j) => isClosed(j) && !(me && j.userId === me));
  const list = [...matching.filter((j) => !hidden.includes(j)), ...(showClosed ? hidden : [])];
  return (
    <>
      {kinds.length > 1 && <div className="kinds" role="group" aria-label="Kind of work">{['All', ...kinds].map((k) => <button key={k} type="button" aria-pressed={current === k} onClick={() => setKind(k)}>{k}</button>)}</div>}
      {!list.length && <p className="empty">No open jobs here yet. Post the first one.</p>}
      <div className="board">{list.map((j) => <Job key={j.id} job={j} me={me} answers={bookings.filter((b) => j.jobId && b.gig_id === j.jobId).length} onApply={onApply} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />)}</div>
      {hidden.length > 0 && <button type="button" className="link show-closed" onClick={() => setShowClosed(!showClosed)}>{showClosed ? 'Hide closed jobs' : `Show ${hidden.length} closed job${hidden.length > 1 ? 's' : ''}`}</button>}
    </>
  );
}
