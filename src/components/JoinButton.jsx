import { t } from '../lib/lang';

// A camera iris that opens for creators; a signature that writes itself for freelancers.
const Iris = () => (
  <svg viewBox="0 0 48 48" className="iris" aria-hidden="true">
    <circle cx="24" cy="24" r="21" />
    <g>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a} 24 24)`}><path d="M24 3 L33.500 29.500" /></g>
      ))}
    </g>
    <circle className="iris-core" cx="24" cy="24" r="4" />
  </svg>
);

const Signature = () => (
  <svg viewBox="0 0 48 48" className="sign" aria-hidden="true">
    <path className="sign-ghost" d="M6 32c5-13 10-20 12-17s-7 18-3 18 7-12 10-12-2 10 1 10 5-8 8-8-1 7 2 7 4-2 6-4" />
    <path className="sign-ink" pathLength="1" d="M6 32c5-13 10-20 12-17s-7 18-3 18 7-12 10-12-2 10 1 10 5-8 8-8-1 7 2 7 4-2 6-4" />
    <path className="sign-line" d="M6 40h36" />
  </svg>
);

export default function JoinButton({ role, line, onClick }) {
  const creator = role === 'Creator';
  return (
    <button type="button" className={`join ${creator ? 'join-main' : ''}`} onClick={onClick}>
      <i>{creator ? <Iris /> : <Signature />}</i>
      <span><b>{t(creator ? 'I want to hire' : 'I want work')}</b><small>{line}</small></span>
    </button>
  );
}
