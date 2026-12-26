import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { canRecord, openFiles, sendFile, shrinkPhoto } from '../lib/chatFiles';
import { Attachment, BlockForm, ReportForm, VoiceRecorder } from './ChatExtras';

const PAGE = 100;
const OFFLINE = 'Could not load the messages. Check your internet and try again.';
const time = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function day(iso) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400000);
  return days < 1 ? 'Today' : days === 1 ? 'Yesterday' : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
const withLinks = (text) => text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a> : part));

// Private chat for one booking. Only its two people can read it. `onRead` runs after new messages are marked as seen.
export default function Chat({ booking, me, onRead, onClose }) {
  const [messages, setMessages] = useState(null);
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [files, setFiles] = useState({});
  const [recording, setRecording] = useState(false);
  const [panel, setPanel] = useState(''); // 'report' or 'block' replaces the messages
  const [blocked, setBlocked] = useState(null); // null until we know
  const links = useRef({}), picker = useRef(null);
  const list = useRef(null), box = useRef(null), latest = useRef(0), limit = useRef(PAGE), atEnd = useRef(true), read = useRef(onRead), close = useRef(onClose);
  useEffect(() => { read.current = onRead; close.current = onClose; });

  const other = booking.client_id === me ? booking.freelancer_name : booking.client_name;
  const otherId = booking.client_id === me ? booking.freelancer_id : booking.client_id;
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
    const before = document.activeElement;
    if (matchMedia('(pointer: fine)').matches) box.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); before?.focus?.({ preventScroll: true }); };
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

  return (
    <div className="chat-back" onPointerDown={(e) => { if (e.target === e.currentTarget && !text.trim() && !recording && !panel) onClose(); }}>
      <section className="chat" role="dialog" aria-modal="true" aria-labelledby="chat-title">
        <header>
          <div><h3 id="chat-title">{other}</h3><p>{booking.project_details}</p></div>
          {blocked === false && <button type="button" className="link" aria-expanded={panel === 'block'} onClick={() => { setRecording(false); setPanel(panel === 'block' ? '' : 'block'); }}>Block</button>}
          <button type="button" className="link" aria-expanded={panel === 'report'} onClick={() => { setRecording(false); setPanel(panel === 'report' ? '' : 'report'); }}>Report</button>
          <button type="button" aria-label="Close chat" onClick={onClose}>✕</button>
        </header>
        {panel === 'report' && <ReportForm bookingId={booking.id} other={other} onBack={() => setPanel('')} onBlock={blocked === false ? () => setPanel('block') : null} />}
        {panel === 'block' && <BlockForm other={other} onBlock={() => block(true)} onBack={() => setPanel('')} />}
        <div className="chat-list" hidden={Boolean(panel)} ref={list} tabIndex={0} role="log" aria-label="Messages" onScroll={(e) => { const l = e.currentTarget; atEnd.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
          {more && <button type="button" className="link" onClick={older}>Show older messages</button>}
          {!messages && !error && <p className="chat-note">Loading messages...</p>}
          {messages?.length === 0 && <p className="chat-note">{closed ? 'No messages were sent.' : `Say hello to ${other}. Talk about the work, the time and the place.`}</p>}
          {messages?.map((m, i) => {
            const mine = m.sender_id === me, newDay = !i || day(m.created_at) !== day(messages[i - 1].created_at);
            return (
              <div key={m.id} className="chat-row" data-mine={mine || undefined}>
                {newDay && <p className="chat-note">{day(m.created_at)}</p>}
                {m.attachment_path ? <Attachment message={m} url={files[m.attachment_path]?.url} /> : <p className="chat-text">{withLinks(m.body)}</p>}
                <small>{time(m.created_at)}{m === lastMine && m.read_at ? ', seen' : ''}</small>
              </div>
            );
          })}
        </div>
        {error && !panel && <p role="alert" className="chat-error">{error}</p>}
        {panel ? null : blocked ? <p className="chat-note chat-closed">You blocked {other}. <button type="button" className="link" onClick={() => block(false)}>Unblock</button></p> : closed ? <p className="chat-note chat-closed">This booking was turned down, so the chat is closed.</p> : recording ? <VoiceRecorder onSend={sendVoice} onError={setError} onClose={() => setRecording(false)} /> : (
          <form onSubmit={send}>
            <input ref={picker} type="file" accept="image/*" multiple hidden onChange={pick} />
            <button type="button" className="chat-tool" aria-label="Send photos" title="Send photos" disabled={sending} onClick={() => picker.current.click()}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="10" r="1.6" /><path d="m4 17 5-4 3.5 2.5L16 12l5 4.5" /></svg></button>
            {canRecord() && <button type="button" className="chat-tool" aria-label="Record a voice message" title="Record a voice message" disabled={sending} onClick={() => { setError(''); setRecording(true); }}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg></button>}
            <textarea ref={box} rows={2} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} placeholder="Message" aria-label={`Message to ${other}`} />
            <button className="btn small" disabled={sending || !text.trim()}>{sending ? 'Sending' : 'Send'}</button>
          </form>
        )}
      </section>
    </div>
  );
}
