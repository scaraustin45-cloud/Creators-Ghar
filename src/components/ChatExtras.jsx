import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { t } from '../lib/lang';
import { MAX_SECONDS, startRecording } from '../lib/chatFiles';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function Attachment({ message, url }) {
  const voice = message.attachment_kind === 'voice';
  if (!url) return <p className="chat-text">{t(voice ? 'Voice message, loading...' : 'Photo, loading...')}</p>;
  if (voice) return <div className="chat-voice"><audio controls preload="metadata" src={url} aria-label={t('Voice message')} /><span>{clock(message.attachment_seconds || 0)}</span></div>;
  return <a className="chat-photo" href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={t('Open the photo')} /></a>;
}

// Record, listen back, then send or throw away.
export function VoiceRecorder({ onSend, onClose, onError }) {
  const [seconds, setSeconds] = useState(0);
  const [live, setLive] = useState(false);
  const [take, setTake] = useState(null);
  const [sending, setSending] = useState(false);
  const recorder = useRef(null), report = useRef({ onClose, onError });
  useEffect(() => { report.current = { onClose, onError }; });

  useEffect(() => {
    let gone = false, timer, link;
    // Waits a moment so that opening and closing at once never touches the microphone.
    const first = setTimeout(async () => {
      try {
        const made = await startRecording((result) => {
          clearInterval(timer);
          if (gone) return;
          if (!result) { report.current.onClose(); return; }
          link = URL.createObjectURL(result.blob);
          setLive(false); setTake({ ...result, link });
        });
        if (gone) { made.cancel(); return; }
        recorder.current = made;
        setLive(true);
        const began = Date.now();
        timer = setInterval(() => {
          const s = Math.floor((Date.now() - began) / 1000);
          setSeconds(s);
          if (s >= MAX_SECONDS) made.stop();
        }, 250);
      } catch (err) { if (!gone) { report.current.onError(err.message); report.current.onClose(); } }
    });
    return () => { gone = true; clearTimeout(first); clearInterval(timer); recorder.current?.cancel(); if (link) URL.revokeObjectURL(link); };
  }, []);

  const send = async () => { setSending(true); if (!(await onSend(take))) setSending(false); };
  return (
    <div className="chat-recorder">
      {take ? <audio controls src={take.link} aria-label={t('Listen to your recording')} /> : <p role="status">{live ? <><i aria-hidden="true" />{t('Recording {time}', { time: clock(seconds) })}</> : t('Starting the microphone...')}</p>}
      <span>
        <button type="button" className="link" disabled={sending} onClick={() => (live ? recorder.current.cancel() : onClose())}>{take ? t('Delete') : t('Cancel')}</button>
        {take ? <button type="button" className="btn small" disabled={sending} onClick={send}>{sending ? t('Sending') : t('Send')}</button> : <button type="button" className="btn small" disabled={!live} onClick={() => recorder.current.stop()}>{t('Stop')}</button>}
      </span>
    </div>
  );
}

// Asks first, then blocks the other person in this booking.
export function BlockForm({ other, onBlock, onBack }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const block = async () => { setBusy(true); const failed = await onBlock(); if (failed) { setError(failed); setBusy(false); } };
  return (
    <div className="chat-report">
      <h4>{t('Block {name}?', { name: other })}</h4>
      <p>{t('You will not be able to message or book each other. Offers still waiting between you are closed. Work you already agreed stays in your dashboard. They are not told that you blocked them.')}</p>
      {error && <p role="alert" className="chat-error">{t(error)}</p>}
      <span><button type="button" className="btn small danger" disabled={busy} onClick={block}>{busy ? t('Blocking') : t('Yes, block')}</button><button type="button" className="link" onClick={onBack}>{t('Back to chat')}</button></span>
    </div>
  );
}

const REASONS = ['Rude or threatening messages', 'Asking for money or a scam', 'Fake profile', 'Did not pay or did not deliver', 'Something else'];

export function ReportForm({ bookingId, other, onBack, onBlock }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [state, setState] = useState('');
  const [error, setError] = useState('');
  const send = async (e) => {
    e.preventDefault();
    setState('sending'); setError('');
    const { error: failed } = await supabase.rpc('report_person', { p_booking: bookingId, p_reason: reason, p_details: details });
    if (failed) setError(failed.message || 'Your report was not sent. Try again.');
    setState(failed ? '' : 'sent');
  };
  if (state === 'sent') return <div className="chat-report" role="status"><h4>{t('Report sent')}</h4><p>{t('Thank you. Creators Ghar will look at it. {name} is not told that you reported them.', { name: other })}</p><span><button type="button" className="btn small" onClick={onBack}>{t('Back to chat')}</button>{onBlock && <button type="button" className="link" onClick={onBlock}>{t('Block them too')}</button>}</span></div>;
  return (
    <form className="chat-report" onSubmit={send}>
      <h4>{t('Report {name}', { name: other })}</h4>
      <p>{t('Creators Ghar will be able to read this chat to check what happened. {name} is not told.', { name: other })}</p>
      <fieldset><legend>{t('What is wrong?')}</legend>{REASONS.map((r) => <label key={r}><input type="radio" name="reason" required checked={reason === r} onChange={() => setReason(r)} />{t(r)}</label>)}</fieldset>
      <label className="chat-details">{t('Tell us more (optional)')}<textarea rows={3} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
      {error && <p role="alert" className="chat-error">{t(error)}</p>}
      <span><button className="btn small" disabled={state === 'sending'}>{state === 'sending' ? t('Sending') : t('Send report')}</button><button type="button" className="link" onClick={onBack}>{t('Back to chat')}</button></span>
    </form>
  );
}
