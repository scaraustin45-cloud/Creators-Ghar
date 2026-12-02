import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { uploadMedia } from '../lib/uploadMedia';

export function CreatorModal({ creator, onClose, onHire }) {
  if (!creator) return null;

  const portfolio = Array.isArray(creator.portfolioUrls) ? creator.portfolioUrls : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {creator.avatarUrl ? (
              <img
                src={creator.avatarUrl}
                alt={creator.name}
                className="h-14 w-14 rounded-2xl object-cover shadow-md"
              />
            ) : (
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-lg font-extrabold text-white shadow-md ${creator.avatarColor}`}>
                {creator.name.split(' ').map((n) => n[0]).join('')}
              </div>
            )}
            <div>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-600">
                {creator.badge}
              </span>
              <h3 className="mt-1 text-xl font-black text-slate-900">{creator.name}</h3>
              <p className="text-xs font-medium text-slate-500">{creator.location}, Nepal • Reply {creator.responseTime}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">Primary Role</p>
          <p className="mt-1 text-base font-extrabold text-slate-900">{creator.role}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {creator.skills.map((skill) => (
              <span key={skill} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                {skill}
              </span>
            ))}
          </div>
        </div>

        {portfolio.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">Portfolio Samples</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {portfolio.map((url, idx) => (
                <a
                  key={`${url}-${idx}`}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                >
                  <img
                    src={url}
                    alt={`${creator.name} work ${idx + 1}`}
                    className="h-24 w-full object-cover transition group-hover:scale-105"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-500">Starting Rate</p>
            <p className="text-lg font-black text-orange-600">{creator.rate}</p>
          </div>
          <button
            onClick={() => onHire(creator)}
            className="rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-amber-600"
          >
            Hire {creator.name.split(' ')[0]}
          </button>
        </div>
      </div>
    </div>
  );
}

export function HireModal({ freelancer, onClose }) {
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [projectDetails, setProjectDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!freelancer) return null;

  const handleHireSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setErrorMsg('');

    const { error } = await supabase.from('inquiries').insert([
      {
        freelancer_name: freelancer.name,
        client_name: clientName,
        client_contact: clientContact,
        project_details: projectDetails,
      },
    ]);

    setSending(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      setSent(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider text-orange-500 uppercase">Direct Hire Inquiry</span>
            <h3 className="text-xl font-black text-slate-900">Hire {freelancer.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="text-base font-black text-emerald-800">Inquiry Sent to {freelancer.name}!</p>
            <p className="mt-1 text-xs text-emerald-700">
              Saved directly to Creators Ghar database. They will reach out on your WhatsApp / Email soon.
            </p>
            <button
              onClick={onClose}
              className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-orange-500"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleHireSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700">Your Name / Channel Name</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. MrXetri Vlogs"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">WhatsApp Number or Email</label>
              <input
                type="text"
                required
                value={clientContact}
                onChange={(e) => setClientContact(e.target.value)}
                placeholder="e.g. 98XXXXXXXX or you@gmail.com"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Project Details &amp; Budget (NPR)</label>
              <textarea
                rows={3}
                required
                value={projectDetails}
                onChange={(e) => setProjectDetails(e.target.value)}
                placeholder="Describe your video, thumbnail, or project + NPR budget..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60"
            >
              {sending ? 'Sending Inquiry...' : 'Send Hire Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function PostGigModal({ isOpen, defaultCreatorName = '', onClose, onGigPosted }) {
  const [title, setTitle] = useState('');
  const [creatorName, setCreatorName] = useState(defaultCreatorName);
  const [categoryTag, setCategoryTag] = useState('Video Editing');
  const [budget, setBudget] = useState('NPR 5,000');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [posting, setPosting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0] || null;
    setCoverFile(file);
    setCoverPreview(file ? URL.createObjectURL(file) : '');
  };

  const handleGigSubmit = async (e) => {
    e.preventDefault();
    setPosting(true);
    setErrorMsg('');

    try {
      let coverUrl = null;
      if (coverFile) {
        coverUrl = await uploadMedia(coverFile, 'gigs');
      }

      const { error } = await supabase.from('gigs').insert([
        {
          title,
          creator_name: creatorName || defaultCreatorName || 'Creator',
          category_tag: categoryTag,
          budget,
          cover_url: coverUrl,
        },
      ]);

      if (error) {
        setErrorMsg(error.message);
      } else {
        setTitle('');
        setCoverFile(null);
        setCoverPreview('');
        onGigPosted();
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload cover photo');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider text-orange-500 uppercase">Creator Job Board</span>
            <h3 className="text-xl font-black text-slate-900">Post a New Gig</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleGigSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700">Gig Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Need 4 Retention-Edited YouTube Vlogs / Month"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Creator / Channel Name</label>
            <input
              type="text"
              required
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              placeholder="e.g. MrXetri Vlogs"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Category</label>
            <select
              value={categoryTag}
              onChange={(e) => setCategoryTag(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option>Video Editing</option>
              <option>Thumbnail Design</option>
              <option>Production &amp; Camera</option>
              <option>Scriptwriting</option>
              <option>Web &amp; App Dev</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Budget (NPR)</label>
            <input
              type="text"
              required
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g. NPR 12,000 / month"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Gig Cover / Thumbnail Photo (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-orange-50 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-orange-600 hover:file:bg-orange-100"
            />
            {coverPreview && (
              <img
                src={coverPreview}
                alt="Gig cover preview"
                className="mt-2.5 h-32 w-full rounded-2xl border border-slate-200 object-cover"
              />
            )}
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={posting}
            className="w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60"
          >
            {posting ? 'Uploading & Publishing...' : 'Publish Gig'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function JoinModal({ role, submitted, onClose, onSubmit }) {
  const [fullName, setFullName] = useState('');
  const [primaryRole, setPrimaryRole] = useState('Video Editing (Premiere / DaVinci)');
  const [city, setCity] = useState('Kathmandu');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [portfolioFiles, setPortfolioFiles] = useState([]);
  const [portfolioPreviews, setPortfolioPreviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!role) return null;

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0] || null;
    setAvatarFile(file);
    setAvatarPreview(file ? URL.createObjectURL(file) : '');
  };

  const handlePortfolioChange = (e) => {
    const files = Array.from(e.target.files || []);
    setPortfolioFiles(files);
    setPortfolioPreviews(files.map((f) => URL.createObjectURL(f)));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (role !== 'Login') {
      setSaving(true);
      try {
        let avatarUrl = null;
        if (avatarFile) {
          avatarUrl = await uploadMedia(avatarFile, 'avatars');
        }

        const uploadedPortfolioUrls = [];
        for (const file of portfolioFiles) {
          const url = await uploadMedia(file, 'portfolios');
          if (url) uploadedPortfolioUrls.push(url);
        }

        const { error } = await supabase.from('profiles').insert([
          {
            account_type: role,
            full_name: fullName,
            primary_role: primaryRole,
            city,
            avatar_url: avatarUrl,
            portfolio_urls: uploadedPortfolioUrls,
          },
        ]);

        if (error) {
          setErrorMsg(error.message);
          setSaving(false);
          return;
        }

        setSaving(false);
        onSubmit(e, { avatarUrl, portfolioUrls: uploadedPortfolioUrls });
      } catch (err) {
        setErrorMsg(err.message || 'Failed to upload photos');
        setSaving(false);
      }
      return;
    }

    onSubmit(e);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-black text-slate-900">
            {role === 'Login' ? 'Welcome Back' : `Join as ${role}`}
          </h3>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="text-base font-black text-emerald-800">You’re In!</p>
            <p className="mt-1 text-xs text-emerald-700">Your profile is now live on Creators Ghar.</p>
            <button onClick={onClose} className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-orange-500">
              Continue
            </button>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Austin Scar"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            {role !== 'Login' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Primary Role / Skill</label>
                  <select
                    value={primaryRole}
                    onChange={(e) => setPrimaryRole(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option>Video Editing (Premiere / DaVinci)</option>
                    <option>YouTube Thumbnail &amp; Graphic Design</option>
                    <option>Cameraman / Drone Operator</option>
                    <option>Scriptwriting &amp; Content Strategy</option>
                    <option>Web &amp; App Development</option>
                    <option>YouTube Creator / Brand</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Kathmandu, Pokhara, Chitwan"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Profile Photo (Optional)</label>
                  <div className="mt-1 flex items-center gap-3">
                    {avatarPreview && (
                      <img
                        src={avatarPreview}
                        alt="Avatar preview"
                        className="h-12 w-12 rounded-2xl border border-slate-200 object-cover"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-orange-50 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-orange-600 hover:file:bg-orange-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Portfolio Samples (Optional, multiple)</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePortfolioChange}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-orange-50 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-orange-600 hover:file:bg-orange-100"
                  />
                  {portfolioPreviews.length > 0 && (
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                      {portfolioPreviews.map((src, idx) => (
                        <img
                          key={`${src}-${idx}`}
                          src={src}
                          alt={`Portfolio preview ${idx + 1}`}
                          className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-orange-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 disabled:opacity-60"
            >
              {saving ? 'Uploading & Saving...' : role === 'Login' ? 'Continue to Creators Ghar' : 'Create Profile'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}