import { useState, useEffect, useRef, useCallback } from 'react';
import { CREATORS, CATEGORIES, LIVE_GIGS } from './data/marketplaceData';
import { CreatorModal, HireModal, PostJobModal } from './components/Modals';
import JoinModal from './components/JoinModal';
import { emailLink, supabase } from './lib/supabaseClient';
import { ensureProfile, PROFILE_COLUMNS } from './lib/profile';
import ProfileModal from './components/ProfileModal';
import Home from './components/Home';
import Chat from './components/Chat';
import './redesign.css';
const MRXETRI_YOUTUBE_URL = 'https://youtube.com/@mrxetri?si=1_Yd_ogn8ZucyUDY';

const FREELANCER_PHOTO_URL = '/freelancer.jpg';
const CREATOR_PHOTO_URL = '/creator.jpg';

// The profiles table has no category column, so derive it from the chosen role.
const categoryFromRole = (role = '') => {
  if (/video edit/i.test(role)) return 'Video Editing';
  if (/thumbnail|graphic|design/i.test(role)) return 'Design';
  if (/script|writ/i.test(role)) return 'Writing';
  if (/web|app|develop/i.test(role)) return 'Development';
  return 'Other';
};

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('freelancers');
  const [heroMode, setHeroMode] = useState('freelancer');
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [hireTarget, setHireTarget] = useState(null);
  const [postJobOpen, setPostJobOpen] = useState(false);
  const [editJob, setEditJob] = useState(null);
  const [joinModalRole, setJoinModalRole] = useState(null);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [dbProfiles, setDbProfiles] = useState([]);
  const [dbJobs, setDbJobs] = useState([]);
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

  const updateBookingStatus = async (id, status, rating = null) => {
    const { error } = await supabase.rpc('set_booking_status', { p_booking: id, p_status: status, p_rating: rating });
    loadInquiries();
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

  const fetchProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data
        .filter((row) => !/creator/i.test(row.account_type || ''))
        .map((row) => ({
          id: `db-${row.id}`,
          profileId: row.id,
          userId: row.user_id,
          name: row.full_name,
          role: row.primary_role || '',
          category: categoryFromRole(row.primary_role),
          location: row.city || 'Nepal',
          rate: row.rate || 'Negotiable',
          badge: 'New member',
          skills: [],
          avatarColor: 'from-amber-500 to-orange-600',
          avatarUrl: row.avatar_url || null,
          portfolioUrls: Array.isArray(row.portfolio_urls) ? row.portfolio_urls : [],
          isDbProfile: true,
        }));
      setDbProfiles(formatted);
    } else if (error) {
      console.error('Could not load profiles:', error.message);
    }
  };

  const fetchJobs = async () => {
    const { data, error } = await supabase
      .from('gigs')
      .select('id, created_at, user_id, title, creator_name, category_tag, shoot_date, budget, cover_url')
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
        createdAt: row.created_at,
      }));
      setDbJobs(formatted);
    }
  };

  useEffect(() => {
    fetchProfiles();
    fetchJobs();
  }, []);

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
  }, []);
  useEffect(() => {
    if (!userId) return undefined;
    const start = setTimeout(() => { loadInquiries(); refreshProfile(); });
    return () => { clearTimeout(start); setProfile(null); setDbInquiries([]); setUnseen([]); setChatId(null); setProfileModal(null); };
  }, [userId, loadInquiries, refreshProfile]);

  const deleteJob = async (job) => {
    const { error } = await supabase.rpc('delete_job', { p_gig: job.jobId });
    if (!error) { fetchJobs(); loadInquiries(); }
    return error?.message;
  };

  const handleLogout = () => {
    supabase.auth.signOut();
  };

  const chat = currentUser && dbInquiries.find((b) => b.id === chatId);
  const allCreators = [...dbProfiles, ...CREATORS];
  const allJobs = [...dbJobs, ...LIVE_GIGS];

  const filteredCreators = allCreators.filter((creator) => {
    const matchesCategory = selectedCategory === 'All' || creator.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      creator.name.toLowerCase().includes(q) ||
      creator.role.toLowerCase().includes(q) ||
      creator.location.toLowerCase().includes(q) ||
      creator.skills.some((s) => s.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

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

  return (
    <div className="cg">
      <Home
        user={currentUser}
        onLogout={handleLogout}
        onJoin={openJoin}
        onPostJob={() => members('Log in to post a job, so freelancers can reach you.', () => setPostJobOpen(true))}
        youtube={MRXETRI_YOUTUBE_URL}
        creators={allCreators}
        jobs={allJobs}
        bookings={currentUser ? dbInquiries : []}
        profile={profile}
        onEditProfile={() => setProfileModal({})}
        onEditJob={setEditJob}
        onDeleteJob={deleteJob}
        onNews={loadInquiries}
        unseen={unseen}
        onChat={setChatId}
        tab={activeTab}
        setTab={setActiveTab}
        onStatus={updateBookingStatus}
        onView={setSelectedCreator}
        onApply={(job) => members('Log in to apply, so the creator can answer you.', () => setHireTarget({ jobId: job.jobId, title: job.title, name: job.creator, jobDate: job.shootDate || '', rate: job.budget || '' }))}
      />

      <div className="cg-modals">
      {chat && (
        <Chat
          key={chat.id}
          booking={chat}
          me={currentUser.id}
          onRead={() => { loadInquiries(); window.dispatchEvent(new Event('cg:messages-read')); }}
          onClose={() => setChatId(null)}
        />
      )}

      {/* Modals */}
      {selectedCreator && (
        <CreatorModal
          creator={selectedCreator}
          isMe={Boolean(currentUser) && selectedCreator.userId === currentUser.id}
          onClose={() => setSelectedCreator(null)}
          onHire={(target) => {
            setSelectedCreator(null);
            members(`Log in to book ${target.name}, so they can answer you.`, () => setHireTarget(target));
          }}
        />
      )}

      {hireTarget && currentUser && (
        <HireModal
          user={currentUser}
          freelancer={hireTarget}
          onClose={() => {
            setHireTarget(null);
            loadInquiries();
          }}
        />
      )}

      {(postJobOpen || editJob) && currentUser && (
        <PostJobModal
          key={editJob?.jobId || 'new'}
          job={editJob}
          userId={currentUser.id}
          isOpen
          defaultCreatorName={profile?.full_name || currentUser.name}
          onClose={() => { setPostJobOpen(false); setEditJob(null); }}
          onJobPosted={() => {
            fetchJobs();
            setActiveTab('jobs');
          }}
        />
      )}

      {joinModalRole && (
        <JoinModal
          role={joinModalRole}
          submitted={formSubmitted}
          notice={joinNotice}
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
