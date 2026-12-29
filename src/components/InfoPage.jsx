import { useState } from 'react';
import { INFO, INFO_DATE } from '../data/info';
import { t } from '../lib/lang';
import { longDay } from '../lib/profile';
import { useScreen } from '../lib/screen';
import { supabase } from '../lib/supabaseClient';

function ContactForm({ user }) {
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', message: '' });
  const [state, setState] = useState(''); // '', sending or sent
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const send = async (e) => {
    e.preventDefault();
    setState('sending'); setError('');
    const { error: failed } = await supabase.rpc('send_contact', { p_name: form.name, p_email: form.email, p_message: form.message });
    if (failed) setError(failed.code === 'P0001' ? failed.message : 'Your message was not sent. Try again.');
    setState(failed ? '' : 'sent');
  };
  if (state === 'sent') return <p role="status" className="info-sent">{t('Thank you. We got your message and will answer at {email}.', { email: <b>{form.email.trim()}</b> })}</p>;
  return (
    <form className="info-form" onSubmit={send}>
      <label>{t('Your name')}<input required maxLength={100} autoComplete="name" value={form.name} onChange={set('name')} /></label>
      <label>{t('Email')}<input required type="email" maxLength={200} autoComplete="email" value={form.email} onChange={set('email')} /></label>
      <label>{t('Message')}<textarea required maxLength={2000} rows={6} value={form.message} onChange={set('message')} /></label>
      {error && <p role="alert" className="page-error">{t(error)}</p>}
      <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? t('Sending...') : t('Send message')}</button>
    </form>
  );
}

// Privacy, terms and contact. Each has its own address (#privacy), so it can be linked to.
export default function InfoPage({ name, user, onClose }) {
  useScreen(onClose, { lock: true });
  const page = INFO[name];
  return (
    <div className="page info" role="dialog" aria-modal="true" aria-labelledby="info-title">
      <button type="button" className="round-close" autoFocus aria-label={t('Close')} onClick={onClose}>✕</button>
      <div className="info-in">
        {/* Moving between these pages replaces the address, so closing always leads back to the site. */}
        <nav aria-label={t('About Creators Ghar')}>{Object.entries({ privacy: 'Privacy', terms: 'Terms', contact: 'Contact us' }).map(([key, label]) => <a key={key} href={`#${key}`} aria-current={key === name ? 'page' : undefined} onClick={(e) => { e.preventDefault(); window.location.replace(`#${key}`); }}>{t(label)}</a>)}</nav>
        <h2 id="info-title">{t(page.title)}</h2>
        <p className="info-intro">{t(page.intro)}</p>
        {name === 'contact' ? <ContactForm user={user} /> : <>
          {page.parts.map(([heading, lines]) => <section key={heading}><h3>{t(heading)}</h3>{lines.map((line) => <p key={line}>{t(line)}</p>)}</section>)}
          <p className="info-date">{t('Last changed: {date}', { date: longDay(INFO_DATE) })}</p>
        </>}
      </div>
    </div>
  );
}
