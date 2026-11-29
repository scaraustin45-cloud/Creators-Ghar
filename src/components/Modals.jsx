import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export function CreatorModal({ creator, onClose, onHire }) {
  if (!creator) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-lg font-bold text-white ${creator.avatarColor}`}>
              {creator.name.split(' ').map((n) => n[0]).join('')}
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">{creator.name}</h3>
              <p className="text-xs font-bold text-orange-600">{creator.role}</p>
              <p className="text-xs text-slate-500">
                {creator.location}, Nepal • ★ {creator.rating} ({creator.completedJobs} jobs)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200">
            ✕
          </button>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600">{creator.bio}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {creator.skills.map((skill) => (
            <span key={skill} className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
              {skill}
            </span>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">Starting Rate</p>
            <p className="text-lg font-black text-slate-900">{creator.rate}</p>
          </div>
          <button
            onClick={onHire}
            className="rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-orange-500/20 hover:bg-orange-600"
          >
            Hire {creator.name.split(' ')[0]}
          </button>
        </div>
      </div>
    </div>
  );
}

export function JoinModal({ role, submitted, onClose, onSubmit }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [primaryRole, setPrimaryRole] = useState('Video Editing (Premiere / DaVinci)');
  const [city, setCity] = useState('Kathmandu');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [localSuccess, setLocalSuccess] = useState(false);

  if (!role) return null;

  const isSubmitted = submitted || localSuccess;

  const handleClose = () => {
    setFullName('');
    setEmail('');
    setPrimaryRole('Video Editing (Premiere / DaVinci)');
    setCity('Kathmandu');
    setErrorMsg('');
    setLocalSuccess(false);
    onClose();
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (role === 'Login') {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name, account_type')
          .eq('email', email.trim().toLowerCase())
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          setErrorMsg('No profile found with that email. Please join first!');
          setLoading(false);
          return;
        }
      } else {
        const { error } = await supabase.from('profiles').insert([
          {
            account_type: role,
            full_name: fullName.trim(),
            email: email.trim().toLowerCase(),
            primary_role: primaryRole,
            city: city.trim() || 'Kathmandu',
          },
        ]);

        if (error) throw error;
      }

      setLocalSuccess(true);
      if (onSubmit) onSubmit(e);
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-black text-slate-900">
            {role === 'Login' ? 'Welcome Back' : `Join as ${role}`}
          </h3>
          <button onClick={handleClose} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200">
            ✕
          </button>
        </div>

        {isSubmitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="text-base font-extrabold text-emerald-700">
              {role === 'Login' ? 'Welcome Back to Creators Ghar!' : 'Profile Saved to Creators Ghar!'}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              {role === 'Login'
                ? 'Your account was found in our database.'
                : 'Your profile is now live in Supabase.'}
            </p>
            <button onClick={handleClose} className="mt-4 rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">
                {errorMsg}
              </div>
            )}

            {role !== 'Login' && (
              <div>
                <label className="block text-xs font-bold text-slate-700">Full Name / Channel Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === 'Creator' ? 'Your channel or creator name' : 'Your full name'}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </div>

            {role !== 'Login' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    {role === 'Freelancer' ? 'Primary Skill' : 'Talent Needed Most'}
                  </label>
                  <select
                    value={primaryRole}
                    onChange={(e) => setPrimaryRole(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  >
                    <option>Video Editing (Premiere / DaVinci)</option>
                    <option>Thumbnail &amp; Graphic Design</option>
                    <option>Web &amp; App Development</option>
                    <option>Scriptwriting &amp; Content</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Kathmandu, Pokhara, Lalitpur"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-orange-500 py-3 text-sm font-extrabold text-white shadow-md shadow-orange-500/20 hover:bg-orange-600 disabled:opacity-60"
            >
              {loading ? 'Saving...' : role === 'Login' ? 'Log In' : `Continue as ${role}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}