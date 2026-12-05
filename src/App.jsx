import { useState, useEffect } from 'react';
import { CREATORS, CATEGORIES, LIVE_GIGS } from './data/marketplaceData';
import { CreatorModal, HireModal, JoinModal, PostJobModal } from './components/Modals';
import { supabase } from './lib/supabaseClient';

const MRXETRI_YOUTUBE_URL = 'https://youtube.com/@mrxetri?si=l_Yd_oGn8ZucyuDY';

// Optional: paste your own real photo URLs here to display in the left/right hero cards
const FREELANCER_PORTRAIT_URL = '';
const CREATOR_PORTRAIT_URL = '';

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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [dbProfiles, setDbProfiles] = useState([]);
  const [dbJobs, setDbJobs] = useState([]);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('cg_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const fetchProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, created_at, account_type, full_name, primary_role, city, rate, available_from, available_to, avatar_url, portfolio_urls')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data.map((row) => ({
        id: `db-${row.id}`,
        name: row.full_name || 'New Member',
        location: row.city || 'Nepal',
        badge: `New ${row.account_type || 'Member'}`,
        responseTime: 'Fast reply',
        role: row.primary_role || row.account_type || 'Creator',
        category: row.account_type === 'Creator' ? 'Content Creation' : 'Video & Editing',
        skills: [row.primary_role || 'Nepal Talent', row.city || 'Remote'],
        rating: '5.0',
        reviews: 1,
        rate: row.rate || 'NPR Negotiable',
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

      {/* Top Space POV Header */}
      <header className="cg-space-canvas sticky top-0 z-30 overflow-hidden border-b border-amber-400/20 text-white shadow-xl shadow-black/30">
        <div className="cg-pov-warp-layer" />
        <div className="cg-planet-orbit pointer-events-none absolute top-1.5 right-[30%] hidden h-9 w-9 rounded-full bg-gradient-to-br from-amber-200 via-orange-500 to-indigo-950 opacity-80 shadow-inner sm:block" />

        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#" className="group flex items-center gap-3">
            <span className="cg-btn-fancy flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 font-display text-base font-bold text-[#050712] shadow-lg shadow-amber-500/30">
              CG
            </span>
            <div className="leading-none">
              <span className="font-display text-xl font-bold tracking-tight text-white">
                Creators <span className="text-amber-400">Ghar</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-bold tracking-widest text-amber-200/80 uppercase">
                Nepal Creator Studio
              </span>
            </div>
          </a>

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

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Direct MrXetri YouTube Button */}
            <a
              href={MRXETRI_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Open MrXetri on YouTube"
              className="cg-btn-fancy inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-600/90 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-600/25 hover:bg-rose-500 sm:text-sm"
            >
              <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              <span className="hidden md:inline">MrXetri</span>
            </a>

            <button
              onClick={() => setPostJobOpen(true)}
              className="cg-btn-fancy rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2.5 font-display text-xs font-bold text-[#050712] shadow-md shadow-amber-500/25 sm:text-sm"
            >
              + Post a Job
            </button>

            {currentUser ? (
              <>
                <div className="flex items-center gap-2.5 rounded-full border border-amber-300/30 bg-white/10 py-1 pr-3.5 pl-1.5 backdrop-blur-md">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="h-8 w-8 rounded-full object-cover ring-2 ring-amber-400/70"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 font-display text-xs font-bold text-[#050712]">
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
                className="cg-btn-fancy rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md hover:border-amber-300/60 sm:text-sm"
              >
                Log In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Dark Space POV Hero + Left/Right Portrait CTAs */}
      <section className="cg-space-canvas relative overflow-hidden pt-12 pb-20 text-white sm:pt-16 sm:pb-24">
        <div className="cg-pov-warp-layer" />
        <div className="pointer-events-none absolute -top-28 left-1/2 h-[24rem] w-[54rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-indigo-500/15 blur-3xl" />
        <span className="cg-meteor" />

        {/* Ringed Planet (Upper Right) */}
        <div className="cg-planet-orbit pointer-events-none absolute top-8 right-[6%] hidden md:block">
          <div className="relative h-20 w-20 rounded-full bg-gradient-to-br from-amber-200 via-orange-500 to-slate-950 shadow-2xl shadow-amber-500/20">
            <div className="absolute top-1/2 -left-5 h-5 w-30 -translate-y-1/2 -rotate-12 rounded-full border-2 border-amber-300/45" />
          </div>
        </div>

        {/* Distant Planet (Lower Left) */}
        <div
          className="cg-planet-orbit pointer-events-none absolute bottom-10 left-[5%] hidden h-12 w-12 rounded-full bg-gradient-to-tr from-slate-950 via-amber-500/75 to-amber-100 opacity-75 lg:block"
          style={{ animationDelay: '-4s' }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Side: Join as Freelancer + Portrait Frame */}
            <div className="order-2 flex flex-col items-center justify-center rounded-3xl border border-amber-300/20 bg-white/[0.04] p-5 text-center backdrop-blur-md lg:order-1 lg:col-span-3">
              <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-amber-500/25 via-slate-900 to-slate-950">
                {FREELANCER_PORTRAIT_URL ? (
                  <img
                    src={FREELANCER_PORTRAIT_URL}
                    alt="Freelance creators"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-3">
                    <div className="flex -space-x-3">
                      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300/60 bg-gradient-to-br from-amber-400 to-orange-600 font-display text-lg font-bold text-[#050712] shadow-lg">
                        ED
                      </span>
                      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white/40 bg-gradient-to-br from-slate-700 to-slate-900 font-display text-lg font-bold text-amber-300 shadow-lg">
                        CM
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-amber-200/80">
                      Editors • Cameramen • Designers
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-4 text-xs font-bold tracking-wider text-amber-300 uppercase">For Talent &amp; Crew</p>
              <button
                onClick={() => openJoin('Freelancer')}
                className="cg-btn-fancy mt-2.5 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3.5 font-display text-sm font-bold text-[#050712] shadow-lg shadow-amber-500/25"
              >
                Join as Freelancer
              </button>
            </div>

            {/* Center Column: Catchy Lines + Search */}
            <div className="order-1 text-center lg:order-2 lg:col-span-6">
              <div className="inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-white/5 p-1 backdrop-blur-md">
                <button
                  onClick={() => setHeroMode('freelancer')}
                  className={`cg-btn-fancy rounded-full px-4 py-1.5 text-xs font-bold ${heroMode === 'freelancer' ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-[#050712]' : 'text-slate-300 hover:text-white'}`}
                >
                  Freelancer Mode
                </button>
                <button
                  onClick={() => setHeroMode('creator')}
                  className={`cg-btn-fancy rounded-full px-4 py-1.5 text-xs font-bold ${heroMode === 'creator' ? 'bg-[#F6F4EF] text-[#050712]' : 'text-slate-300 hover:text-white'}`}
                >
                  Creator Mode
                </button>
              </div>

              <h1 className="mt-6 text-4xl leading-[1.05] font-bold text-white sm:text-5xl xl:text-6xl">
                Real Shoots. Real Dates.{' '}
                <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-amber-200 bg-clip-text text-transparent">
                  Direct NPR Deals.
                </span>
              </h1>

              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {heroMode === 'freelancer'
                  ? 'Lock in your open shoot dates, set your NPR rate, and get booked directly by Nepali creators—zero middleman cut.'
                  : 'Find editors, cameramen, and thumbnail pros ready on your exact shoot date—negotiate in NPR and move fast.'}
              </p>

              {/* Search Bar */}
              <div className="mx-auto mt-7 max-w-xl">
                <div className="flex flex-col gap-2 rounded-2xl border border-amber-300/25 bg-[#FAF8F4] p-2 shadow-2xl shadow-black/50 transition focus-within:ring-4 focus-within:ring-amber-400/35 sm:flex-row">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search roles or cities: 'Cameraman', 'Pokhara', 'Thumbnail'..."
                    className="w-full rounded-xl bg-transparent px-4 py-3 text-sm font-medium text-[#0B0F19] placeholder-slate-400 focus:outline-none"
                  />
                  <a
                    href="#marketplace"
                    className="cg-btn-fancy rounded-xl bg-[#050712] px-6 py-3 font-display text-sm font-bold text-amber-300 hover:bg-amber-400 hover:text-[#050712]"
                  >
                    Search
                  </a>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-amber-200/80">Trending:</span>
                  {['Cameraman', 'Premiere Pro', 'YouTube Thumbnails', 'Drone Operator'].map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setSearchQuery(tag)}
                      className="cg-btn-fancy rounded-full border border-white/15 bg-white/5 px-3 py-1 font-semibold text-slate-200 hover:border-amber-400/60 hover:bg-amber-400/15 hover:text-amber-200"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Side: Join as Creator + Portrait Frame */}
            <div className="order-3 flex flex-col items-center justify-center rounded-3xl border border-amber-300/20 bg-white/[0.04] p-5 text-center backdrop-blur-md lg:col-span-3">
              <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-orange-500/25 via-slate-900 to-slate-950">
                {CREATOR_PORTRAIT_URL ? (
                  <img
                    src={CREATOR_PORTRAIT_URL}
                    alt="Content creators"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-3">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300/60 bg-gradient-to-br from-orange-500 to-amber-400 font-display text-lg font-bold text-[#050712] shadow-lg">
                      REC
                    </span>
                    <span className="text-[11px] font-semibold text-amber-200/80">
                      YouTubers • Brands • Studios
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-4 text-xs font-bold tracking-wider text-amber-300 uppercase">For Channels &amp; Brands</p>
              <button
                onClick={() => openJoin('Creator')}
                className="cg-btn-fancy mt-2.5 w-full rounded-2xl border border-amber-300/50 bg-[#F6F4EF] px-5 py-3.5 font-display text-sm font-bold text-[#050712] shadow-lg hover:bg-amber-300"
              >
                Join as Creator
              </button>
            </div>
          </div>

          {/* Stat Strip */}
          <div className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { val: '500+', label: 'Verified Nepali Talent', accent: true },
              { val: '120+', label: 'Active Creators & Brands', accent: false },
              { val: '0% Fee', label: 'Direct NPR Payouts', accent: true },
              { val: '7 Provinces', label: 'On-Location & Remote', accent: false },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:bg-white/[0.08]"
              >
                <p className={`font-display text-2xl font-bold sm:text-3xl ${stat.accent ? 'text-amber-400' : 'text-white'}`}>
                  {stat.val}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-300">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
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

          <div className="inline-flex rounded-2xl border border-stone-300 bg-[#FAF8F4] p-1.5 shadow-xs">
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
          </div>
        </div>

        {activeTab === 'freelancers' ? (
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
                          <p className="text-xs font-medium text-slate-500">{c.location}, Nepal</p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-800">
                          {c.badge}
                        </span>
                        <span className="font-medium text-slate-400">{c.responseTime}</span>
                      </div>

                      {availabilityText && (
                        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200/90 bg-emerald-50/90 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                          <span className="truncate">Available: {availabilityText}</span>
                        </div>
                      )}

                      <p className="mt-3.5 text-sm leading-snug font-bold text-slate-900">{c.role}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {c.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 border-t border-stone-200/80 pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          <span className="text-amber-500">★</span>{' '}
                          <strong className="text-slate-900">{c.rating}</strong> ({c.reviews})
                        </span>
                        <span className="font-display text-sm font-bold text-[#0B0F19]">{c.rate}</span>
                      </div>
                      <button
                        onClick={() => setSelectedCreator(c)}
                        className="cg-btn-fancy mt-3.5 w-full rounded-xl bg-[#050712] py-2.5 font-display text-xs font-bold text-white group-hover:bg-amber-400 group-hover:text-[#050712]"
                      >
                        View Profile &amp; Book
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div key="jobs-grid" className="mt-8 grid gap-6 md:grid-cols-3">
            {allJobs.map((job, index) => {
              const shootDateLabel = formatDateLabel(job.shootDate);
              return (
                <div
                  key={job.id}
                  style={{ animationDelay: `${Math.min(index * 55, 360)}ms` }}
                  className="cg-card-enter group flex flex-col justify-between overflow-hidden rounded-3xl border border-stone-200/90 bg-[#FAF8F4] shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-500 hover:bg-white hover:shadow-xl hover:shadow-stone-300/60"
                >
                  <div>
                    {job.coverUrl && (
                      <div className="overflow-hidden">
                        <img
                          src={job.coverUrl}
                          alt={job.title}
                          className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="p-6 pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-full bg-amber-500/15 px-3 py-1 font-bold text-amber-800">
                          {job.tag}
                        </span>
                        <span className="font-medium text-slate-400">{job.posted}</span>
                      </div>

                      {shootDateLabel && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-100/70 px-3 py-1.5 text-[11px] font-bold text-amber-950">
                          <span className="h-2 w-2 rounded-full bg-amber-600" />
                          Needed: {shootDateLabel}
                        </div>
                      )}

                      <h3 className="mt-3.5 text-lg leading-snug font-bold text-[#0B0F19]">
                        {job.title}
                      </h3>
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        Posted by <span className="font-bold text-slate-700">{job.creator}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-stone-200/80 p-6 pt-4">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">Job Budget</p>
                      <span className="font-display text-base font-bold text-amber-700">{job.budget}</span>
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
                  desc: 'Send a shoot date and NPR offer directly to talent or creators—no middlemen or hidden delays.',
                },
                {
                  step: '03',
                  title: 'Get Paid in NPR',
                  desc: 'Complete your shoot or edit and settle payments locally via eSewa, Khalti, Fonepay, or bank transfer.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] p-6 backdrop-blur-xs transition duration-300 hover:-translate-y-1 hover:border-amber-400/45 hover:bg-white/[0.09]"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 font-display text-sm font-bold text-[#050712]">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-stone-200 bg-[#FAF8F4] py-10 text-center text-xs text-slate-500">
        <p className="font-display text-sm font-bold text-[#0B0F19]">
          Creators <span className="text-amber-600">Ghar</span>
        </p>
        <p className="mt-1.5">
          © {new Date().getFullYear()} Creators Ghar •{' '}
          <a
            href={MRXETRI_YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-amber-700 hover:underline"
          >
            MrXetri on YouTube
          </a>
        </p>
      </footer>

      <CreatorModal
        creator={selectedCreator}
        onClose={() => setSelectedCreator(null)}
        onHire={(creatorToHire) => {
          setSelectedCreator(null);
          setHireTarget(creatorToHire);
        }}
      />
      <HireModal
        freelancer={hireTarget}
        onClose={() => setHireTarget(null)}
      />
      <PostJobModal
        isOpen={postJobOpen}
        defaultCreatorName={currentUser?.name || ''}
        onClose={() => setPostJobOpen(false)}
        onJobPosted={() => {
          fetchJobs();
          setActiveTab('jobs');
        }}
      />
      <JoinModal
        role={joinModalRole}
        submitted={formSubmitted}
        onClose={() => setJoinModalRole(null)}
        onSubmit={(e, mediaData = {}) => {
          e.preventDefault();
          const nameInput = e.target.querySelector('input[type="text"]')?.value || 'Member';
          const userObj = {
            name: nameInput,
            role: joinModalRole === 'Login' ? 'Verified Member' : joinModalRole,
            avatarUrl: mediaData.avatarUrl || null,
          };
          localStorage.setItem('cg_current_user', JSON.stringify(userObj));
          setCurrentUser(userObj);
          setFormSubmitted(true);
          fetchProfiles();
        }}
      />
    </div>
  );
}