import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ago, useAway } from '../lib/menu';
import { t } from '../lib/lang';
import { otherIn } from '../lib/profile';
import Face from './Face';

const preview = (m, me) => `${m.sender_id === me ? t('You: ') : ''}${{ photo: t('Photo'), voice: t('Voice message') }[m.attachment_kind] || m.body}`;

// Shortcut in the top bar to every chat of the logged-in person, newest first.
export default function Inbox({ me, people, bookings, unseen, onChat }) {
  const [open, setOpen] = useState(false);
  const [latest, setLatest] = useState(null);
  const box = useRef(null);
  useAway(open, setOpen, box);

  useEffect(() => {
    if (!open) return undefined;
    let gone = false;
    supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(300).then(({ data }) => {
      if (gone) return;
      const newest = {};
      for (const m of data || []) newest[m.booking_id] ??= m;
      setLatest(newest);
    });
    return () => { gone = true; };
  }, [open, unseen]);

  const waiting = unseen.filter((m) => m.sender_id !== me);
  const chats = latest && bookings
    .filter((b) => latest[b.id] || b.status !== 'rejected')
    .map((b) => ({ b, other: otherIn(b, me, people), last: latest[b.id], count: waiting.filter((m) => m.booking_id === b.id).length, at: latest[b.id]?.created_at || b.created_at }))
    .sort((x, y) => new Date(y.at) - new Date(x.at));

  return (
    <div className="dm" ref={box}>
      <button type="button" aria-expanded={open} title={t('Messages')} aria-label={waiting.length ? t('Messages, {n} new', { n: waiting.length }) : t('Messages')} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5h13A2.5 2.5 0 0 1 21 7.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17h-1A2.5 2.5 0 0 1 3 14.5v-7A2.5 2.5 0 0 1 5.5 5ZM8 9.5h8M8 12.5h5" /></svg>
        {waiting.length > 0 && <b>{waiting.length > 9 ? '9+' : waiting.length}</b>}
      </button>
      {open && (
        <div className="bell-list">
          <h3>{t('Messages')}</h3>
          {!chats && <p>{t('Loading your chats...')}</p>}
          {chats?.length === 0 && <p>{t('No chats yet. A chat opens when someone applies for a job or sends an offer.')}</p>}
          <ul>{chats?.map(({ b, other, last, count, at }) => (
            <li key={b.id} data-fresh={count > 0 || undefined}><button type="button" onClick={() => { setOpen(false); onChat(b.id); }}>
              <Face name={other.name} photo={other.photo} />
              <strong>{other.name}{count > 0 && <em>{t('{n} new', { n: count })}</em>}</strong>
              <span className="dm-line">{last ? preview(last, me) : t('No messages yet. Say hello.')}</span>
              <small>{ago(at)}</small>
            </button></li>
          ))}</ul>
        </div>
      )}
    </div>
  );
}
