import { useState, useEffect } from 'react';
import { CREATORS, CATEGORIES, LIVE_GIGS } from './data/marketplaceData';
import { CreatorModal, HireModal, JoinModal, PostJobModal } from './components/Modals';
import { supabase } from './lib/supabaseClient';
import Home from './components/Home';
import './redesign.css';
const MRXETRI_YOUTUBE_URL = 'https://youtube.com/@mrxetri?si=1_Yd_ogn8ZucyUDY';

const FREELANCER_PHOTO_URL = '/freelancer.jpg';
const CREATOR_PHOTO_URL = '/creator.jpg';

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
  const [joinModalRole, setJoinModalRole] = useState(null);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [dbProfiles, setDbProfiles] = useState([]);
  const [dbJobs, setDbJobs] = useState([]);
  const [dbInquiries, setDbInquiries] = useState([]);

  const loadInquiries = async () => {
    const { data } = await supabase
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setDbInquiries(data);
  };

  useEffect(() => {
    loadInquiries();
  }, []);

  const updateBookingStatus = async (id, status, rating = null) => {
    const updates = { status };
    if (rating) updates.rating = rating;
    const { error } = await supabase.from('inquiries').update(updates).eq('id', id);
    if (!error) loadInquiries();
  };

  const [scrollProgress, setScrollProgress] = useState(0);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cg_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const fetchProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data
        .filter((row) => !/creator/i.test(row.account_type || ''))
        .map((row) => ({
          id: `db-${row.id}`,
          name: row.full_name,
          role: row.primary_role || '',
          category: categoryFromRole(row.primary_role),
          location: row.city || 'Nepal',
          rate: row.rate || 'Negotiable',
          badge: 'New member',
          skills: [],
          availableFrom: row.available_from || null,
          availableTo: row.available_to || null,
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
      .select('id, created_at, title, creator_name, category_tag, shoot_date, budget, cover_url')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data.map((row) => ({
        id: `job-${row.id}`,
        title: row.title,
        creator: row.creator_name,
        tag: row.category_tag,
        shootDate: row.shoot_date || null,
        budget: row.budget,
        coverUrl: row.cover_url || null,
        posted: 'Just now',
      }));
      setDbJobs(formatted);
    }
  };

  useEffect(() => {
    fetchProfiles();
    fetchJobs();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setScrollProgress(pct);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cg_current_user');
    setCurrentUser(null);
  };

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

  const openJoin = (role) => {
    setFormSubmitted(false);
    setJoinModalRole(role);
  };

  return (
    <div className="cg">
      <Home
        user={currentUser}
        onLogout={handleLogout}
        onJoin={openJoin}
        onPostJob={() => setPostJobOpen(true)}
        youtube={MRXETRI_YOUTUBE_URL}
        creators={allCreators}
        jobs={allJobs}
        deals={dbInquiries}
        tab={activeTab}
        setTab={setActiveTab}
        onStatus={updateBookingStatus}
        onView={setSelectedCreator}
        onApply={(job) => setHireTarget({ name: job.creator, availableFrom: job.shootDate || '', rate: job.budget || '' })}
      />

      <div className="cg-modals">
      {/* Modals */}
      {selectedCreator && (
        <CreatorModal
          creator={selectedCreator}
          onClose={() => setSelectedCreator(null)}
          onHire={(target) => {
            setSelectedCreator(null);
            setHireTarget(target);
          }}
        />
      )}

      {hireTarget && (
        <HireModal
          freelancer={hireTarget}
          onClose={() => {
            setHireTarget(null);
            loadInquiries();
          }}
        />
      )}

      {postJobOpen && (
        <PostJobModal
          isOpen
          defaultCreatorName={currentUser?.name || ''}
          onClose={() => setPostJobOpen(false)}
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
          onClose={() => setJoinModalRole(null)}
          onSubmit={(e, mediaData = {}) => {
            e.preventDefault();
            const name = e.target.querySelector('input[type="text"]')?.value || 'Member';
            const user = {
              name,
              role: joinModalRole === 'Login' ? 'Verified Member' : joinModalRole,
              avatarUrl: mediaData.avatarUrl || null,
            };
            localStorage.setItem('cg_current_user', JSON.stringify(user));
            setCurrentUser(user);
            setFormSubmitted(true);
            fetchProfiles();
          }}
        />
      )}
      </div>
    </div>
  );
}
