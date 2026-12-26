import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ensureProfile, ROLES } from '../lib/profile';
import './JoinModal.css';

const CREATOR_ROLE = 'YouTube Creator / Brand';
const VIEWS = {
  Login: { photo: 'door', title: 'Welcome home.', line: 'Log in to your jobs, bookings and messages.' },
  Creator: { photo: 'creator', title: 'Find your crew.', line: 'Hire people for your videos, shoots and designs.' },
  Freelancer: { photo: 'freelancer', title: 'Get paid for your craft.', line: 'Creators find you here and book you directly.' },
};
const PHOTOS = ['door', 'open', 'creator', 'freelancer'];
const Field = ({ label, children }) => <label className="auth-field"><span>{label}</span>{children}</label>;

// Full-screen login and sign-up. The front door of the house opens when you log in.
export default function JoinModal({ role, submitted, notice, onSwitch, onClose, onSubmit }) {
  const [form, setForm] = useState({ email: '', password: '', name: '', skill: ROLES[0], city: 'Kathmandu', rate: '' });
  const [show, setShow] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState('');
  const [saving, setSaving] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState('');
  const first = useRef(null), latest = useRef({ onClose, onSubmit }), entering = useRef(null);
  useEffect(() => { latest.current = { onClose, onSubmit }; });
  const login = role === 'Login', view = VIEWS[role];
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // The page behind stays still and out of reach while this is open.
  useEffect(() => {
    const before = document.activeElement, behind = document.querySelectorAll('.cg > :not(.cg-modals)');
    behind.forEach((el) => { el.inert = true; });
    document.documentElement.style.overflow = 'hidden';
    if (matchMedia('(pointer: fine)').matches) first.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') latest.current.onClose(); };
    document.addEventListener('keydown', esc);
    return () => {
      clearTimeout(entering.current);
      document.removeEventListener('keydown', esc);
      document.documentElement.style.overflow = '';
      behind.forEach((el) => { el.inert = false; });
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const signUp = async () => {
    const creator = role === 'Creator';
    // The form travels with the account, so the profile survives the email confirmation step.
    const { data, error: failed } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: form.name.trim(), account_type: role, primary_role: creator ? CREATOR_ROLE : form.skill, city: form.city.trim(), rate: creator ? '' : form.rate.trim() },
      },
    });
    if (failed) throw failed;
    // Supabase answers this way when the email is already registered.
    if (data.user && !data.session && data.user.identities?.length === 0) throw new Error('This email already has an account. Log in instead.');
    if (!data.session) { setCheckEmail(true); return; }
    await ensureProfile(data.user);
    onSubmit();
  };

  const logIn = async () => {
    const { error: failed } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
    if (failed) {
      const waiting = failed.code === 'email_not_confirmed';
      setUnconfirmed(waiting);
      throw new Error(waiting ? 'Please open the link in your confirmation email first.' : failed.code === 'invalid_credentials' ? 'That email and password do not match. Try again.' : failed.message);
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onSubmit(); return; }
    setOpened(true);
    entering.current = setTimeout(() => latest.current.onSubmit(), 1300);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving || opened) return;
    setError(''); setResent(''); setUnconfirmed(false); setSaving(true);
    try { await (login ? logIn() : signUp()); } catch (err) { setError(err.message || 'Something went wrong. Please try again.'); }
    setSaving(false);
  };

  const resend = async () => {
    const { error: failed } = await supabase.auth.resend({ type: 'signup', email: form.email.trim(), options: { emailRedirectTo: window.location.origin } });
    setResent(failed ? failed.message : 'Sent. Check your spam folder too.');
  };
  const change = (next) => { setError(''); setResent(''); setUnconfirmed(false); onSwitch(next); };

  const photo = opened ? 'open' : view.photo;
  return (
    <div className="auth" role="dialog" aria-modal="true" aria-labelledby="auth-title" data-opened={opened || undefined} data-login={login || undefined}>
      <div className="auth-view" aria-hidden="true">
        {PHOTOS.map((p) => <img key={p} src={`/welcome/${p}.webp`} alt="" fetchPriority={p === photo ? 'high' : 'low'} data-on={p === photo || undefined} data-photo={p} />)}
        <p className="brand">Creators <b>Ghar</b></p>
      </div>
      <button type="button" className="auth-close" aria-label="Close" onClick={onClose}>✕</button>
      <div className="auth-side">
        {checkEmail || submitted ? (
          <div className="auth-form" role="status">
            <h2 id="auth-title">{checkEmail ? 'Check your email.' : 'You are in.'}</h2>
            {checkEmail ? <p>We sent a link to <b>{form.email.trim()}</b>. Open it to finish. Your profile goes live as soon as you confirm, then you can add your photos.</p> : <p>Your profile is now live on Creators Ghar.</p>}
            <button type="button" className="btn" onClick={onClose}>{checkEmail ? 'Got it' : 'Continue'}</button>
            {checkEmail && <p className="auth-foot">Nothing there? <button type="button" onClick={resend}>Send the email again</button></p>}
            {resent && <p role="status" className="auth-foot">{resent}</p>}
          </div>
        ) : (
          <form key={login ? 'login' : 'join'} className="auth-form" onSubmit={submit}>
            <h2 id="auth-title">{view.title}</h2>
            <p>{notice || view.line}</p>
            {!login && (
              <div className="auth-roles" role="group" aria-label="Join as">
                {['Creator', 'Freelancer'].map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => change(r)}>{r}</button>)}
              </div>
            )}
            {!login && <Field label={role === 'Creator' ? 'Your name or channel name' : 'Full name'}><input ref={first} required maxLength={80} autoComplete="name" name="name" value={form.name} onChange={set('name')} /></Field>}
            <Field label="Email"><input ref={login ? first : undefined} type="email" required autoComplete="email" name="email" value={form.email} onChange={set('email')} /></Field>
            <div className="auth-secret">
              <Field label="Password"><input type={show ? 'text' : 'password'} required minLength={login ? undefined : 8} autoComplete={login ? 'current-password' : 'new-password'} name="password" placeholder={login ? '' : 'At least 8 characters'} value={form.password} onChange={set('password')} /></Field>
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
            {role === 'Freelancer' && <Field label="What do you do?"><select value={form.skill} onChange={set('skill')}>{ROLES.filter((r) => r !== CREATOR_ROLE).map((r) => <option key={r}>{r}</option>)}</select></Field>}
            {!login && (
              <div className="auth-pair">
                <Field label="City"><input required maxLength={60} value={form.city} onChange={set('city')} /></Field>
                {role === 'Freelancer' && <Field label="Your rate (optional)"><input maxLength={60} placeholder="NPR 3,500 / day" value={form.rate} onChange={set('rate')} /></Field>}
              </div>
            )}
            {error && <p role="alert" className="auth-error">{error}</p>}
            <button className="btn" disabled={saving || opened}>{opened ? 'Come in' : login ? (saving ? 'Logging in' : 'Log in') : saving ? 'Creating your account' : 'Create account'}</button>
            {unconfirmed && <p className="auth-foot"><button type="button" onClick={resend}>Send the confirmation email again</button></p>}
            {resent && <p role="status" className="auth-foot">{resent}</p>}
            <p className="auth-foot">{login ? <>New here? <button type="button" onClick={() => change('Creator')}>Join as a creator</button> or <button type="button" onClick={() => change('Freelancer')}>as a freelancer</button></> : <>Already have an account? <button type="button" onClick={() => change('Login')}>Log in</button></>}</p>
          </form>
        )}
      </div>
    </div>
  );
}
