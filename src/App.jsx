import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { CREATORS, LIVE_GIGS } from './data/marketplaceData';
import { HireModal, PostJobModal } from './components/Modals';
import JoinModal from './components/JoinModal';
import { emailLink, supabase } from './lib/supabaseClient';
import { useLang } from './lib/lang';
import { LanguagePopup } from './components/Language';
import { useEmails } from './lib/emails';
import { infoInAddress, usePlace } from './lib/place';
import { cleanName, ensureProfile, PROFILE_COLUMNS } from './lib/profile';
import ProfileModal from './components/ProfileModal';
import ProfilePage from './components/ProfilePage';
import JobPage from './components/JobPage';
import InfoPage from './components/InfoPage';
import Home from './components/Home';
import Chat from './components/Chat';
import './redesign.css';
import './phone.css';
import './light.css';
import './language.css';
const MRXETRI_YOUTUBE_URL = 'https://youtube.com/@mrxetri?si=1_Yd_ogn8ZucyUDY';

// The profiles table has no category column, so derive it from the chosen role.
const categoryFromRole = (role = '') => {
  if (/video edit/i.test(role)) return 'Video Editing';
  if (/motion/i.test(role)) return 'Motion Graphics';
  if (/thumbnail|graphic|design/i.test(role)) return 'Design';
  if (/script|writ/i.test(role)) return 'Writing';
  if (/web|app|develop/i.test(role)) return 'Development';
  return 'Other';
};

// Every profile page has its own address, so it can be shared and the back button closes it.
const personInAddress = () => /^#profile-([\w-]+)$/.exec(window.location.hash)?.[1] || null;
const jobInAddress = () => /^#job\/([\w-]+)$/.exec(window.location.hash)?.[1] || null;
const SAMPLES = CREATORS.map((c) => ({ ...c, key: `sample-${c.id}` }));

export default function App() {
  useLang(); // draws everything again when the language changes
  const place = usePlace();
  const [personKey, setPersonKey] = useState(personInAddress);
  const [jobKey, setJobKey] = useState(jobInAddress);
  const [info, setInfo] = useState(infoInAddress); // privacy, terms or contact
  const [stars, setStars] = useState({}); // account id: { stars, jobs }
  const [freshJob, setFreshJob] = useState(null);
  const [hireTarget, setHireTarget] = useState(null);
  const [postJobOpen, setPostJobOpen] = useState(false);
  const [editJob, setEditJob] = useState(null);
  const [joinModalRole, setJoinModalRole] = useState(null);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [everyone, setEveryone] = useState([]);
  const [dbJobs, setDbJobs] = useState([]);
  const [loaded, setLoaded] = useState(false); // people and jobs have been asked for once
  const [dbInquiries, setDbInquiries] = useState([]);
  const [unseen, setUnseen] = useState([]);
  const [chatId, setChatId] = useState(null);

  const [profile, setProfile] = useState(null);
  const [profileModal, setProfileModal] = useState(null);
  const [joinNotice, setJoinNotice] = useState('');
  const afterLogin = useRef(null);
  const openedLink = useRef(false);

  // The database only returns bookings the logged-in person is part of.
  const loadInquiries = useCallback(async () => {
    const [{ data }, { data: waiting }] = await Promise.all([
      supabase.from('inquiries').select('*').order('created_at', { ascending: false }),
      supabase.from('messages').select('booking_id, sender_id').is('read_at', null).order('created_at', { ascending: false }).limit(500),
    ]);
    setDbInquiries(data || []);
    setUnseen(waiting || []);
  }, []);

  const fetchStars = useCallback(async () => {
    const { data } = await supabase.rpc('profile_stars');
    if (data) setStars(Object.fromEntries(data.map((r) => [r.user_id, { stars: Number(r.stars), jobs: r.jobs }])));
  }, []);

  const updateBookingStatus = async (id, status, rating = null) => {
    const { error } = await supabase.rpc('set_booking_status', { p_booking: id, p_status: status, p_rating: rating });
    loadInquiries();
    if (status === 'completed') fetchStars();
    return error?.message;
  };

  const [currentUser, setCurrentUser] = useState(null);

  // Supabase remembers the login and tells us whenever it changes.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const account = session?.user;
      setCurrentUser(
        account
          ? { id: account.id, email: account.email, name: account.user_metadata?.full_name || account.email, accountType: account.user_metadata?.account_type || 'Freelancer', account }
          : null,
      );
      if (openedLink.current || !emailLink.kind || (emailLink.kind === 'reset' && !account)) return;
      openedLink.current = true;
      if (emailLink.kind === 'reset') setJoinModalRole('Reset');
      else if (!account) {
        window.history.replaceState(null, '', window.location.pathname);
        setJoinNotice('That email link has expired or was already used. Log in, or ask for a new one.');
        setJoinModalRole('Login');
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const fetchProfiles = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data
        .map((row) => ({
          id: `db-${row.id}`,
          key: String(row.id),
          isCreator: /creator/i.test(row.account_type || ''),
          profileId: row.id,
          userId: row.user_id,
          name: cleanName(row.full_name), // some people typed their email as their name
          role: row.primary_role || '',
          category: categoryFromRole(row.primary_role),
          location: row.city || 'Nepal',
          rate: row.rate || 'Negotiable',
          badge: 'New member',
          skills: row.skills || [],
          bio: row.about || '',
          avatarColor: 'from-amber-500 to-orange-600',
          avatarUrl: row.avatar_url || null,
          portfolioUrls: Array.isArray(row.portfolio_urls) ? row.portfolio_urls : [],
          isDbProfile: true,
        }));
      setEveryone(formatted);
    } else if (error) {
      console.error('Could not load profiles:', error.message);
    }
  }, []);

  const fetchJobs = async () => {
    const { data, error } = await supabase
      .from('gigs')
      .select('id, created_at, user_id, title, creator_name, category_tag, shoot_date, budget, cover_url, description, example_urls')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data.map((row) => ({
        id: `job-${row.id}`,
        jobId: row.id,
        userId: row.user_id,
        title: row.title,
        creator: row.creator_name,
        tag: row.category_tag,
        shootDate: row.shoot_date || null,
        budget: row.budget,
        coverUrl: row.cover_url || null,
        description: row.description || '',
        examples: (row.example_urls || []).filter((link) => /^https?:\/\//.test(link)),
        createdAt: row.created_at,
      }));
      setDbJobs(formatted);
    }
  };

  useEffect(() => {
    const first = setTimeout(() => { Promise.allSettled([fetchProfiles(), fetchJobs()]).then(() => setLoaded(true)); fetchStars(); });
    return () => clearTimeout(first);
  }, [fetchProfiles, fetchStars]);

  const look = useCallback(() => { setPersonKey(personInAddress()); setInfo(infoInAddress()); setJobKey(jobInAddress()); }, []);
  useEffect(() => {
    window.addEventListener('popstate', look); window.addEventListener('hashchange', look);
    return () => { window.removeEventListener('popstate', look); window.removeEventListener('hashchange', look); };
  }, [look]);
  // `onTop` marks pages opened from inside the site. Someone who came by a shared link has nothing here to go back to.
  const openOnTop = (address) => { window.history.pushState({ onTop: true }, '', `#${address}`); look(); };
  const openPerson = (person) => openOnTop(`profile-${person.key}`);
  const openJob = (job) => openOnTop(`job/${job.jobId || job.id}`);
  const openInfo = (page) => openOnTop(page);
  const closePerson = () => { // closes a job or an info page too
    if (window.history.state?.onTop) { window.history.back(); return; }
    window.history.replaceState(null, '', window.location.pathname);
    look();
  };
  const openTab = (tab) => { setFreshJob(null); place.open(tab); };

  const emails = useEmails(currentUser?.id);

  // On login: fetch bookings, and find or create this person's profile.
  const account = currentUser?.account;
  const userId = currentUser?.id;
  const accountRef = useRef(null);
  useEffect(() => { accountRef.current = account; }, [account]);
  const refreshProfile = useCallback(async () => {
    const mine = accountRef.current;
    if (!mine) return;
    try {
      const { profile: found, created } = await ensureProfile(mine);
      if (accountRef.current?.id !== mine.id) return;
      setProfile(found);
      if (created) setProfileModal({ intro: 'Your profile is live. Add a photo and some work samples so creators notice you.' });
      else if (!found) setProfileModal({ intro: 'One last step: finish your profile so people can find you.' });
      fetchProfiles();
    } catch (err) {
      console.error('Could not load your profile:', err.message);
    }
  }, [fetchProfiles]);
  useEffect(() => {
    if (!userId) return undefined;
    const start = setTimeout(() => { loadInquiries(); refreshProfile(); });
    return () => { clearTimeout(start); setProfile(null); setDbInquiries([]); setUnseen([]); setChatId(null); setProfileModal(null); };
  }, [userId, loadInquiries, refreshProfile]);

  const people = useMemo(() => Object.fromEntries(everyone.filter((p) => p.userId).map((p) => [p.userId, p])), [everyone]);

  // Someone new may have joined since the page opened: load their name and photo once.
  const lookedFor = useRef(new Set());
  useEffect(() => {
    const missing = dbInquiries.flatMap((b) => [b.client_id, b.freelancer_id]).filter((id) => id && !people[id] && !lookedFor.current.has(id));
    if (!everyone.length || !missing.length) return undefined;
    missing.forEach((id) => lookedFor.current.add(id));
    const soon = setTimeout(fetchProfiles);
    return () => clearTimeout(soon);
  }, [dbInquiries, everyone, people, fetchProfiles]);

  const deleteJob = async (job) => {
    const { error } = await supabase.rpc('delete_job', { p_gig: job.jobId });
    if (!error) { fetchJobs(); loadInquiries(); }
    return error?.message;
  };

  const handleLogout = () => {
    supabase.auth.signOut();
  };

  const chat = currentUser && dbInquiries.find((b) => b.id === chatId);
  const allCreators = [...everyone.filter((p) => !p.isCreator), ...SAMPLES];
  const person = personKey && [...everyone, ...SAMPLES].find((p) => p.key === personKey);
  const allJobs = [...dbJobs, ...LIVE_GIGS];
  const job = jobKey && allJobs.find((j) => String(j.jobId || j.id) === jobKey);

  const openJoin = (role, notice = '') => {
    if (currentUser && role !== 'Login') { setProfileModal({}); return; } // already a member: open their profile
    afterLogin.current = null;
    setJoinNotice(notice);
    setFormSubmitted(false);
    setJoinModalRole(role);
  };
  // Runs `action` now, or straight after logging in.
  const members = (notice, action) => {
    if (currentUser) { action(); return; }
    openJoin('Login', notice);
    afterLogin.current = action;
  };

  const applyFor = (job) => members('Log in to apply, so the creator can answer you.', () => setHireTarget({ jobId: job.jobId, title: job.title, name: cleanName(job.creator), jobDate: job.shootDate || '', rate: job.budget || '' }));

  return (
    <div className="cg">
      <Home
        user={currentUser}
        people={people}
        freshJob={freshJob}
        onPerson={openPerson}
        onLogout={handleLogout}
        onJoin={openJoin}
        onPostJob={() => members('Log in to post a job, so freelancers can reach you.', () => setPostJobOpen(true))}
        youtube={MRXETRI_YOUTUBE_URL}
        creators={allCreators}
        stars={stars}
        onInfo={openInfo}
        jobs={allJobs}
        bookings={currentUser ? dbInquiries : []}
        profile={profile}
        onEditProfile={() => setProfileModal({})}
        onJob={openJob}
        onEditJob={setEditJob}
        onDeleteJob={deleteJob}
        onNews={loadInquiries}
        emails={emails}
        unseen={unseen}
        onChat={setChatId}
        place={place}
        covered={Boolean(person || job || info || (!loaded && (personKey || jobKey)))}
        onOpen={openTab}
        onStatus={updateBookingStatus}
        onApply={applyFor}
      />

      <div className="cg-modals">
      {chat && (
        <Chat
          key={chat.id}
          booking={chat}
          me={currentUser.id}
          people={people}
          onStatus={updateBookingStatus}
          onPerson={openPerson}
          onRead={() => { loadInquiries(); window.dispatchEvent(new Event('cg:messages-read')); }}
          onClose={() => setChatId(null)}
        />
      )}

      {/* Modals */}
      {person && (
        <ProfilePage
          key={person.key}
          person={person}
          rated={stars[person.userId]}
          isMe={Boolean(currentUser) && person.userId === currentUser.id}
          jobs={dbJobs}
          chatWith={currentUser && person.userId && dbInquiries.find((b) => b.status !== 'rejected' && [b.client_id, b.freelancer_id].includes(person.userId) && person.userId !== currentUser.id)?.id}
          onClose={closePerson}
          onHire={(target) => members(`Log in to book ${target.name}, so they can answer you.`, () => setHireTarget(target))}
          onMessage={(id) => { closePerson(); setChatId(id); }}
          onEdit={() => setProfileModal({})}
          onApply={applyFor}
          onJob={openJob}
          onSaved={(saved) => { setProfile(saved); fetchProfiles(); }}
        />
      )}

      {job && (
        <JobPage
          key={`job-${jobKey}`}
          job={job}
          person={people[job.userId]}
          isMine={Boolean(currentUser) && job.userId === currentUser.id}
          answers={dbInquiries.filter((b) => job.jobId && b.gig_id === job.jobId).length}
          onClose={closePerson}
          onPerson={openPerson}
          onApply={applyFor}
          onEdit={setEditJob}
          onAnswers={() => { openTab('bookings'); look(); }}
        />
      )}

      {hireTarget && currentUser && (
        <HireModal
          user={{ ...currentUser, name: profile?.full_name || currentUser.name }}
          freelancer={hireTarget}
          onClose={() => {
            setHireTarget(null);
            loadInquiries();
          }}
        />
      )}

      {(postJobOpen || editJob) && currentUser && (
        <PostJobModal
          key={`edit-${editJob?.jobId || 'new'}`}
          job={editJob}
          userId={currentUser.id}
          isOpen
          defaultCreatorName={profile?.full_name || currentUser.name}
          onClose={() => { setPostJobOpen(false); setEditJob(null); }}
          onJobPosted={async (id) => {
            await fetchJobs();
            if (jobInAddress()) return; // edited from the job's own page: stay there
            place.open('jobs');
            setFreshJob({ id, edited: Boolean(editJob), at: Date.now() });
          }}
        />
      )}

      {info && <InfoPage key={info} name={info} user={currentUser && { name: profile?.full_name || currentUser.name, email: currentUser.email }} onClose={closePerson} />}

      <LanguagePopup />

      {joinModalRole && (
        <JoinModal
          role={joinModalRole}
          submitted={formSubmitted}
          notice={joinNotice}
          onInfo={openInfo}
          onSwitch={(role) => setJoinModalRole(role)}
          onClose={() => setJoinModalRole(null)}
          onSubmit={() => {
            if (joinModalRole === 'Login' || joinModalRole === 'Reset') {
              setJoinModalRole(null);
              afterLogin.current?.();
              afterLogin.current = null;
              return;
            }
            setFormSubmitted(true);
            setProfileModal(null);
            refreshProfile();
          }}
        />
      )}

      {profileModal && currentUser && !joinModalRole && (
        <ProfileModal
          key={profile?.id || 'new'}
          user={currentUser}
          profile={profile}
          intro={profileModal.intro}
          onClose={() => setProfileModal(null)}
          onSaved={(saved) => {
            setProfile(saved);
            setProfileModal(null);
            fetchProfiles();
          }}
        />
      )}
      </div>
    </div>
  );
}
