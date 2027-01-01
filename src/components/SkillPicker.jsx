import { addSkills, MAX_SKILLS, skillsFor } from '../data/skills';
import { t } from '../lib/lang';

// Tap a suggestion or type your own; tap a chosen skill to take it away. The form holds `typed`, so Save never loses it.
export default function SkillPicker({ role, skills, typed, onType, onChange }) {
  const has = (skill) => skills.some((s) => s.toLowerCase() === skill.toLowerCase());
  const full = skills.length >= MAX_SKILLS;
  const add = (text) => { onChange(addSkills(skills, text)); onType(''); };
  return (
    <div className="skill-pick">
      {skills.length > 0 && <ul aria-label={t('Your skills')}>{skills.map((s) => <li key={s}><button type="button" aria-pressed="true" aria-label={t('Remove {skill}', { skill: s })} onClick={() => onChange(skills.filter((x) => x !== s))}>{s}<i aria-hidden="true">✕</i></button></li>)}</ul>}
      {full ? <p>{t('That is the most you can add.')}</p> : <>
        <div className="skill-type"><input id="skill" value={typed} maxLength={80} enterKeyHint="done" placeholder={t('Type a skill')} onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : onType(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(typed); } }} /></div>
        <ul aria-label={t('Suggestions')}>{skillsFor(role).filter((s) => !has(s)).map((s) => <li key={s}><button type="button" onClick={() => onChange(addSkills(skills, s))}><i aria-hidden="true">+</i>{s}</button></li>)}</ul>
      </>}
    </div>
  );
}
