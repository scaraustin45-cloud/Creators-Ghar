import { useState } from 'react';
import { t } from '../lib/lang';
import { kindOf } from '../lib/kinds';
import { siteOf, shareLink } from '../lib/links';
import { cleanName, longDay, money, today } from '../lib/profile';
import { useScreen } from '../lib/screen';
import { workOf } from '../lib/works';
import Face from './Face';
import Photo from './Photo';
import './ProfilePage.css';

// Everything about one job: what is needed, examples of the style, and who is asking.
export default function JobPage({ job, person, isMine, answers, onClose, onPerson, onApply, onEdit, onAnswers }) {
  const [shared, setShared] = useState('');
  useScreen(onClose, { lock: true });
  const sample = !job.jobId, over = Boolean(job.shootDate && job.shootDate < today()), closed = !sample && (!job.userId || over);
  const said = (text) => (sample ? t(text) : text), creator = cleanName(job.creator?.trim());
  return (
    <div className="page job" role="dialog" aria-modal="true" aria-labelledby="job-name">
      <div className="page-cover" aria-hidden="true"><Photo src={job.coverUrl || `/crafts/${kindOf(job.tag)[1]}.webp`} width={1200} /></div>
      <button type="button" className="round-close" autoFocus aria-label={t('Close job')} onClick={onClose}>✕</button>
      <div className="page-in">
        <p className="job-kind">{t(job.tag)}</p>
        <h2 id="job-name">{said(job.title)}</h2>
        <dl className="job-facts">
          <div><dt>{t('Budget')}</dt><dd>{money(job.budget) || t('Negotiable')}</dd></div>
          <div><dt>{t('Needed by')}</dt><dd>{job.shootDate ? longDay(job.shootDate) : t('Flexible date')}</dd></div>
        </dl>
        <div className="row">
          {isMine && <><button type="button" className="btn" onClick={() => onEdit(job)}>{t('Edit your job')}</button><button type="button" className="btn ghost" onClick={onAnswers}>{t('Applications: {n}', { n: answers })}</button></>}
          {!isMine && !sample && !closed && <button type="button" className="btn" onClick={() => onApply(job)}>{t('Apply for this job')}</button>}
          {!sample && <button type="button" className="btn ghost" onClick={async () => setShared(await shareLink(t('{title} on Creators Ghar', { title: job.title }), `job/${job.jobId}`))}>{shared === 'Link copied' ? t(shared) : t('Share job')}</button>}
        </div>
        {shared && shared !== 'Link copied' && <p className="page-note">{t('Copy this link: {link}', { link: shared })}</p>}
        {closed && <p className="page-note">{over ? t('The date for this job has passed.') : t('This job is closed.')}</p>}
        {sample && <p className="page-note">{t('This is a sample, to show what a good job post looks like.')}</p>}

        <section>
          <div className="page-head"><h3>{t('What is needed')}</h3></div>
          {job.description ? <p className="page-bio">{said(job.description)}</p> : <p className="page-empty">{isMine ? t('Nothing here yet. Tell freelancers what you need, so better people apply.') : t('No details yet. Ask about them when you apply.')}</p>}
        </section>

        {job.examples?.length > 0 && <section>
          <div className="page-head"><h3>{t('Examples they like')}</h3></div>
          <ul className="job-links">{job.examples.map((link) => { const { video, thumb } = workOf(link); return (
            <li key={link}><a href={link} target="_blank" rel="noopener noreferrer nofollow ugc">{video ? <img src={thumb} alt="" loading="lazy" decoding="async" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" /></svg>}<span><b>{video ? t('YouTube video') : siteOf(link)}</b>{!video && <small>{link.replace(/^https?:\/\/(www\.)?/, '')}</small>}</span></a></li>
          ); })}</ul>
        </section>}

        <section>
          <div className="page-head"><h3>{t('Posted by')}</h3></div>
          <button type="button" className="job-by" disabled={!person} onClick={() => onPerson(person)}><Face name={creator} photo={person?.avatarUrl} /><span><b>{creator}</b>{person && <small>{[t(person.role), t(person.location)].filter(Boolean).join(', ')}</small>}</span></button>
        </section>
      </div>
    </div>
  );
}
