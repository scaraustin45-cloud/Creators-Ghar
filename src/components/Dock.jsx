import { t } from '../lib/lang';
import Face from './Face';

const ICONS = {
  home: 'M4 11.5 12 4l8 7.5M6.500 10v9.500h11V10M10 19.500v-5.500h4v5.500',
  freelancers: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 19.500c0-3.500 2.800-5.500 6.500-5.500s6.500 2 6.500 5.500M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.600c2.200.7 3.500 2.400 3.500 4.900',
  post: 'M12 5v14M5 12h14',
  jobs: 'M4 8.500h16v11H4zM9 8.500V5h6v3.500M4 13h16',
  bookings: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20c0-4 3.300-6 7.500-6s7.500 2 7.500 6',
};
const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>;

// The phone menu along the bottom of the screen.
export default function Dock({ here, me, onHome, onOpen, onPost }) {
  const item = (key, label, act) => <button type="button" key={key} aria-current={here === key ? 'page' : undefined} onClick={act}>{key === 'bookings' && me ? <Face name={me.name} photo={me.photo} /> : <Icon name={key} />}<span>{t(label)}</span></button>;
  return (
    <nav className="dock" aria-label={t('Menu')}>
      {item('home', 'Home', onHome)}
      {item('freelancers', 'Talent', () => onOpen('freelancers'))}
      {item('post', 'Post job', onPost)}
      {item('jobs', 'Jobs', () => onOpen('jobs'))}
      {item('bookings', 'Me', () => onOpen('bookings'))}
    </nav>
  );
}
