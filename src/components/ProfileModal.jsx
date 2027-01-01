import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { uploadMedia } from '../lib/uploadMedia';
import { useScreen } from '../lib/screen';
import { t } from '../lib/lang';
import { workOf } from '../lib/works';
import { addSkills } from '../data/skills';
import Photo from './Photo';
import SkillPicker from './SkillPicker';
import { PROFILE_COLUMNS, ROLES } from '../lib/profile';

const FIELD = 'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none';
const FILE = 'mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-amber-500/15 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-500/25';
const Field = ({ label, children }) => <label className="block text-xs font-bold text-slate-700">{label}{children}</label>;

// Creates or edits the logged-in person's own profile.
export default function ProfileModal({ user, profile, intro, onClose, onSaved }) {
  const [form, setForm] = useState({
    full_name: profile?.full_name || (user.name?.includes('@') ? '' : user.name) || '', primary_role: profile?.primary_role || ROLES[0], city: profile?.city || 'Kathmandu',
    rate: profile?.rate || '', about: profile?.about || '',
  });
  const [skills, setSkills] = useState(profile?.skills || []);
  const [typedSkill, setTypedSkill] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [kept, setKept] = useState(profile?.portfolio_urls || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useScreen(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const roles = ROLES.includes(form.primary_role) ? ROLES : [form.primary_role, ...ROLES];

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const row = { ...form, full_name: form.full_name.trim(), rate: form.rate.trim() || null, about: form.about.trim() || null, skills: addSkills(skills, typedSkill), portfolio_urls: [...kept] };
      if (avatar) row.avatar_url = await uploadMedia(avatar, 'avatars');
      for (const file of photos) row.portfolio_urls.push(await uploadMedia(file, 'portfolios'));
      const table = supabase.from('profiles');
      const { data, error: failed } = await (profile
        ? table.update(row).eq('id', profile.id)
        : table.insert([{ ...row, user_id: user.id, account_type: user.accountType }])).select(PROFILE_COLUMNS);
      if (failed) throw failed;
      if (!data.length) throw new Error('Your changes were not saved. Log in again and retry.');
      onSaved(data[0]);
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
      setSaving(false);
    }
  };

  return (
    <div className="cg-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="profile-title" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-stone-200 bg-[#FAF8F4] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h3 id="profile-title" className="text-xl font-bold text-[#0B0F19]">{profile ? t('Your profile') : t('Finish your profile')}</h3>
          <button type="button" aria-label={t('Close')} onClick={onClose} className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-stone-100">✕</button>
        </div>
        {intro && <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{t(intro)}</p>}
        <form onSubmit={save} className="mt-5 space-y-3.5">
          <Field label={t('Full name or channel name')}><input required maxLength={80} value={form.full_name} onChange={set('full_name')} className={FIELD} /></Field>
          <Field label={t('Main role')}><select value={form.primary_role} onChange={set('primary_role')} className={FIELD}>{roles.map((r) => <option key={r} value={r}>{t(r)}</option>)}</select></Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t('City')}><input required value={form.city} onChange={set('city')} className={FIELD} /></Field>
            <Field label={t('Rate')}><input value={form.rate} onChange={set('rate')} placeholder={t('e.g. NPR 3,500 / day')} className={FIELD} /></Field>
          </div>
          <Field label={t('About me')}><textarea rows={4} maxLength={1000} value={form.about} onChange={set('about')} placeholder={t('What do you do, how long have you done it, and what are you best at?')} className={FIELD} /></Field>
          {!/creator/i.test(form.primary_role) && <div className="block text-xs font-bold text-slate-700"><label htmlFor="skill">{t('Skills')}</label><SkillPicker role={form.primary_role} skills={skills} typed={typedSkill} onType={setTypedSkill} onChange={setSkills} /></div>}
          <Field label={profile?.avatar_url ? t('Change profile photo') : t('Profile photo')}><input type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files?.[0] || null)} className={FILE} /></Field>
          <Field label={t('Add work samples')}><input type="file" accept="image/*" multiple onChange={(e) => setPhotos([...e.target.files])} className={FILE} /></Field>
          {kept.length > 0 && <div className="flex flex-wrap gap-2">{kept.map((url, i) => (
            <span key={url} className="relative"><Photo src={workOf(url).thumb} width={256} alt={t('Work sample {n}', { n: i + 1 })} className="h-16 w-16 rounded-xl border border-stone-200 object-cover" />
              <button type="button" aria-label={t('Remove work sample {n}', { n: i + 1 })} onClick={() => setKept(kept.filter((u) => u !== url))} className="absolute -right-1.5 -top-1.5 h-7 w-7 rounded-full border border-stone-300 bg-white text-xs text-slate-700">✕</button></span>
          ))}</div>}
          {error && <p role="alert" className="text-xs font-semibold text-red-600">{t(error)}</p>}
          <button type="submit" disabled={saving} className="w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-bold text-[#050712] disabled:opacity-60">{saving ? t('Saving...') : t('Save profile')}</button>
        </form>
      </div>
    </div>
  );
}
