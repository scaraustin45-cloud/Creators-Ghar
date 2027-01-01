import { t } from '../lib/lang';

// Dropdowns under the search box. Each pick is { label, any, value, options: [[value, text]], onPick }; an empty value means no limit. `found` says how many fit.
export default function Filters({ picks, found, onClear }) {
  return (
    <div className="picks" role="group" aria-label={t('Filters')}>
      {picks.map(({ label, any, value, options, onPick }) => (
        <label key={label} data-on={Boolean(value) || undefined}>
          <span>{label}</span>
          <select value={value} onChange={(e) => onPick(e.target.value)}><option value="">{any}</option>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
        </label>
      ))}
      {picks.some((p) => p.value) && <p>{found && <span role="status">{found}</span>}<button type="button" className="link" onClick={onClear}>{t('Clear filters')}</button></p>}
    </div>
  );
}
