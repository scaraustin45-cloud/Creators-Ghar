import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { MAX_SECONDS, startRecording } from '../lib/chatFiles';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function Attachment({ message, url }) {
  const voice = message.attachment_kind === 'voice';
  if (!url) return <p className="chat-text">{voice ? 'Voice message' : 'Photo'}, loading...</p>;
  if (voice) return <div className="chat-voice"><audio controls preload="metadata" src={url} aria-label="Voice message" /><span>{clock(message.attachment_seconds || 0)}</span></div>;
  return <a className="chat-photo" href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt="Open the photo" /></a>;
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
      {take ? <audio controls src={take.link} aria-label="Listen to your recording" /> : <p role="status">{live ? <><i aria-hidden="true" />Recording {clock(seconds)}</> : 'Starting the microphone...'}</p>}
      <span>
        <button type="button" className="link" disabled={sending} onClick={() => (live ? recorder.current.cancel() : onClose())}>{take ? 'Delete' : 'Cancel'}</button>
        {take ? <button type="button" className="btn small" disabled={sending} onClick={send}>{sending ? 'Sending' : 'Send'}</button> : <button type="button" className="btn small" disabled={!live} onClick={() => recorder.current.stop()}>Stop</button>}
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
      <h4>Block {other}?</h4>
      <p>You will not be able to message or book each other. Offers still waiting between you are closed. Work you already agreed stays in your dashboard. They are not told that you blocked them.</p>
      {error && <p role="alert" className="chat-error">{error}</p>}
      <span><button type="button" className="btn small danger" disabled={busy} onClick={block}>{busy ? 'Blocking' : 'Yes, block'}</button><button type="button" className="link" onClick={onBack}>Back to chat</button></span>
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
  if (state === 'sent') return <div className="chat-report" role="status"><h4>Report sent</h4><p>Thank you. Creators Ghar will look at it. {other} is not told that you reported them.</p><span><button type="button" className="btn small" onClick={onBack}>Back to chat</button>{onBlock && <button type="button" className="link" onClick={onBlock}>Block them too</button>}</span></div>;
  return (
    <form className="chat-report" onSubmit={send}>
      <h4>Report {other}</h4>
      <p>Creators Ghar will be able to read this chat to check what happened. {other} is not told.</p>
      <fieldset><legend>What is wrong?</legend>{REASONS.map((r) => <label key={r}><input type="radio" name="reason" required checked={reason === r} onChange={() => setReason(r)} />{r}</label>)}</fieldset>
      <label className="chat-details">Tell us more (optional)<textarea rows={3} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
      {error && <p role="alert" className="chat-error">{error}</p>}
      <span><button className="btn small" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send report'}</button><button type="button" className="link" onClick={onBack}>Back to chat</button></span>
    </form>
  );
}
