import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// Booking news for the logged-in person. `onNews` runs whenever something new arrives.
export default function NotificationBell({ userId, onNews, onOpen, onChat }) {
  const [notes, setNotes] = useState([]);
  const [open, setOpen] = useState(false);
  const box = useRef(null), newest = useRef(null), news = useRef(onNews);
  useEffect(() => { news.current = onNews; });

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('notifications').select('id, created_at, booking_id, title, body, read_at').order('created_at', { ascending: false }).limit(30);
    if (error) return;
    setNotes(data);
    const top = data[0]?.id || null;
    if (newest.current !== null && top !== newest.current) news.current();
    newest.current = top || '';
  }, []);

  useEffect(() => {
    const first = setTimeout(load);
    const channel = supabase.channel(`notes-${userId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, load).subscribe();
    // Live updates can drop on mobile data, so also look when the page is reopened and once a minute.
    const look = () => { if (!document.hidden) load(); };
    const timer = setInterval(look, 60000);
    document.addEventListener('visibilitychange', look);
    window.addEventListener('cg:messages-read', load);
    return () => { window.removeEventListener('cg:messages-read', load); clearTimeout(first); clearInterval(timer); document.removeEventListener('visibilitychange', look); supabase.removeChannel(channel); };
  }, [userId, load]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away); };
  }, [open]);

  const unread = notes.filter((n) => !n.read_at).length;
  const toggle = async () => {
    setOpen(!open);
    if (open || !unread) return;
    const now = new Date().toISOString(), ids = notes.filter((n) => !n.read_at).map((n) => n.id);
    const { error } = await supabase.from('notifications').update({ read_at: now }).in('id', ids);
    if (!error) setNotes((list) => list.map((n) => (ids.includes(n.id) ? { ...n, read_at: now, fresh: true } : n)));
  };

  return (
    <div className="bell" ref={box}>
      <button type="button" aria-expanded={open} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} onClick={toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7ZM10 20.5h4" /></svg>
        {unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}
      </button>
      {open && (
        <div className="bell-list">
          <h3>Notifications</h3>
          {!notes.length && <p>Nothing yet. You will see new offers, answers and messages here.</p>}
          <ul>{notes.map((n) => (
            <li key={n.id} data-fresh={!n.read_at || n.fresh || undefined}><button type="button" onClick={() => { setOpen(false); (n.booking_id && n.title.startsWith('New message from ') ? onChat : onOpen)(n.booking_id); }}><strong>{n.title}</strong><span>{n.body}</span><small>{ago(n.created_at)}</small></button></li>
          ))}</ul>
        </div>
      )}
    </div>
  );
}
