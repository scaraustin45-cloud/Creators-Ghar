import { useState } from 'react';
import { t } from '../lib/lang';

// One box for people and jobs. `value` is the search now showing; `onSearch` runs on Enter or the button.
export default function SearchBox({ value = '', onSearch }) {
  const [text, setText] = useState(value);
  const submit = (e) => { e.preventDefault(); e.target.querySelector('input').blur(); onSearch(text.trim()); };
  return (
    <form className="find" role="search" onSubmit={submit}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20 20" /></svg>
      <input type="search" enterKeyHint="search" autoComplete="off" maxLength="80" aria-label={t('What do you need?')} placeholder={t('Try: wedding video')} value={text} onChange={(e) => { setText(e.target.value); if (!e.target.value && value) onSearch(''); }} />
      <button type="submit" className="btn">{t('Search')}</button>
    </form>
  );
}
