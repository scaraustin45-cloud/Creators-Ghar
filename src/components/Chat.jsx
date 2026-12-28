import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { canRecord, openFiles, sendFile } from '../lib/chatFiles';
import { shrinkPhoto } from '../lib/shrinkPhoto';
import { showDate, t } from '../lib/lang';
import { longDay, money, otherIn } from '../lib/profile';
import { useScreen } from '../lib/screen';
import { Attachment, BlockForm, ReportForm, VoiceRecorder } from './ChatExtras';
import Face from './Face';

const PAGE = 100;
const OFFLINE = 'Could not load the messages. Check your internet and try again.';
const time = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function day(iso) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400000);
  return days < 1 ? t('Today') : days === 1 ? t('Yesterday') : showDate(new Date(iso));
}
const withLinks = (text) => text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a> : part));

// Messages sent close together by one person read as one group, with one photo and one time.
const together = (a, b) => Boolean(a && b) && a.sender_id === b.sender_id && day(a.created_at) === day(b.created_at) && new Date(b.created_at) - new Date(a.created_at) < 5 * 60000;
const EMOJI = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f|\s){1,14}$/u;
const FIRST_WORDS = { hiring: ['Hi! 👋', 'When can you start?', 'Can you show me some of your work?'], working: ['Hi! 👋', 'I am free on that date.', 'Can you tell me more about the work?'] };

// The offer that started the chat, with the answer buttons for the person who received it.
function Offer({ booking, me, other, onStatus, onError }) {
  const [busy, setBusy] = useState(false);
  const sent = booking.sender_id === me, status = booking.status || 'pending';
  const answer = async (next) => { setBusy(true); onError(await onStatus(booking.id, next) || ''); setBusy(false); };
  return (
    <div className="chat-offer">
      <p>{sent ? t(booking.gig_id ? 'You applied for the job' : 'You sent an offer') : t(booking.gig_id ? '{name} applied for the job' : '{name} sent an offer', { name: other })}</p>
      <strong>{money(booking.offered_budget)}</strong>
      <p>{booking.proposed_date ? longDay(booking.proposed_date) : t('Flexible date')}</p>
      {booking.project_details && <blockquote>{booking.project_details}</blockquote>}
      {status === 'pending' && !sent
        ? <span className="row"><button type="button" className="btn small" disabled={busy} onClick={() => answer('accepted')}>{t('Accept')}</button><button type="button" className="btn ghost small" disabled={busy} onClick={() => answer('rejected')}>{t('Reject')}</button></span>
        : <em>{t({ pending: 'Waiting for an answer', accepted: 'Accepted', delivered: 'Work delivered', completed: 'Finished', rejected: 'Turned down' }[status])}</em>}
    </div>
  );
}

// Private chat for one booking. Only its two people can read it. `onRead` runs after new messages are marked as seen.
export default function Chat({ booking, me, people, onStatus, onPerson, onRead, onClose }) {
  const [messages, setMessages] = useState(null);
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [files, setFiles] = useState({});
  const [recording, setRecording] = useState(false);
  const [panel, setPanel] = useState(''); // 'report' or 'block' replaces the messages
  const [blocked, setBlocked] = useState(null); // null until we know
  const [menu, setMenu] = useState(false);
  const links = useRef({}), picker = useRef(null);
  const list = useRef(null), box = useRef(null), latest = useRef(0), limit = useRef(PAGE), atEnd = useRef(true), read = useRef(onRead);
  useEffect(() => { read.current = onRead; });
  useScreen(() => (menu ? setMenu(false) : onClose()));

  const { id: otherId, hiring, person, name: other, photo, role } = otherIn(booking, me, people);
  const closed = booking.status === 'rejected';

  const load = useCallback(async () => {
    const turn = ++latest.current;
    const { data, error: failed } = await supabase.from('messages').select('*').eq('booking_id', booking.id).order('created_at', { ascending: false }).limit(limit.current);
    if (turn !== latest.current) return;
    if (failed) { setError(OFFLINE); return; }
    setError((now) => (now === OFFLINE ? '' : now));
    setMore(data.length === limit.current);
    setMessages([...data].reverse());
    openFiles(data, links.current).then((fresh) => { if (fresh !== links.current) { links.current = fresh; setFiles(fresh); } });
    if (!document.hidden && data.some((m) => m.sender_id !== me && !m.read_at)) {
      const { error: unread } = await supabase.rpc('read_messages', { p_booking: booking.id });
      if (!unread) read.current();
    }
  }, [booking.id, me]);

  useEffect(() => {
    const look = () => { if (!document.hidden) load(); };
    const first = setTimeout(load);
    const channel = supabase.channel(`chat-${booking.id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `booking_id=eq.${booking.id}` }, load).subscribe();
    // Live updates can drop on mobile data, so also look every few seconds while the chat is open.
    const timer = setInterval(look, 5000);
    document.addEventListener('visibilitychange', look);
    return () => { latest.current += 1; clearTimeout(first); clearInterval(timer); document.removeEventListener('visibilitychange', look); supabase.removeChannel(channel); };
  }, [booking.id, load]);

  useEffect(() => {
    if (!otherId) return undefined;
    let gone = false;
    supabase.from('blocks').select('blocked_id').eq('blocked_id', otherId).then(({ data }) => { if (!gone && data) setBlocked(data.length > 0); });
    return () => { gone = true; };
  }, [otherId]);

  const block = async (on) => {
    const { error: failed } = await supabase.rpc('set_block', { p_booking: booking.id, p_on: on });
    if (failed) { if (!on) setError(failed.message); return failed.message; }
    setBlocked(on); setPanel(''); setError('');
    read.current();
    return '';
  };

  useEffect(() => {
    if (matchMedia('(pointer: fine)').matches) box.current?.focus();
  }, []);

  // Follow new messages, unless the person has scrolled up to read older ones.
  const last = messages?.at(-1)?.id;
  useLayoutEffect(() => { if (atEnd.current && list.current) list.current.scrollTop = list.current.scrollHeight; }, [last, files, panel]);

  const send = async (e) => {
    e?.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true); setError('');
    const { error: failed } = await supabase.rpc('send_message', { p_booking: booking.id, p_body: text });
    if (failed) setError(failed.message || 'Your message was not sent. Try again.');
    else { setText(''); atEnd.current = true; await load(); }
    setSending(false);
    box.current?.focus();
  };
  const sendAll = async (jobs) => {
    setSending(true); setError('');
    let sent = true;
    try { for (const job of jobs) await job(); } catch (err) { setError(err.message); sent = false; }
    atEnd.current = true;
    await load();
    setSending(false);
    return sent;
  };
  const pick = (e) => {
    const photos = [...e.target.files].slice(0, 10);
    e.target.value = '';
    if (photos.length) sendAll(photos.map((p) => async () => sendFile(booking.id, await shrinkPhoto(p), 'photo')));
  };
  const sendVoice = async (take) => {
    const sent = await sendAll([() => sendFile(booking.id, take.blob, 'voice', take.seconds)]);
    if (sent) setRecording(false);
    return sent;
  };
  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) send(e);
  };
  const older = () => { atEnd.current = false; limit.current += PAGE; load(); };
  const lastMine = messages?.findLast((m) => m.sender_id === me);
  const show = (next) => { setMenu(false); setRecording(false); setPanel(next); };
  const start = (words) => { setText(words); box.current?.focus(); };

  return (
    <div className="chat-back" onPointerDown={(e) => { if (e.target === e.currentTarget && !text.trim() && !recording && !panel) onClose(); }}>
      <section className="chat" role="dialog" aria-modal="true" aria-labelledby="chat-title" onPointerDown={(e) => { if (menu && !e.target.closest('.chat-menu')) setMenu(false); }}>
        <header>
          <button type="button" className="chat-who" disabled={!person} title={person ? t('See profile') : undefined} onClick={() => onPerson(person)}><Face name={other} photo={photo} /><span><strong id="chat-title">{other}</strong><small>{role || t(hiring ? 'Freelancer' : 'Creator')}</small></span></button>
          <div className="chat-menu">
            <button type="button" className="chat-icon" aria-label={t('More options')} aria-expanded={menu} onClick={() => setMenu(!menu)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="12" cy="18.5" r="1.4" /></svg></button>
            {menu && <div>
              {person && <button type="button" onClick={() => { setMenu(false); onPerson(person); }}>{t('See profile')}</button>}
              {blocked === false && <button type="button" onClick={() => show('block')}>{t('Block')}</button>}
              <button type="button" onClick={() => show('report')}>{t('Report')}</button>
            </div>}
          </div>
          <button type="button" className="chat-icon" aria-label={t('Close chat')} onClick={onClose}>✕</button>
        </header>
        {panel === 'report' && <ReportForm bookingId={booking.id} other={other} onBack={() => setPanel('')} onBlock={blocked === false ? () => setPanel('block') : null} />}
        {panel === 'block' && <BlockForm other={other} onBlock={() => block(true)} onBack={() => setPanel('')} />}
        <div className="chat-list" hidden={Boolean(panel)} ref={list} tabIndex={0} role="log" aria-label={t('Messages')} onScroll={(e) => { const l = e.currentTarget; atEnd.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
          {more && <button type="button" className="link" onClick={older}>{t('Show older messages')}</button>}
          {messages && !more && <Offer booking={booking} me={me} other={other} onStatus={onStatus} onError={setError} />}
          {!messages && !error && <p className="chat-note">{t('Loading messages...')}</p>}
          {messages?.length === 0 && <p className="chat-note">{closed ? t('No messages were sent.') : t('Say hello to {name}. Talk about the work, the time and the place.', { name: other })}</p>}
          {messages?.map((m, i) => {
            const mine = m.sender_id === me, newDay = !i || day(m.created_at) !== day(messages[i - 1].created_at);
            const joined = together(messages[i - 1], m), ends = !together(m, messages[i + 1]);
            return (
              <div key={m.id} className="chat-row" data-mine={mine || undefined} data-joined={joined || undefined}>
                {newDay && <p className="chat-note">{day(m.created_at)}</p>}
                {m.attachment_path ? <Attachment message={m} url={files[m.attachment_path]?.url} /> : <p className="chat-text" data-big={EMOJI.test(m.body) || undefined}>{withLinks(m.body)}</p>}
                {ends && !mine && <Face name={other} photo={photo} />}
                {(ends || m === lastMine) && <small>{time(m.created_at)}{m === lastMine && m.read_at ? t(', seen') : ''}</small>}
              </div>
            );
          })}
        </div>
        {error && !panel && <p role="alert" className="chat-error">{t(error)}</p>}
        {panel ? null : blocked ? <p className="chat-note chat-closed">{t('You blocked {name}.', { name: other })} <button type="button" className="link" onClick={() => block(false)}>{t('Unblock')}</button></p> : closed ? <p className="chat-note chat-closed">{t('This booking was turned down, so the chat is closed.')}</p> : recording ? <VoiceRecorder onSend={sendVoice} onError={setError} onClose={() => setRecording(false)} /> : (
          <form onSubmit={send}>
            {messages && !lastMine && !text && <div className="chat-first">{FIRST_WORDS[hiring ? 'hiring' : 'working'].map((w) => <button key={w} type="button" onClick={() => start(t(w))}>{t(w)}</button>)}</div>}
            <input ref={picker} type="file" accept="image/*" multiple hidden onChange={pick} />
            <button type="button" className="chat-tool" aria-label={t('Send photos')} title={t('Send photos')} disabled={sending} onClick={() => picker.current.click()}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="10" r="1.6" /><path d="m4 17 5-4 3.5 2.5L16 12l5 4.5" /></svg></button>
            {canRecord() && <button type="button" className="chat-tool" aria-label={t('Record a voice message')} title={t('Record a voice message')} disabled={sending} onClick={() => { setError(''); setRecording(true); }}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg></button>}
            <textarea ref={box} rows={1} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} placeholder={t('Write a message')} aria-label={t('Message {name}', { name: other })} />
            <button className="btn chat-send" aria-label={sending ? t('Sending') : t('Send')} title={t('Send')} data-busy={sending || undefined} disabled={sending || !text.trim()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12 3.8 4.6 20.5 12 3.8 19.4Zm0 0h7" /></svg></button>
          </form>
        )}
      </section>
    </div>
  );
}
