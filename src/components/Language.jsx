import { useState } from 'react';
import { hasChosen, isNepali, setLang } from '../lib/lang';
import { useScreen } from '../lib/screen';

const focus = (box) => box?.focus({ preventScroll: true });

function Ask({ onPick }) {
  useScreen(() => onPick('en'), { lock: true });
  return (
    <div className="lang-back" onClick={(e) => { if (e.target === e.currentTarget) onPick('en'); }}>
      <div className="lang" ref={focus} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="lang-title">
        <h2 id="lang-title"><span lang="ne">भाषा छान्नुहोस्</span></h2>
        <p lang="en">Choose your language</p>
        <button type="button" className="btn" lang="ne" onClick={() => onPick('ne')}>नेपाली</button>
        <button type="button" className="btn ghost" lang="en" onClick={() => onPick('en')}>English</button>
        <small><span lang="ne">पछि माथिबाट फेर्न सकिन्छ।</span> <span lang="en">You can change it later at the top.</span></small>
      </div>
    </div>
  );
}

// Asks once, on the first visit.
export function LanguagePopup() {
  const [open, setOpen] = useState(() => !hasChosen());
  return open ? <Ask onPick={(l) => { setLang(l).catch(() => {}); setOpen(false); }} /> : null;
}

// The small button in the top bar names the other language, in that language.
export function LanguageButton() {
  const next = isNepali() ? 'en' : 'ne';
  return <button type="button" className="lang-switch" lang={next} aria-label={next === 'ne' ? 'नेपालीमा हेर्नुहोस्' : 'Read in English'} onClick={() => setLang(next).catch(() => {})}>{next === 'ne' ? 'नेपाली' : 'English'}</button>;
}
