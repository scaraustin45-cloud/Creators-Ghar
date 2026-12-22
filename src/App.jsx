import { useState, useEffect } from 'react';
import { CREATORS, CATEGORIES, LIVE_GIGS } from './data/marketplaceData';
import { CreatorModal, HireModal, JoinModal, PostJobModal } from './components/Modals';
import { supabase } from './lib/supabaseClient';
import RealisticSaturn from './components/RealisticSaturn';
import { motion, MotionConfig } from 'framer-motion';
import {
  HeroEntrance,
  HeroItem,
  ScrollReveal,
  RoleChoiceCard,
} from './components/MotionPrimitives';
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
      .select('id, created_at, full_name, role_title, category, location, rate_npr, rating, completed_gigs, bio, skills, available_from, available_to, avatar_url, portfolio_urls')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data.map((row) => ({
        id: `db-${row.id}`,
        name: row.full_name,
        role: row.role_title,
        category: row.category,
        location: row.location,
        rate: row.rate_npr,
        rating: Number(row.rating) || 5.0,
        completedGigs: row.completed_gigs || 1,
        bio: row.bio,
        skills: Array.isArray(row.skills) ? row.skills : [],
        availableFrom: row.available_from || null,
        availableTo: row.available_to || null,
        avatarColor: 'from-amber-500 to-orange-600',
        avatarUrl: row.avatar_url || null,
        portfolioUrls: Array.isArray(row.portfolio_urls) ? row.portfolio_urls : [],
        isDbProfile: true,
      }));
      setDbProfiles(formatted);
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
    <div className="min-h-screen bg-[#F6F4EF] text-[#0B0F19] antialiased selection:bg-amber-500 selection:text-[#050712]">
      {/* Top Scroll Progress Line */}
      <div
        className="fixed top-0 left-0 z-40 h-[3px] bg-gradient-to-r from-amber-400 via-orange-500 to-amber-300 transition-[width] duration-150"
        style={{ width: `${scrollProgress}%` }}
      />

      {/* Full-Edge Space & Galaxy Header */}
      <header className="cg-space-canvas sticky top-0 z-30 w-full overflow-hidden border-b border-amber-300/20 text-white shadow-xl shadow-black/35">
        <div className="cg-galaxy-band" />
        <div className="cg-pov-warp-layer" />

        <div className="relative flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          {/* Far Left Corner: Creators Ghar */}
          <a href="#" className="group flex shrink-0 items-center gap-3">
            <span className="cg-btn-fancy flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 font-display text-base font-bold text-[#050712] shadow-lg shadow-amber-500/30">
              CG
            </span>
            <div className="leading-none">
              <span className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                Creators <span className="text-amber-400">Ghar</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-bold tracking-widest text-amber-200/80 uppercase">
                Nepal Creator Studio
              </span>
            </div>
          </a>

          {/* Center Nav */}
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-200 lg:flex">
            <a href="#marketplace" className="transition hover:text-amber-300">Browse Talent</a>
            <a
              href="#marketplace"
              onClick={() => setActiveTab('jobs')}
              className="transition hover:text-amber-300"
            >
              Creator Jobs
            </a>
            <a href="#how-it-works" className="transition hover:text-amber-300">How It Works</a>
          </nav>

          {/* Far Right Corner: MrXetri YouTube + Post a Job + Profile/Auth */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              onClick={() => setPostJobOpen(true)}
              className="cg-btn-fancy rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2.5 font-display text-xs font-bold text-[#050712] shadow-md shadow-amber-500/25 sm:text-sm"
            >
              + Post a Job
            </button>

            {currentUser ? (
              <>
                <div className="hidden items-center gap-2 rounded-full border border-amber-300/30 bg-white/10 py-1 pr-3 pl-1.5 backdrop-blur-md sm:flex">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="h-7 w-7 rounded-full object-cover ring-2 ring-amber-400/70"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 font-display text-xs font-bold text-[#050712]">
                      {currentUser.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-white">{currentUser.name}</p>
                    <p className="text-[10px] font-semibold text-amber-300">{currentUser.role}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="cg-btn-fancy rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-bold text-slate-200 hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-rose-200"
                >
                  Log Out
                </button>
              </>
            ) : (
              <button
                onClick={() => openJoin('Login')}
                className="cg-btn-fancy hidden rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md hover:border-amber-300/60 md:inline-block sm:text-sm"
              >
                Log In
              </button>
            )}

            {/* MrXetri YouTube Icon Button pinned on far right */}
            <a
              href={MRXETRI_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Open MrXetri on YouTube"
              className="cg-btn-fancy inline-flex items-center gap-2 rounded-xl border border-rose-400/45 bg-rose-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-600/30 hover:bg-rose-500 sm:text-sm"
            >
              <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              <span className="hidden sm:inline">MrXetri</span>
            </a>
          </div>
        </div>
      </header>

      {/* Dark Luxury Focused Hero */}
      <section className="relative overflow-hidden border-b border-amber-300/15 bg-[#050712] pt-16 pb-20 text-white sm:pt-24 sm:pb-28">
        {/* Subtle ambient gold glow — clean, calm, zero clutter */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.14),transparent_62%)]" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl" />

        <HeroEntrance className="relative mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
          {/* Subtle top pill */}
          <HeroItem>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-white/[0.04] px-4 py-1.5 text-xs font-bold tracking-widest text-amber-300 uppercase backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Nepal&apos;s Creator &amp; Freelancer Studio
            </span>
          </HeroItem>

          {/* Big Center Headline */}
          <HeroItem>
            <h1 className="mt-7 font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
              Where Nepali Creators &amp;{' '}
              <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                Freelancers Build Together
              </span>
            </h1>
          </HeroItem>

          {/* One Clear Second Line Explaining Creators Ghar */}
          <HeroItem>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-xl">
              Creators Ghar is Nepal&apos;s direct booking hub for video editors, cameramen,
              thumbnail designers, and YouTubers—negotiate shoots and get paid directly in NPR.
            </p>
          </HeroItem>

          {/* Primary Action: Choose Your Path (Freelancer vs Creator) */}
          <HeroItem className="mt-10 grid w-full max-w-2xl gap-4 sm:grid-cols-2">
            <RoleChoiceCard
              variant="gold"
              badge="For Talent"
              title="Join as Freelancer"
              subtitle="Editors, cameramen & designers"
              onClick={() => openJoin('Freelancer')}
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              }
            />

            <RoleChoiceCard
              variant="dark"
              badge="For Channels & Brands"
              title="Join as Creator"
              subtitle="Hire crew, post shoots & manage deals"
              onClick={() => openJoin('Creator')}
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              }
            />
          </HeroItem>

          {/* Clean Secondary Escape Hatch to Browse Immediately */}
          <HeroItem className="mt-8">
            <motion.a
              href="#marketplace"
              whileHover={{ y: 2 }}
              className="group inline-flex items-center gap-2 text-xs font-bold tracking-wider text-slate-400 uppercase transition-colors hover:text-amber-300"
            >
              <span>Or browse live talent &amp; creator jobs below</span>
              <span className="inline-block transition-transform duration-300 group-hover:translate-y-1 text-amber-400">
                ↓
              </span>
            </motion.a>
          </HeroItem>
        </HeroEntrance>
      </section>
{/* Dark Luxury Focused Hero */}
      <section className="relative overflow-hidden border-b border-amber-300/15 bg-[#050712] pt-16 pb-20 text-white sm:pt-24 sm:pb-28">
        {/* Subtle ambient gold glow — clean, calm, zero clutter */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.14),transparent_62%)]" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl" />

        <HeroEntrance className="relative mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
          {/* Subtle top pill */}
          <HeroItem>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-white/[0.04] px-4 py-1.5 text-xs font-bold tracking-widest text-amber-300 uppercase backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Nepal&apos;s Creator &amp; Freelancer Studio
            </span>
          </HeroItem>

          {/* Big Center Headline */}
          <HeroItem>
            <h1 className="mt-7 font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
              Where Nepali Creators &amp;{' '}
              <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                Freelancers Build Together
              </span>
            </h1>
          </HeroItem>

          {/* One Clear Second Line Explaining Creators Ghar */}
          <HeroItem>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-xl">
              Creators Ghar is Nepal&apos;s direct booking hub for video editors, cameramen,
              thumbnail designers, and YouTubers—negotiate shoots and get paid directly in NPR.
            </p>
          </HeroItem>

          {/* Primary Action: Choose Your Path (Freelancer vs Creator) */}
          <HeroItem className="mt-10 grid w-full max-w-2xl gap-4 sm:grid-cols-2">
            <RoleChoiceCard
              variant="gold"
              badge="For Talent"
              title="Join as Freelancer"
              subtitle="Editors, cameramen & designers"
              onClick={() => openJoin('Freelancer')}
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              }
            />

            <RoleChoiceCard
              variant="dark"
              badge="For Channels & Brands"
              title="Join as Creator"
              subtitle="Hire crew, post shoots & manage deals"
              onClick={() => openJoin('Creator')}
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              }
            />
          </HeroItem>

          {/* Clean Secondary Escape Hatch to Browse Immediately */}
          <HeroItem className="mt-8">
            <motion.a
              href="#marketplace"
              whileHover={{ y: 2 }}
              className="group inline-flex items-center gap-2 text-xs font-bold tracking-wider text-slate-400 uppercase transition-colors hover:text-amber-300"
            >
              <span>Or browse live talent &amp; creator jobs below</span>
              <span className="inline-block transition-transform duration-300 group-hover:translate-y-1 text-amber-400">
                ↓
              </span>
            </motion.a>
          </HeroItem>
        </HeroEntrance>
      </section>
{/* Dark Luxury Focused Hero */}
      <section className="relative overflow-hidden border-b border-amber-300/15 bg-[#050712] pt-16 pb-20 text-white sm:pt-24 sm:pb-28">
        {/* Subtle ambient gold glow — clean, calm, zero clutter */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.14),transparent_62%)]" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl" />

        <HeroEntrance className="relative mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
          {/* Subtle top pill */}
          <HeroItem>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-white/[0.04] px-4 py-1.5 text-xs font-bold tracking-widest text-amber-300 uppercase backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Nepal&apos;s Creator &amp; Freelancer Studio
            </span>
          </HeroItem>

          {/* Big Center Headline */}
          <HeroItem>
            <h1 className="mt-7 font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
              Where Nepali Creators &amp;{' '}
              <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                Freelancers Build Together
              </span>
            </h1>
          </HeroItem>

          {/* One Clear Second Line Explaining Creators Ghar */}
          <HeroItem>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-xl">
              Creators Ghar is Nepal&apos;s direct booking hub for video editors, cameramen,
              thumbnail designers, and YouTubers—negotiate shoots and get paid directly in NPR.
            </p>
          </HeroItem>

          {/* Primary Action: Choose Your Path (Freelancer vs Creator) */}
          <HeroItem className="mt-10 grid w-full max-w-2xl gap-4 sm:grid-cols-2">
            <RoleChoiceCard
              variant="gold"
              badge="For Talent"
              title="Join as Freelancer"
              subtitle="Editors, cameramen & designers"
              onClick={() => openJoin('Freelancer')}
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              }
            />

            <RoleChoiceCard
              variant="dark"
              badge="For Channels & Brands"
              title="Join as Creator"
              subtitle="Hire crew, post shoots & manage deals"
              onClick={() => openJoin('Creator')}
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              }
            />
          </HeroItem>

          {/* Clean Secondary Escape Hatch to Browse Immediately */}
          <HeroItem className="mt-8">
            <motion.a
              href="#marketplace"
              whileHover={{ y: 2 }}
              className="group inline-flex items-center gap-2 text-xs font-bold tracking-wider text-slate-400 uppercase transition-colors hover:text-amber-300"
            >
              <span>Or browse live talent &amp; creator jobs below</span>
              <span className="inline-block transition-transform duration-300 group-hover:translate-y-1 text-amber-400">
                ↓
              </span>
            </motion.a>
          </HeroItem>
        </HeroEntrance>
      </section>


      {/* Live Marketplace Section */}
      <section id="marketplace" className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-stone-300/80 pb-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-800 uppercase">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-600" />
              Live Marketplace
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#0B0F19] sm:text-4xl">
              Explore Creators Ghar
            </h2>
          </div>

          <div className="inline-flex flex-wrap rounded-2xl border border-stone-300 bg-[#FAF8F4] p-1.5 shadow-xs">
            <button
              onClick={() => setActiveTab('freelancers')}
              className={`cg-btn-fancy rounded-xl px-5 py-2.5 font-display text-xs font-bold sm:text-sm ${activeTab === 'freelancers' ? 'bg-[#050712] text-amber-300 shadow-sm' : 'text-slate-600 hover:text-[#050712]'}`}
            >
              Freelancers ({filteredCreators.length})
            </button>
            <button
              onClick={() => setActiveTab('jobs')}
              className={`cg-btn-fancy rounded-xl px-5 py-2.5 font-display text-xs font-bold sm:text-sm ${activeTab === 'jobs' ? 'bg-[#050712] text-amber-300 shadow-sm' : 'text-slate-600 hover:text-[#050712]'}`}
            >
              Creator Jobs ({allJobs.length})
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`cg-btn-fancy rounded-xl px-5 py-2.5 font-display text-xs font-bold sm:text-sm ${activeTab === 'bookings' ? 'bg-[#050712] text-amber-300 shadow-sm' : 'text-slate-600 hover:text-[#050712]'}`}
            >
              My Bookings ({dbInquiries.length})
            </button>
          </div>
        </div>

        {activeTab === 'bookings' ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {dbInquiries.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-stone-200 bg-[#FAF8F4] p-8 text-center text-sm text-slate-600">
                No bookings yet. Click any freelancer and hit <strong>Hire &amp; Negotiate</strong> to start a deal!
              </div>
            ) : (
              dbInquiries.map((deal) => (
                <div key={deal.id} className="rounded-3xl border border-stone-200 bg-[#FAF8F4] p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                        {deal.status || 'pending'}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#0B0F19]">
                        {deal.freelancer_name} ← {deal.client_name}
                      </h3>
                    </div>
                    {deal.offered_budget && (
                      <span className="rounded-xl border border-stone-200 bg-white px-3 py-1 text-xs font-extrabold text-slate-800">
                        NPR {deal.offered_budget}
                      </span>
                    )}
                  </div>

                  {deal.proposed_date && (
                    <p className="mt-2 text-xs font-semibold text-emerald-700">
                      Target Date: {formatDateLabel(deal.proposed_date)}
                    </p>
                  )}
                  {deal.project_details && (
                    <p className="mt-2 text-sm text-slate-600">{deal.project_details}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-200/80 pt-3">
                    {(!deal.status || deal.status === 'pending') && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(deal.id, 'accepted')}
                          className="cursor-pointer rounded-xl bg-[#050712] px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-[#050712]"
                        >
                          Accept Deal
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(deal.id, 'rejected')}
                          className="cursor-pointer rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
                        >
                          Reject Deal
                        </button>
                      </>
                    )}
                    {deal.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(deal.id, 'delivered')}
                        className="cursor-pointer rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-[#050712] hover:bg-amber-400"
                      >
                        Mark Delivered
                      </button>
                    )}
                    {deal.status === 'delivered' && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(deal.id, 'completed', 5)}
                        className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        Complete &amp; Rate 5★
                      </button>
                    )}
                    {deal.status === 'completed' && (
                      <span className="text-xs font-bold text-emerald-700">
                        ✓ Completed Deal {deal.rating ? `· ${deal.rating}★` : ''}
                      </span>
                    )}
                    {deal.status === 'rejected' && (
                      <span className="text-xs font-bold text-rose-600">
                        ✕ Rejected Deal
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'freelancers' ? (
          <div key={`freelancers-${selectedCategory}-${searchQuery}`}>
            <div id="categories" className="mt-6 flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`cg-btn-fancy rounded-full px-4 py-2 text-xs font-bold ${selectedCategory === cat ? 'bg-[#050712] text-amber-300 shadow-md' : 'border border-stone-300 bg-[#FAF8F4] text-slate-700 hover:border-amber-500 hover:text-[#050712]'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCreators.map((c, index) => {
                const availabilityText = formatAvailabilityRange(c.availableFrom, c.availableTo);
                return (
                  <div
                    key={c.id}
                    style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
                    className="cg-card-enter group flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-[#FAF8F4] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-500 hover:bg-white hover:shadow-xl hover:shadow-stone-300/60"
                  >
                    <div>
                      <div className="flex items-center gap-3.5">
                        {c.avatarUrl ? (
                          <img
                            src={c.avatarUrl}
                            alt={c.name}
                            className="h-13 w-13 rounded-2xl object-cover ring-2 ring-amber-400/30 transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-display text-base font-bold text-[#050712] shadow-sm transition duration-300 group-hover:scale-105 ${c.avatarColor}`}>
                            {c.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-[#0B0F19] transition group-hover:text-amber-700">
                            {c.name}
                          </h3>
                          <p className="truncate text-xs font-medium text-slate-500">{c.role}</p>
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">{c.bio}</p>

                      {availabilityText && (
                        <p className="mt-2.5 text-[11px] font-semibold text-amber-800">
                          Available: {availabilityText}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {c.skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg bg-stone-200/75 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-stone-200/80 pt-4">
                      <div>
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">Rate</span>
                        <span className="font-display text-sm font-bold text-[#0B0F19]">{c.rate}</span>
                      </div>
                      <button
                        onClick={() => setSelectedCreator(c)}
                        className="cg-btn-fancy rounded-xl bg-[#050712] px-3.5 py-2 font-display text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-[#050712]"
                      >
                        View &amp; Book
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {allJobs.map((job) => {
              const shootLabel = formatDateLabel(job.shootDate);
              return (
                <div
                  key={job.id}
                  className="flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-[#FAF8F4] p-6 shadow-sm transition hover:border-amber-500 hover:bg-white hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-800">
                        {job.tag}
                      </span>
                      <span className="text-xs font-medium text-slate-400">{job.posted}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#0B0F19]">{job.title}</h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Posted by <span className="font-bold text-slate-700">{job.creator}</span>
                      {shootLabel ? ` • Shoot: ${shootLabel}` : ''}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-stone-200/80 pt-4">
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">Budget</span>
                      <span className="font-display text-sm font-bold text-[#0B0F19]">{job.budget}</span>
                    </div>
                    <button
                      onClick={() =>
                        setHireTarget({
                          name: job.creator,
                          availableFrom: job.shootDate || '',
                          rate: job.budget || '',
                        })
                      }
                      className="cg-btn-fancy rounded-xl bg-[#050712] px-4 py-2.5 font-display text-xs font-bold text-white hover:bg-amber-400 hover:text-[#050712]"
                    >
                      Apply &amp; Negotiate
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="cg-space-canvas relative overflow-hidden rounded-3xl p-8 text-white shadow-2xl sm:p-12">
          <div className="cg-galaxy-band" />
          <div className="cg-pov-warp-layer" />
          <div className="relative">
            <span className="text-xs font-extrabold tracking-widest text-amber-400 uppercase">Simple Workflow</span>
            <h2 className="mt-2 text-2xl font-bold sm:text-4xl">
              How <span className="text-amber-400">Creators Ghar</span> Works
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Set Dates & Rates',
                  desc: 'Freelancers list their available date ranges and NPR rates; creators post jobs with their exact shoot dates.',
                },
                {
                  step: '02',
                  title: 'Book & Negotiate Directly',
                  desc: 'Pick talent or apply to a creator gig, agree on deliverables and rates directly, and lock in your schedule.',
                },
                {
                  step: '03',
                  title: 'Deliver & Get Paid in NPR',
                  desc: 'Complete edits or shoots smoothly with direct payouts in NPR and zero platform cut.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] p-6 backdrop-blur-md"
                >
                  <span className="font-display text-xs font-bold text-amber-400">{item.step}</span>
                  <h3 className="mt-2 text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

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
    </div>
  );
}