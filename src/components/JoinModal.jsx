import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ensureProfile, ROLES } from '../lib/profile';
import './JoinModal.css';

const CREATOR_ROLE = 'YouTube Creator / Brand';
const VIEWS = {
  Login: { photo: 'door', title: 'Welcome home.', line: 'Log in to your jobs, bookings and messages.', button: ['Log in', 'Logging in'] },
  Forgot: { photo: 'door', title: 'Lost your key?', line: 'Enter your email and we will send you a link to choose a new password.', button: ['Send me a link', 'Sending'] },
  Reset: { photo: 'door', title: 'Choose a new key.', line: 'Pick a new password. You will use it from now on.', button: ['Save and come in', 'Saving'] },
  Creator: { photo: 'creator', title: 'Find your crew.', line: 'Hire people for your videos, shoots and designs.' },
  Freelancer: { photo: 'freelancer', title: 'Get paid for your craft.', line: 'Creators find you here and book you directly.' },
};
const JOIN = ['Create account', 'Creating your account'];
const PHOTOS = ['door', 'open', 'creator', 'freelancer'];
const Field = ({ label, children }) => <label className="auth-field"><span>{label}</span>{children}</label>;

// Full-screen login and sign-up. The front door of the house opens when you log in.
export default function JoinModal({ role, submitted, notice, onSwitch, onClose, onSubmit }) {
  const [form, setForm] = useState({ email: '', password: '', name: '', skill: ROLES[0], city: 'Kathmandu', rate: '' });
  const [show, setShow] = useState(false);
  const [checkEmail, setCheckEmail] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState('');
  const [saving, setSaving] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState('');
  const first = useRef(null), latest = useRef({ onClose, onSubmit }), entering = useRef(null);
  useEffect(() => { latest.current = { onClose, onSubmit }; });
  const login = role === 'Login', forgot = role === 'Forgot', reset = role === 'Reset', joining = role === 'Creator' || role === 'Freelancer', view = VIEWS[role];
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
    if (!data.session) { setCheckEmail('confirm'); return; }
    await ensureProfile(data.user);
    onSubmit();
  };

  const comeIn = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onSubmit(); return; }
    setOpened(true);
    entering.current = setTimeout(() => latest.current.onSubmit(), 1300);
  };

  const logIn = async () => {
    const { error: failed } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
    if (failed) {
      const waiting = failed.code === 'email_not_confirmed';
      setUnconfirmed(waiting);
      throw new Error(waiting ? 'Please open the link in your confirmation email first.' : failed.code === 'invalid_credentials' ? 'That email and password do not match. Try again.' : failed.message);
    }
    comeIn();
  };

  const askReset = async () => {
    const { error: failed } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: window.location.origin });
    if (failed) throw failed;
    setCheckEmail('reset');
  };

  const saveNew = async () => {
    const { error: failed } = await supabase.auth.updateUser({ password: form.password });
    if (failed) throw new Error(failed.code === 'same_password' ? 'That is your old password. Choose a different one.' : failed.message);
    comeIn();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving || opened) return;
    setError(''); setResent(''); setUnconfirmed(false); setSaving(true);
    try { await (login ? logIn : forgot ? askReset : reset ? saveNew : signUp)(); } catch (err) { setError(err.message || 'Something went wrong. Please try again.'); }
    setSaving(false);
  };

  const resend = async () => {
    if (checkEmail === 'reset') {
      const { error: again } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: window.location.origin });
      setResent(again ? again.message : 'Sent. Check your spam folder too.');
      return;
    }
    const { error: failed } = await supabase.auth.resend({ type: 'signup', email: form.email.trim(), options: { emailRedirectTo: window.location.origin } });
    setResent(failed ? failed.message : 'Sent. Check your spam folder too.');
  };
  const change = (next) => { setError(''); setResent(''); setUnconfirmed(false); onSwitch(next); };

  const photo = opened ? 'open' : view.photo;
  return (
    <div className="auth" role="dialog" aria-modal="true" aria-labelledby="auth-title" data-opened={opened || undefined} data-login={!joining || undefined}>
      <div className="auth-view" aria-hidden="true">
        {PHOTOS.map((p) => <img key={p} src={`/welcome/${p}.webp`} alt="" fetchPriority={p === photo ? 'high' : 'low'} data-on={p === photo || undefined} data-photo={p} />)}
        <p className="brand">Creators <b>Ghar</b></p>
      </div>
      <button type="button" className="auth-close" aria-label="Close" onClick={onClose}>✕</button>
      <div className="auth-side">
        {checkEmail || submitted ? (
          <div className="auth-form" role="status">
            <h2 id="auth-title">{checkEmail ? 'Check your email.' : 'You are in.'}</h2>
            {checkEmail === 'reset' ? <p>If <b>{form.email.trim()}</b> has an account, a link is on its way. Open it on this device to choose a new password.</p> : checkEmail ? <p>We sent a link to <b>{form.email.trim()}</b>. Open it to finish. Your profile goes live as soon as you confirm, then you can add your photos.</p> : <p>Your profile is now live on Creators Ghar.</p>}
            <button type="button" className="btn" onClick={onClose}>{checkEmail ? 'Got it' : 'Continue'}</button>
            {checkEmail && <p className="auth-foot">Nothing there? <button type="button" onClick={resend}>Send the email again</button></p>}
            {resent && <p role="status" className="auth-foot">{resent}</p>}
          </div>
        ) : (
          <form key={joining ? 'join' : role} className="auth-form" onSubmit={submit}>
            <h2 id="auth-title">{view.title}</h2>
            <p>{(!forgot && !reset && notice) || view.line}</p>
            {joining && (
              <div className="auth-roles" role="group" aria-label="Join as">
                {['Creator', 'Freelancer'].map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => change(r)}>{r}</button>)}
              </div>
            )}
            {joining && <Field label={role === 'Creator' ? 'Your name or channel name' : 'Full name'}><input ref={first} required maxLength={80} autoComplete="name" name="name" value={form.name} onChange={set('name')} /></Field>}
            {!reset && <Field label="Email"><input ref={joining ? undefined : first} type="email" required autoComplete="email" name="email" value={form.email} onChange={set('email')} /></Field>}
            {!forgot && <div className="auth-secret">
              <Field label={reset ? 'New password' : 'Password'}><input ref={reset ? first : undefined} type={show ? 'text' : 'password'} required minLength={login ? undefined : 8} autoComplete={login ? 'current-password' : 'new-password'} name="password" placeholder={login ? '' : 'At least 8 characters'} value={form.password} onChange={set('password')} /></Field>
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>}
            {login && <p className="auth-lost"><button type="button" onClick={() => change('Forgot')}>Forgot password?</button></p>}
            {role === 'Freelancer' && <Field label="What do you do?"><select value={form.skill} onChange={set('skill')}>{ROLES.filter((r) => r !== CREATOR_ROLE).map((r) => <option key={r}>{r}</option>)}</select></Field>}
            {joining && (
              <div className="auth-pair">
                <Field label="City"><input required maxLength={60} value={form.city} onChange={set('city')} /></Field>
                {role === 'Freelancer' && <Field label="Your rate (optional)"><input maxLength={60} placeholder="NPR 3,500 / day" value={form.rate} onChange={set('rate')} /></Field>}
              </div>
            )}
            {error && <p role="alert" className="auth-error">{error}</p>}
            <button className="btn" disabled={saving || opened}>{opened ? 'Come in' : (view.button || JOIN)[saving ? 1 : 0]}</button>
            {unconfirmed && <p className="auth-foot"><button type="button" onClick={resend}>Send the confirmation email again</button></p>}
            {resent && <p role="status" className="auth-foot">{resent}</p>}
            {!reset && <p className="auth-foot">{forgot ? <button type="button" onClick={() => change('Login')}>Back to log in</button> : login ? <>New here? <button type="button" onClick={() => change('Creator')}>Join as a creator</button> or <button type="button" onClick={() => change('Freelancer')}>as a freelancer</button></> : <>Already have an account? <button type="button" onClick={() => change('Login')}>Log in</button></>}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
