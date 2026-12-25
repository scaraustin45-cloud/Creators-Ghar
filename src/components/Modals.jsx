import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { uploadMedia } from '../lib/uploadMedia';
import { ensureProfile, ROLES, today } from '../lib/profile';

function formatDateLabel(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatAvailabilityRange(fromStr, toStr) {
  const fromLabel = formatDateLabel(fromStr);
  const toLabel = formatDateLabel(toStr);
  if (fromLabel && toLabel) return `${fromLabel} – ${toLabel}`;
  if (fromLabel) return `From ${fromLabel}`;
  if (toLabel) return `Until ${toLabel}`;
  return null;
}

export function CreatorModal({ creator, isMe, onClose, onHire }) {
  if (!creator) return null;

  const portfolio = Array.isArray(creator.portfolioUrls) ? creator.portfolioUrls : [];
  const availabilityText = formatAvailabilityRange(creator.availableFrom, creator.availableTo);

  return (
    <div className="cg-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="cg-spring-modal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-stone-200 bg-[#FAF8F4] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {creator.avatarUrl ? (
              <img
                src={creator.avatarUrl}
                alt={creator.name}
                className="h-14 w-14 rounded-2xl object-cover shadow-md"
              />
            ) : (
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br font-display text-lg font-bold text-[#050712] shadow-md ${creator.avatarColor}`}>
                {creator.name.split(' ').map((n) => n[0]).join('')}
              </div>
            )}
            <div>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                {creator.badge}
              </span>
              <h3 className="mt-1 text-xl font-bold text-[#0B0F19]">{creator.name}</h3>
              <p className="text-xs font-medium text-slate-500">{creator.location}{creator.location === 'Nepal' ? '' : ', Nepal'}{creator.responseTime ? ` • ${creator.responseTime}` : ''}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="cg-btn-fancy rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-stone-100 hover:text-[#0B0F19]"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-stone-200/80 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">Primary Role</p>
            {availabilityText && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Available: {availabilityText}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-base font-bold text-[#0B0F19]">{creator.role}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {creator.skills.map((skill) => (
              <span key={skill} className="rounded-lg border border-stone-200 bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-slate-700">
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
                  className="group overflow-hidden rounded-xl border border-stone-200 bg-white"
                >
                  <img
                    src={url}
                    alt={`${creator.name} work ${idx + 1}`}
                    className="h-24 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-stone-200/80 pt-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Starting Rate</p>
            <p className="font-display text-lg font-bold text-amber-700">{creator.rate}</p>
          </div>
          {!creator.userId || isMe ? (
            <p className="max-w-[210px] text-right text-xs text-slate-500">{isMe ? 'This is your profile.' : creator.isDbProfile ? 'Not linked to an account yet, so they can’t be booked.' : 'This is a sample profile, so it can’t be booked.'}</p>
          ) : <button
            onClick={() => onHire(creator)}
            className="cg-btn-fancy rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25"
          >
            Hire &amp; Negotiate
          </button>}
        </div>
      </div>
    </div>
  );
}

// Sends an offer to a freelancer, or an application when `freelancer.jobId` is set.
export function HireModal({ freelancer, user, onClose }) {
  const applying = Boolean(freelancer?.jobId);
  const availabilityText = freelancer
    ? formatAvailabilityRange(freelancer.availableFrom, freelancer.availableTo)
    : null;

  const [clientName, setClientName] = useState(user?.name || '');
  const [clientContact, setClientContact] = useState(user?.email || '');
  const [proposedDate, setProposedDate] = useState(freelancer?.availableFrom >= today() ? freelancer.availableFrom : '');
  const [offeredBudget, setOfferedBudget] = useState(freelancer?.rate || '');
  const [projectDetails, setProjectDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!freelancer) return null;

  const handleHireSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setErrorMsg('');

    const details = { p_name: clientName, p_contact: clientContact, p_date: proposedDate || null, p_budget: offeredBudget, p_details: projectDetails };
    const { error } = await (applying
      ? supabase.rpc('apply_to_job', { p_gig: freelancer.jobId, ...details })
      : supabase.rpc('send_offer', { p_profile: freelancer.profileId, ...details }));

    setSending(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      setSent(true);
    }
  };

  return (
    <div className="cg-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="cg-spring-modal w-full max-w-md rounded-3xl border border-stone-200 bg-[#FAF8F4] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider text-amber-700 uppercase">{applying ? 'Apply for this job' : 'Book & Negotiate'}</span>
            <h3 className="text-xl font-bold text-[#0B0F19]">{applying ? freelancer.title : `Message ${freelancer.name}`}</h3>
          </div>
          <button
            onClick={onClose}
            className="cg-btn-fancy rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-stone-100"
          >
            ✕
          </button>
        </div>

        {(availabilityText || freelancer.rate) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200/80 bg-white px-3.5 py-2.5 text-xs">
            <span className="font-bold text-emerald-700">
              {applying ? `Posted by ${freelancer.name}` : availabilityText ? `Available: ${availabilityText}` : 'Check schedule'}
            </span>
            <span className="font-extrabold text-slate-800">
              {applying ? 'Budget' : 'Rate'}: {freelancer.rate || 'Negotiable'}
            </span>
          </div>
        )}

        {sent ? (
          <div className="cg-card-enter mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="font-display text-base font-bold text-emerald-800">{applying ? 'Application sent!' : `Offer Sent to ${freelancer.name}!`}</p>
            <p className="mt-1 text-xs text-emerald-700">
              {proposedDate ? `Date: ${formatDateLabel(proposedDate)} • ` : ''}
              Offer: {offeredBudget}. {freelancer.name} has been notified. You’ll get a notification when they answer.
            </p>
            <button
              onClick={onClose}
              className="cg-btn-fancy mt-4 w-full rounded-xl bg-[#050712] py-2.5 font-display text-xs font-bold text-amber-300"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleHireSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700">Your Name / Channel Name</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. MrXetri Vlogs"
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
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
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">Shoot / Work Date</label>
                <input
                  type="date"
                  required={!applying}
                  min={today()}
                  value={proposedDate}
                  onChange={(e) => setProposedDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">{applying ? 'Your Rate (NPR)' : 'Your Offer (NPR)'}</label>
                <input
                  type="text"
                  required
                  value={offeredBudget}
                  onChange={(e) => setOfferedBudget(e.target.value)}
                  placeholder="e.g. NPR 4,000"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{applying ? 'Why are you a good fit?' : 'Job Details & Negotiation Notes'}</label>
              <textarea
                rows={3}
                required
                value={projectDetails}
                onChange={(e) => setProjectDetails(e.target.value)}
                maxLength={2000}
                placeholder={applying ? 'Share your experience, links to your work, and when you can start...' : 'Share shoot location, timing, and counter-offer or negotiation notes...'}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

            <button
              type="submit"
              disabled={sending}
              className="cg-btn-fancy w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25 disabled:opacity-60"
            >
              {sending ? 'Sending...' : applying ? 'Send application' : 'Send Date & Offer'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function PostJobModal({ isOpen, userId, defaultCreatorName = '', onClose, onJobPosted }) {
  const [title, setTitle] = useState('');
  const [creatorName, setCreatorName] = useState(defaultCreatorName);
  const [categoryTag, setCategoryTag] = useState('Video Editing');
  const [shootDate, setShootDate] = useState('');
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

  const handleJobSubmit = async (e) => {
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
          user_id: userId,
          title,
          creator_name: creatorName || defaultCreatorName || 'Creator',
          category_tag: categoryTag,
          shoot_date: shootDate || null,
          budget,
          cover_url: coverUrl,
        },
      ]);

      if (error) {
        setErrorMsg(error.message);
      } else {
        setTitle('');
        setShootDate('');
        setCoverFile(null);
        setCoverPreview('');
        onJobPosted();
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload cover photo');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="cg-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="cg-spring-modal max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-stone-200 bg-[#FAF8F4] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider text-amber-700 uppercase">Creator Job Board</span>
            <h3 className="text-xl font-bold text-[#0B0F19]">Post a New Job</h3>
          </div>
          <button
            onClick={onClose}
            className="cg-btn-fancy rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-stone-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleJobSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700">Job Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Need Cameraman for Lakeside Shoot"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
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
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Category</label>
              <select
                value={categoryTag}
                onChange={(e) => setCategoryTag(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              >
                <option>Video Editing</option>
                <option>Thumbnail Design</option>
                <option>Production &amp; Camera</option>
                <option>Scriptwriting</option>
                <option>Web &amp; App Dev</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Shoot / Needed Date</label>
              <input
                type="date"
                required
                value={shootDate}
                onChange={(e) => setShootDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Budget (NPR)</label>
            <input
              type="text"
              required
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g. NPR 12,000 / month"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Job Cover / Thumbnail Photo (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-amber-500/15 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-500/25"
            />
            {coverPreview && (
              <img
                src={coverPreview}
                alt="Job cover preview"
                className="cg-card-enter mt-2.5 h-32 w-full rounded-2xl border border-stone-200 object-cover"
              />
            )}
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={posting}
            className="cg-btn-fancy w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25 disabled:opacity-60"
          >
            {posting ? 'Uploading & Publishing...' : 'Publish Job'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function JoinModal({ role, submitted, notice, onSwitch, onClose, onSubmit }) {
  const [checkEmail, setCheckEmail] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [primaryRole, setPrimaryRole] = useState('Video Editing (Premiere / DaVinci)');
  const [city, setCity] = useState('Kathmandu');
  const [rate, setRate] = useState('NPR 3,500 / day');
  const [availableFrom, setAvailableFrom] = useState('');
  const [availableTo, setAvailableTo] = useState('');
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

    if (availableFrom && availableTo && availableTo < availableFrom) {
      setErrorMsg('Available To date cannot be earlier than Available From date.');
      return;
    }

    if (role !== 'Login') {
      setSaving(true);
      try {
        // The form travels with the account, so the profile survives the email confirmation step.
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim(), account_type: role, primary_role: primaryRole, city, rate, available_from: availableFrom, available_to: availableTo },
          },
        });
        if (error) throw error;
        // Supabase answers this way when the email is already registered.
        if (data.user && !data.session && data.user.identities?.length === 0) throw new Error('This email already has an account. Log in instead.');
        if (!data.session) {
          setCheckEmail(true);
          setSaving(false);
          return;
        }

        const { profile } = await ensureProfile(data.user);
        const photos = {};
        if (avatarFile) photos.avatar_url = await uploadMedia(avatarFile, 'avatars');
        if (portfolioFiles.length) {
          photos.portfolio_urls = [];
          for (const file of portfolioFiles) photos.portfolio_urls.push(await uploadMedia(file, 'portfolios'));
        }
        if (profile && Object.keys(photos).length) {
          const { error: photoError } = await supabase.from('profiles').update(photos).eq('id', profile.id);
          if (photoError) throw photoError;
        }
        setSaving(false);
        onSubmit();
      } catch (err) {
        setErrorMsg(err.message || 'Could not create your account');
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSaving(false);
    if (error) {
      const waiting = error.code === 'email_not_confirmed';
      setUnconfirmed(waiting);
      setErrorMsg(waiting ? 'Please open the link in your confirmation email first.' : error.message);
      return;
    }
    onSubmit();
  };

  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: window.location.origin } });
    setResent(error ? error.message : 'Sent. Check your spam folder too.');
  };

  return (
    <div className="cg-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="cg-spring-modal max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-stone-200 bg-[#FAF8F4] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-[#0B0F19]">
            {role === 'Login' ? 'Welcome Back' : `Join as ${role}`}
          </h3>
          <button
            onClick={onClose}
            className="cg-btn-fancy rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-stone-100"
          >
            ✕
          </button>
        </div>

        {notice && !submitted && !checkEmail && <p className="mt-4 text-sm text-slate-600">{notice}</p>}

        {checkEmail ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="text-base font-bold text-emerald-800">Check your email</p>
            <p className="mt-2 text-sm text-emerald-700">We sent a link to {email}. Open it to finish. Your profile is saved and goes live as soon as you confirm{avatarFile || portfolioFiles.length ? ', then you can add your photos' : ''}.</p>
            <button type="button" onClick={resend} className="mt-3 text-sm text-slate-700 underline">Send the email again</button>
            {resent && <p role="status" className="mt-2 text-xs text-slate-600">{resent}</p>}
          </div>
        ) : submitted ? (
          <div className="cg-card-enter mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="font-display text-base font-bold text-emerald-800">You’re In!</p>
            <p className="mt-1 text-xs text-emerald-700">Your profile is now live on Creators Ghar.</p>
            <button onClick={onClose} className="cg-btn-fancy mt-4 w-full rounded-xl bg-[#050712] py-2.5 font-display text-xs font-bold text-amber-300">
              Continue
            </button>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={role === 'Login' ? undefined : 8}
                autoComplete={role === 'Login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={role === 'Login' ? 'Your password' : 'At least 8 characters'}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            {role !== 'Login' && (
            <div>
              <label className="block text-xs font-bold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Austin Scar"
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>
            )}

            {role !== 'Login' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Primary Role / Skill</label>
                  <select
                    value={primaryRole}
                    onChange={(e) => setPrimaryRole(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                  >
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Kathmandu, Pokhara"
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Starting Rate (NPR)</label>
                    <input
                      type="text"
                      value={rate}
                      onChange={(e) => setRate(e.target.value)}
                      placeholder="e.g. NPR 3,500 / day"
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Available Dates (Optional Range)</label>
                  <div className="mt-1 grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="block text-[11px] text-slate-500">Available From</span>
                      <input
                        type="date"
                        value={availableFrom}
                        onChange={(e) => setAvailableFrom(e.target.value)}
                        className="mt-0.5 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs transition focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-500">Available To</span>
                      <input
                        type="date"
                        min={availableFrom || undefined}
                        value={availableTo}
                        onChange={(e) => setAvailableTo(e.target.value)}
                        className="mt-0.5 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs transition focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Profile Photo (Optional)</label>
                  <div className="mt-1 flex items-center gap-3">
                    {avatarPreview && (
                      <img
                        src={avatarPreview}
                        alt="Avatar preview"
                        className="h-12 w-12 rounded-2xl border border-stone-200 object-cover"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-amber-500/15 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-500/25"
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
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-amber-500/15 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-500/25"
                  />
                  {portfolioPreviews.length > 0 && (
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                      {portfolioPreviews.map((src, idx) => (
                        <img
                          key={`${src}-${idx}`}
                          src={src}
                          alt={`Portfolio preview ${idx + 1}`}
                          className="h-14 w-14 shrink-0 rounded-xl border border-stone-200 object-cover"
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
              className="cg-btn-fancy w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25 disabled:opacity-60"
            >
              {saving ? (role === 'Login' ? 'Logging in...' : 'Creating your profile...') : role === 'Login' ? 'Continue to Creators Ghar' : 'Create Profile'}
            </button>
            {unconfirmed && <button type="button" onClick={resend} className="text-sm text-slate-700 underline">Send the confirmation email again</button>}
            {resent && <p role="status" className="text-xs text-slate-600">{resent}</p>}
            <p className="text-center text-sm text-slate-600">
              {role === 'Login' ? <>New here? Join as a <button type="button" className="underline" onClick={() => onSwitch('Creator')}>creator</button> or <button type="button" className="underline" onClick={() => onSwitch('Freelancer')}>freelancer</button></> : <>Already have an account? <button type="button" className="underline" onClick={() => onSwitch('Login')}>Log in</button></>}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}