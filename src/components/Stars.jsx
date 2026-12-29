import { t } from '../lib/lang';

// A freelancer's average from finished jobs. Shows nothing until the first rating.
export default function Stars({ rated, long }) {
  if (!rated) return null;
  const jobs = rated.jobs === 1 ? t('1 finished job') : t('{n} finished jobs', { n: rated.jobs });
  return (
    <p className="rated">
      <span aria-hidden="true">★</span> <b aria-hidden="true">{rated.stars}</b> <span aria-hidden="true">({long ? jobs : rated.jobs})</span>
      <span className="sr-only">{t('{n} out of 5 stars', { n: rated.stars })}, {jobs}</span>
    </p>
  );
}
