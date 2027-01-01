import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { uploadMedia } from '../lib/uploadMedia';
import { showDate, t } from '../lib/lang';
import { money, today } from '../lib/profile';
import { MAX_LINKS, webLink } from '../lib/links';
import { useScreen } from '../lib/screen';

function formatDateLabel(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return showDate(parsed);
}

// Sends an offer to a freelancer, or an application when `freelancer.jobId` is set.
export function HireModal({ freelancer, user, onClose }) {
  const applying = Boolean(freelancer?.jobId);
  const [clientName, setClientName] = useState(user?.name?.includes('@') ? '' : user?.name || '');
  const [clientContact, setClientContact] = useState(user?.email || '');
  const [proposedDate, setProposedDate] = useState(freelancer?.jobDate >= today() ? freelancer.jobDate : '');
  const [offeredBudget, setOfferedBudget] = useState(freelancer?.rate || '');
  const [projectDetails, setProjectDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useScreen(null);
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
            <span className="text-[11px] font-extrabold tracking-wider text-amber-700 uppercase">{applying ? t('Apply for this job') : t('Book & Negotiate')}</span>
            <h3 className="text-xl font-bold text-[#0B0F19]">{applying ? freelancer.title : t('Message {name}', { name: freelancer.name })}</h3>
          </div>
          <button
            onClick={onClose}
            className="cg-btn-fancy rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-stone-100"
          >
            ✕
          </button>
        </div>

        {(applying || freelancer.rate) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200/80 bg-white px-3.5 py-2.5 text-xs">
            <span className="font-bold text-emerald-700">
              {applying ? t('Posted by {name}', { name: freelancer.name }) : t(freelancer.role)}
            </span>
            <span className="font-extrabold text-slate-800">
              {applying ? t('Budget') : t('Rate')}: {money(freelancer.rate) || t('Negotiable')}
            </span>
          </div>
        )}

        {sent ? (
          <div className="cg-card-enter mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <p className="font-display text-base font-bold text-emerald-800">{applying ? t('Application sent!') : t('Offer Sent to {name}!', { name: freelancer.name })}</p>
            <p className="mt-1 text-xs text-emerald-700">
              {proposedDate && t('Date: {date}. ', { date: formatDateLabel(proposedDate) })}
              {t('Offer: {price}. {name} has been notified. You’ll get a notification when they answer.', { price: money(offeredBudget), name: freelancer.name })}
            </p>
            <button
              onClick={onClose}
              className="cg-btn-fancy mt-4 w-full rounded-xl bg-[#050712] py-2.5 font-display text-xs font-bold text-amber-300"
            >
              {t('Done')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleHireSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700">{t('Your Name / Channel Name')}</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder={t('e.g. MrXetri Vlogs')}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{t('WhatsApp Number or Email')}</label>
              <input
                type="text"
                required
                value={clientContact}
                onChange={(e) => setClientContact(e.target.value)}
                placeholder={t('e.g. 98XXXXXXXX or you@gmail.com')}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">{applying ? t('Date You Can Work') : t('Shoot / Work Date')}</label>
                <input
                  type="date"
                  required
                  min={today()}
                  value={proposedDate}
                  onChange={(e) => setProposedDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">{applying ? t('Your Rate (NPR)') : t('Your Offer (NPR)')}</label>
                <input
                  type="text"
                  required
                  value={offeredBudget}
                  onChange={(e) => setOfferedBudget(e.target.value)}
                  placeholder={t('e.g. NPR 4,000')}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{applying ? t('Why are you a good fit?') : t('Job Details & Negotiation Notes')}</label>
              <textarea
                rows={3}
                required
                value={projectDetails}
                onChange={(e) => setProjectDetails(e.target.value)}
                maxLength={2000}
                placeholder={applying ? t('Share your experience, links to your work, and when you can start...') : t('Share shoot location, timing, and counter-offer or negotiation notes...')}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-xs font-semibold text-red-600">{t(errorMsg)}</p>}

            <button
              type="submit"
              disabled={sending}
              className="cg-btn-fancy w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25 disabled:opacity-60"
            >
              {sending ? t('Sending...') : applying ? t('Send application') : t('Send Date & Offer')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const TAGS = ['Video Editing', 'Thumbnail Design', 'Graphic Design', 'Motion Graphics', 'Production & Camera', 'Scriptwriting', 'Social Media Management', 'Web & App Dev'];

// Posts a new job, or edits an existing one when `job` is given.
export function PostJobModal({ isOpen, job, userId, defaultCreatorName = '', onClose, onJobPosted }) {
  const [title, setTitle] = useState(job?.title || '');
  const [creatorName, setCreatorName] = useState(job?.creator || (defaultCreatorName?.includes('@') ? '' : defaultCreatorName));
  const [categoryTag, setCategoryTag] = useState(job?.tag || 'Video Editing');
  const [shootDate, setShootDate] = useState(job?.shootDate || '');
  const [budget, setBudget] = useState(job?.budget || 'NPR 5,000');
  const [description, setDescription] = useState(job?.description || '');
  const [links, setLinks] = useState(job?.examples?.length ? job.examples : ['']);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(job?.coverUrl || '');
  const [posting, setPosting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useScreen(null);
  if (!isOpen) return null;

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0] || null;
    setCoverFile(file);
    setCoverPreview(file ? URL.createObjectURL(file) : '');
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    const typed = links.filter((l) => l.trim()), examples = typed.map(webLink);
    if (examples.includes(null)) { setErrorMsg('One of the example links does not look right. Copy it again from the browser.'); return; }
    setPosting(true);
    setErrorMsg('');

    try {
      let coverUrl = job && coverPreview ? job.coverUrl : null;
      if (coverFile) {
        coverUrl = await uploadMedia(coverFile, 'gigs');
      }

      const details = {
          title,
          creator_name: creatorName || defaultCreatorName || 'Creator',
          category_tag: categoryTag,
          shoot_date: shootDate || null,
          budget,
          cover_url: coverUrl,
          description: description.trim(),
          example_urls: [...new Set(examples)],
      };
      const { data, error } = await (job
        ? supabase.from('gigs').update(details).eq('id', job.jobId).select('id')
        : supabase.from('gigs').insert([{ user_id: userId, ...details }]).select('id'));

      if (error || !data.length) {
        setErrorMsg(error?.message || 'Your changes were not saved. Log in again and retry.');
      } else {
        setTitle('');
        setShootDate('');
        setCoverFile(null);
        setCoverPreview('');
        await onJobPosted(data[0].id);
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
            <span className="text-[11px] font-extrabold tracking-wider text-amber-700 uppercase">{t('Creator Job Board')}</span>
            <h3 className="text-xl font-bold text-[#0B0F19]">{job ? t('Edit your job') : t('Post a New Job')}</h3>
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
            <label className="block text-xs font-bold text-slate-700">{t('Job Title')}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('e.g. Need Cameraman for Lakeside Shoot')}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="job-text" className="block text-xs font-bold text-slate-700">{t('What do you need?')}</label>
            <textarea
              id="job-text"
              required
              minLength={20}
              maxLength={3000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('What is it about? How long or how many? What will you give them, and how should it feel?')}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="job-link-0" className="block text-xs font-bold text-slate-700">{t('Links to examples you like (optional)')}</label>
            {links.map((link, i) => (
              <input
                key={i}
                id={`job-link-${i}`}
                type="text"
                inputMode="url"
                autoCapitalize="none"
                value={link}
                onChange={(e) => setLinks(links.map((l, n) => (n === i ? e.target.value : l)))}
                placeholder="https://youtu.be/..."
                aria-label={t('Example link {n}', { n: i + 1 })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              />
            ))}
            {links.length < MAX_LINKS && links.at(-1).trim() && <button type="button" onClick={() => setLinks([...links, ''])} className="mt-2 text-sm text-slate-700 underline">{t('Add another link')}</button>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">{t('Creator / Channel Name')}</label>
            <input
              type="text"
              required
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              placeholder={t('e.g. MrXetri Vlogs')}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">{t('Category')}</label>
              <select
                value={categoryTag}
                onChange={(e) => setCategoryTag(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
              >
                {[...new Set([...TAGS, categoryTag])].map((tag) => <option key={tag} value={tag}>{t(tag)}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{t('Shoot / Needed Date')}</label>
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
            <label className="block text-xs font-bold text-slate-700">{t('Budget (NPR)')}</label>
            <input
              type="text"
              required
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder={t('e.g. NPR 12,000 / month')}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">{t('Job Cover / Thumbnail Photo (Optional)')}</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-amber-500/15 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-500/25"
            />
            {coverPreview && (
              <img
                src={coverPreview}
                alt={t('Job cover preview')}
                className="cg-card-enter mt-2.5 h-32 w-full rounded-2xl border border-stone-200 object-cover"
              />
            )}
            {coverPreview && <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(''); }} className="mt-2 text-sm text-slate-700 underline">{t('Remove this photo')}</button>}
            {!coverPreview && <p className="mt-2 text-xs text-slate-500">{t('Without a photo, your job shows a picture from the 3D house.')}</p>}
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{t(errorMsg)}</p>}

          <button
            type="submit"
            disabled={posting}
            className="cg-btn-fancy w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25 disabled:opacity-60"
          >
            {posting ? t('Saving...') : job ? t('Save changes') : t('Publish Job')}
          </button>
        </form>
      </div>
    </div>
  );
}
