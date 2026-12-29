import { useCallback, useEffect, useState } from 'react';
import { useLang } from './lang';
import { supabase } from './supabaseClient';

// Whether this person wants emails about unseen offers and messages, and in which language.
// `wanted` is null until it is known, or when the database has no email step yet.
export function useEmails(userId) {
  const lang = useLang();
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    if (!userId) return undefined;
    let gone = false;
    supabase.from('email_settings').select('wanted, lang').eq('user_id', userId).limit(1)
      .then(({ data, error }) => { if (!gone && !error) setSaved(data[0] || { wanted: true, lang: 'en' }); });
    return () => { gone = true; setSaved(null); };
  }, [userId]);

  const save = useCallback(async (next) => {
    const { error } = await supabase.rpc('set_email_settings', { p_wanted: next.wanted, p_lang: next.lang });
    if (!error) setSaved(next);
    return !error;
  }, []);

  // Emails follow the language of the site.
  useEffect(() => {
    if (!saved || saved.lang === lang) return undefined;
    const soon = setTimeout(() => save({ ...saved, lang }));
    return () => clearTimeout(soon);
  }, [saved, lang, save]);

  return { wanted: saved && saved.wanted, setWanted: (wanted) => save({ lang, wanted }) };
}
