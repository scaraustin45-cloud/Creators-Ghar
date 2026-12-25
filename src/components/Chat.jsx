import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const PAGE = 100;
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
  const list = useRef(null), box = useRef(null), latest = useRef(0), limit = useRef(PAGE), atEnd = useRef(true), read = useRef(onRead), close = useRef(onClose);
  useEffect(() => { read.current = onRead; close.current = onClose; });

  const other = booking.client_id === me ? booking.freelancer_name : booking.client_name;
  const closed = booking.status === 'rejected';

  const load = useCallback(async () => {
    const turn = ++latest.current;
    const { data, error: failed } = await supabase.from('messages').select('id, created_at, sender_id, body, read_at').eq('booking_id', booking.id).order('created_at', { ascending: false }).limit(limit.current);
    if (turn !== latest.current) return;
    if (failed) { setError('Could not load the messages. Check your internet and try again.'); return; }
    setError('');
    setMore(data.length === limit.current);
    setMessages([...data].reverse());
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
    const before = document.activeElement;
    if (matchMedia('(pointer: fine)').matches) box.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); before?.focus?.({ preventScroll: true }); };
  }, []);

  // Follow new messages, unless the person has scrolled up to read older ones.
  const last = messages?.at(-1)?.id;
  useLayoutEffect(() => { if (atEnd.current && list.current) list.current.scrollTop = list.current.scrollHeight; }, [last]);

  const send = async (e) => {
    e?.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true);
    const { error: failed } = await supabase.rpc('send_message', { p_booking: booking.id, p_body: text });
    if (failed) setError(failed.message || 'Your message was not sent. Try again.');
    else { setText(''); atEnd.current = true; await load(); }
    setSending(false);
    box.current?.focus();
  };
  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) send(e);
  };
  const older = () => { atEnd.current = false; limit.current += PAGE; load(); };
  const lastMine = messages?.findLast((m) => m.sender_id === me);

  return (
    <div className="chat-back" onPointerDown={(e) => { if (e.target === e.currentTarget && !text.trim()) onClose(); }}>
      <section className="chat" role="dialog" aria-modal="true" aria-labelledby="chat-title">
        <header>
          <div><h3 id="chat-title">{other}</h3><p>{booking.project_details}</p></div>
          <button type="button" aria-label="Close chat" onClick={onClose}>✕</button>
        </header>
        <div className="chat-list" ref={list} tabIndex={0} role="log" aria-label="Messages" onScroll={(e) => { const l = e.currentTarget; atEnd.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
          {more && <button type="button" className="link" onClick={older}>Show older messages</button>}
          {!messages && !error && <p className="chat-note">Loading messages...</p>}
          {messages?.length === 0 && <p className="chat-note">{closed ? 'No messages were sent.' : `Say hello to ${other}. Talk about the work, the time and the place.`}</p>}
          {messages?.map((m, i) => {
            const mine = m.sender_id === me, newDay = !i || day(m.created_at) !== day(messages[i - 1].created_at);
            return (
              <div key={m.id} className="chat-row" data-mine={mine || undefined}>
                {newDay && <p className="chat-note">{day(m.created_at)}</p>}
                <p className="chat-text">{withLinks(m.body)}</p>
                <small>{time(m.created_at)}{m === lastMine && m.read_at ? ', seen' : ''}</small>
              </div>
            );
          })}
        </div>
        {error && <p role="alert" className="chat-error">{error}</p>}
        {closed ? <p className="chat-note chat-closed">This booking was turned down, so the chat is closed.</p> : (
          <form onSubmit={send}>
            <textarea ref={box} rows={2} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} placeholder="Write a message" aria-label={`Message to ${other}`} />
            <button className="btn small" disabled={sending || !text.trim()}>{sending ? 'Sending' : 'Send'}</button>
          </form>
        )}
      </section>
    </div>
  );
}
