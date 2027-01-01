import { useEffect, useState } from 'react';
import { KINDS, kindOf } from '../lib/kinds';
import { priceOf } from '../lib/filters';
import { showDate, t } from '../lib/lang';
import { cleanName, money } from '../lib/profile';
import Filters from './Filters';
import Photo from './Photo';

const PAYS = [1000, 3000, 5000, 10000];
const DAY = 86400000;
const midnight = () => new Date().setHours(0, 0, 0, 0);

function when(date) {
  if (!date) return { label: t('Flexible date'), past: false };
  const d = new Date(`${date}T00:00:00`), left = Math.round((d - midnight()) / DAY);
  if (left < 0) return { label: t('Date passed'), past: true };
  if (left < 2) return { label: t(left ? 'Tomorrow' : 'Today'), soon: true };
  return { label: showDate(d, d.getFullYear() !== new Date().getFullYear()), soon: left < 7 };
}
function posted(iso) {
  if (!iso) return '';
  const days = Math.round((midnight() - new Date(iso).setHours(0, 0, 0, 0)) / DAY);
  return days < 1 ? t(', today') : days === 1 ? t(', yesterday') : days < 30 ? t(', {n} days ago', { n: days }) : '';
}

// Old jobs without an account, and jobs whose date has passed, cannot take applications.
const isClosed = (job) => Boolean(job.jobId) && (!job.userId || Boolean(when(job.shootDate).past));

// Edit and delete for your own job. Deleting asks first.
function Manage({ job, answers, onEdit, onDelete }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const remove = async () => { setBusy(true); const failed = await onDelete(job); if (failed) { setError(failed); setBusy(false); } };
  if (!asking) return <div className="job-manage"><button type="button" className="link" onClick={() => onEdit(job)}>{t('Edit')}</button><button type="button" className="link" onClick={() => setAsking(true)}>{t('Delete')}</button></div>;
  return (
    <div className="job-manage">
      <p>{t('Delete this job for good?')}{answers > 0 && t(' Anyone still waiting for your answer will be told.')}</p>
      <button type="button" className="btn small danger" disabled={busy} onClick={remove}>{busy ? t('Deleting...') : t('Yes, delete')}</button>
      <button type="button" className="link" disabled={busy} onClick={() => setAsking(false)}>{t('Keep it')}</button>
      {error && <p role="alert" className="booking-error">{t(error)}</p>}
    </div>
  );
}

function Job({ job, me, person, fresh, answers, onJob, onPerson, onApply, onOpen, onEdit, onDelete }) {
  const date = when(job.shootDate), mine = job.userId && job.userId === me, closed = isClosed(job);
  return (
    <article id={job.id} data-closed={(closed && !mine) || undefined} data-fresh={fresh ? true : undefined}>
      <div className="job-pic" onClick={() => onJob(job)}>
        <Photo src={job.coverUrl || `/crafts/${kindOf(job.tag)[1]}.webp`} width={640} />
        <span data-soon={date.soon || undefined}>{date.label}</span>
      </div>
      <div className="job-info">
        {fresh && <p role="status" className="job-live">{fresh.edited ? t('Your changes are live.') : t('Your job is live. Freelancers can apply now.')}</p>}
        <p className="job-kind">{t(job.tag)}{!job.jobId && <em>{t('Sample')}</em>}</p>
        <h3><button type="button" className="job-open" onClick={() => onJob(job)}>{job.jobId ? job.title : t(job.title)}</button></h3>
        {job.description && <p className="job-text">{job.jobId ? job.description : t(job.description)}</p>}
        <p>{person ? <button type="button" className="name" onClick={() => onPerson(person)}>{cleanName(job.creator?.trim())}</button> : cleanName(job.creator?.trim())}{posted(job.createdAt)}</p>
        <footer>
          <strong>{money(job.budget)}</strong>
          {job.userId && !mine && !closed && <button className="btn small" onClick={() => onApply(job)}>{t('Apply')}</button>}
          {mine && <button className="btn ghost small" onClick={onOpen}>{answers ? t('Your job, {n} applied', { n: answers }) : t('Your job')}</button>}
          {closed && !mine && <span className="empty">{t('Closed')}</span>}
        </footer>
        {mine && <Manage job={job} answers={answers} onEdit={onEdit} onDelete={onDelete} />}
      </div>
    </article>
  );
}

// `fresh` is the job this person just posted or changed: the page goes straight to it. `few` shows only the first ones, for Home.
export default function Jobs({ few, onJob, searched, jobs, me, people, fresh, bookings, onPerson, onApply, onOpen, onEdit, onDelete }) {
  const [kind, setKind] = useState('All');
  const [pays, setPays] = useState(0); // the least they want to earn
  const [showClosed, setShowClosed] = useState(false);
  useEffect(() => { if (fresh) document.getElementById(`job-${fresh.id}`)?.scrollIntoView({ block: 'center', behavior: 'instant' }); }, [fresh]);
  const kinds = KINDS.filter((k) => jobs.some((j) => kindOf(j.tag) === k)).map(([name]) => name);
  const current = kinds.includes(kind) ? kind : 'All';
  // Open jobs first, then the samples. Closed ones stay out of the way until asked for.
  const matching = jobs.filter((j) => (current === 'All' || kindOf(j.tag)[0] === current) && (!pays || (priceOf(j.budget)?.high ?? pays) >= pays));
  const hidden = matching.filter((j) => isClosed(j) && !(me && j.userId === me));
  const list = [...matching.filter((j) => !hidden.includes(j)), ...(showClosed ? hidden : [])];
  const card = (j) => <Job key={j.id} job={j} me={me} person={people[j.userId]} fresh={fresh?.id === j.jobId ? fresh : null} onJob={onJob} onPerson={onPerson} answers={bookings.filter((b) => j.jobId && b.gig_id === j.jobId).length} onApply={onApply} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />;
  if (few) return <div className="board few">{list.slice(0, few).map(card)}</div>;
  return (
    <>
      <Filters onClear={() => setPays(0)} picks={[{ label: t('Budget (NPR)'), any: t('Any budget'), value: pays || '', options: PAYS.map((n) => [n, t('{price} or more', { price: n.toLocaleString('en-US') })]), onPick: (n) => setPays(Number(n)) }]} />
      {kinds.length > 1 && <div className="kinds" role="group" aria-label={t('Kind of work')}>{['All', ...kinds].map((k) => <button key={k} type="button" aria-pressed={current === k} onClick={() => setKind(k)}>{t(k)}</button>)}</div>}
      {!list.length && <p className="empty">{pays ? t('No open jobs pay that much yet.') : searched ? t('No open jobs fit “{words}” yet.', { words: searched }) : t('No open jobs here yet. Post the first one.')}</p>}
      <div className="board">{list.map(card)}</div>
      {hidden.length > 0 && <button type="button" className="link show-closed" onClick={() => setShowClosed(!showClosed)}>{showClosed ? t('Hide closed jobs') : t('Show closed jobs ({n})', { n: hidden.length })}</button>}
    </>
  );
}
