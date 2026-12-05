import { useState, useEffect } from 'react';
import { CREATORS, CATEGORIES, LIVE_GIGS } from './data/marketplaceData';
import { CreatorModal, HireModal, JoinModal, PostJobModal } from './components/Modals';
import { supabase } from './lib/supabaseClient';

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
        avatarColor: 'from-orange-500 to-amber-500',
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
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 antialiased selection:bg-orange-500 selection:text-white">
      {/* Top Glass Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#" className="group flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-base font-black text-white shadow-lg shadow-orange-500/30 transition-transform group-hover:scale-105">
              CG
            </span>
            <div className="leading-none">
              <span className="text-xl font-black tracking-tight text-slate-950">
                Creators <span className="text-orange-500">Ghar</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                Nepal Creator Studio
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex">
            <a href="#marketplace" className="transition hover:text-slate-950">Browse Talent</a>
            <a
              href="#marketplace"
              onClick={() => setActiveTab('jobs')}
              className="transition hover:text-slate-950"
            >
              Creator Jobs
            </a>
            <a href="#how-it-works" className="transition hover:text-slate-950">How It Works</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={() => setPostJobOpen(true)}
              className="rounded-xl bg-slate-950 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-500 sm:text-sm"
            >
              + Post a Job
            </button>

            {currentUser ? (
              <>
                <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pr-3.5 pl-1.5">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="h-8 w-8 rounded-full object-cover ring-2 ring-orange-500/30"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-xs font-black text-white">
                      {currentUser.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="leading-tight">
                    <p className="text-xs font-extrabold text-slate-900">{currentUser.name}</p>
                    <p className="text-[10px] font-bold text-orange-600">{currentUser.role}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => openJoin('Login')}
                  className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 sm:inline-block"
                >
                  Log In
                </button>
                <button
                  onClick={() => openJoin('Freelancer')}
                  className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-orange-500/25 transition hover:from-orange-600 hover:to-amber-600 sm:text-sm"
                >
                  Join as Freelancer
                </button>
                <button
                  onClick={() => openJoin('Creator')}
                  className="hidden rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:border-slate-300 hover:bg-slate-50 md:inline-block sm:text-sm"
                >
                  Join as Creator
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Modern Studio Dark Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 pt-14 pb-20 text-white sm:pt-20 sm:pb-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)', backgroundSize: '28px 28px' }}
        />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[28rem] w-[54rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-orange-500/25 via-amber-400/15 to-orange-600/25 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1 backdrop-blur-md">
            <button
              onClick={() => setHeroMode('freelancer')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${heroMode === 'freelancer' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm' : 'text-slate-300 hover:text-white'}`}
            >
              For Freelancers
            </button>
            <button
              onClick={() => setHeroMode('creator')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${heroMode === 'creator' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'}`}
            >
              For Creators
            </button>
          </div>

          <h1 className="mx-auto mt-7 max-w-4xl text-4xl leading-[1.06] font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
            Hire Top Nepali{' '}
            <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent">
              Creators
            </span>{' '}
            &amp; Production Talent
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {heroMode === 'freelancer'
              ? 'Showcase your available dates, set your NPR rate, and land direct video editing, camera, thumbnail, and coding jobs with Nepal’s top creators.'
              : 'Book verified Nepali editors, cameramen, thumbnail designers, and writers for your exact shoot dates—with direct NPR negotiation and zero middleman fees.'}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <button
              onClick={() => openJoin('Freelancer')}
              className="w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-8 py-4 text-base font-extrabold text-white shadow-xl shadow-orange-500/30 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 sm:w-auto"
            >
              Join as Freelancer
            </button>
            <button
              onClick={() => setPostJobOpen(true)}
              className="w-full rounded-2xl border border-white/20 bg-white/10 px-8 py-4 text-base font-extrabold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:border-orange-400 hover:bg-white/15 sm:w-auto"
            >
              Post a Creator Job
            </button>
          </div>

          {/* Search Bar */}
          <div className="mx-auto mt-10 max-w-2xl">
            <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white p-2 shadow-2xl shadow-black/40 sm:flex-row">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by skill, role, or city: 'Cameraman', 'Pokhara', 'Thumbnail'..."
                className="w-full rounded-xl bg-transparent px-4 py-3 text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <a
                href="#marketplace"
                className="rounded-xl bg-slate-950 px-7 py-3 text-sm font-bold text-white transition hover:bg-orange-500"
              >
                Search
              </a>
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Popular:</span>
              {['Cameraman', 'Premiere Pro', 'YouTube Thumbnails', 'Drone Operator'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchQuery(tag)}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-semibold text-slate-200 transition hover:border-orange-400/60 hover:bg-orange-500/20 hover:text-white"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Glass Stat Cards */}
          <div className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { val: '500+', label: 'Verified Nepali Talent', accent: true },
              { val: '120+', label: 'Active Creators & Brands', accent: false },
              { val: '0% Fee', label: 'Direct NPR Payouts', accent: true },
              { val: '7 Provinces', label: 'On-Location & Remote', accent: false },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 text-left backdrop-blur-md"
              >
                <p className={`text-2xl font-black sm:text-3xl ${stat.accent ? 'text-orange-400' : 'text-white'}`}>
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
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-extrabold tracking-wider text-orange-600 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              Live Marketplace
            </div>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Explore Creators Ghar
            </h2>
          </div>

          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            <button
              onClick={() => setActiveTab('freelancers')}
              className={`rounded-xl px-5 py-2.5 text-xs font-extrabold transition sm:text-sm ${activeTab === 'freelancers' ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-600 hover:text-slate-950'}`}
            >
              Freelancers ({filteredCreators.length})
            </button>
            <button
              onClick={() => setActiveTab('jobs')}
              className={`rounded-xl px-5 py-2.5 text-xs font-extrabold transition sm:text-sm ${activeTab === 'jobs' ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-600 hover:text-slate-950'}`}
            >
              Creator Jobs ({allJobs.length})
            </button>
          </div>
        </div>

        {activeTab === 'freelancers' ? (
          <>
            <div id="categories" className="mt-6 flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${selectedCategory === cat ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25' : 'border border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-orange-600'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCreators.map((c) => {
                const availabilityText = formatAvailabilityRange(c.availableFrom, c.availableTo);
                return (
                  <div
                    key={c.id}
                    className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-orange-400 hover:shadow-xl hover:shadow-slate-200/70"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-center gap-3.5">
                        {c.avatarUrl ? (
                          <img
                            src={c.avatarUrl}
                            alt={c.name}
                            className="h-13 w-13 rounded-2xl object-cover ring-2 ring-slate-100"
                          />
                        ) : (
                          <div className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-black text-white shadow-sm ${c.avatarColor}`}>
                            {c.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-extrabold text-slate-950 transition group-hover:text-orange-600">
                            {c.name}
                          </h3>
                          <p className="text-xs font-medium text-slate-500">{c.location}, Nepal</p>
                        </div>
                      </div>

                      {/* Status & Response Row */}
                      <div className="mt-4 flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 font-bold text-orange-600">
                          {c.badge}
                        </span>
                        <span className="font-medium text-slate-400">{c.responseTime}</span>
                      </div>

                      {/* Availability Date Pill */}
                      {availabilityText && (
                        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                          <span className="truncate">Available: {availabilityText}</span>
                        </div>
                      )}

                      {/* Role & Skills */}
                      <p className="mt-3.5 text-sm leading-snug font-extrabold text-slate-900">{c.role}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {c.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-slate-200/70 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Rate & Action Footer */}
                    <div className="mt-6 border-t border-slate-100 pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          <span className="text-amber-500">★</span>{' '}
                          <strong className="text-slate-900">{c.rating}</strong> ({c.reviews})
                        </span>
                        <span className="text-sm font-black text-slate-950">{c.rate}</span>
                      </div>
                      <button
                        onClick={() => setSelectedCreator(c)}
                        className="mt-3.5 w-full rounded-xl bg-slate-950 py-2.5 text-xs font-extrabold text-white transition group-hover:bg-orange-500"
                      >
                        View Profile &amp; Book
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {allJobs.map((job) => {
              const shootDateLabel = formatDateLabel(job.shootDate);
              return (
                <div
                  key={job.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-orange-400 hover:shadow-xl hover:shadow-slate-200/70"
                >
                  <div>
                    {job.coverUrl && (
                      <div className="overflow-hidden">
                        <img
                          src={job.coverUrl}
                          alt={job.title}
                          className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="p-6 pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-full bg-orange-50 px-3 py-1 font-bold text-orange-600">
                          {job.tag}
                        </span>
                        <span className="font-medium text-slate-400">{job.posted}</span>
                      </div>

                      {shootDateLabel && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-1.5 text-[11px] font-bold text-amber-900">
                          <span className="h-2 w-2 rounded-full bg-amber-500" />
                          Needed: {shootDateLabel}
                        </div>
                      )}

                      <h3 className="mt-3.5 text-lg leading-snug font-extrabold text-slate-950">
                        {job.title}
                      </h3>
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        Posted by <span className="font-bold text-slate-700">{job.creator}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 p-6 pt-4">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">Job Budget</p>
                      <span className="text-base font-black text-orange-600">{job.budget}</span>
                    </div>
                    <button
                      onClick={() =>
                        setHireTarget({
                          name: job.creator,
                          availableFrom: job.shootDate || '',
                          rate: job.budget || '',
                        })
                      }
                      className="rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-orange-500"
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
        <div className="overflow-hidden rounded-3xl bg-slate-950 p-8 text-white shadow-2xl sm:p-12">
          <span className="text-xs font-extrabold tracking-widest text-orange-400 uppercase">Simple Workflow</span>
          <h2 className="mt-2 text-2xl font-black sm:text-4xl">
            How <span className="text-orange-400">Creators Ghar</span> Works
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
              <div key={item.step} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xs">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-sm font-black text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-extrabold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-slate-200 bg-white py-10 text-center text-xs text-slate-500">
        <p className="text-sm font-black text-slate-950">
          Creators <span className="text-orange-500">Ghar</span>
        </p>
        <p className="mt-1.5">© {new Date().getFullYear()} Creators Ghar • Built for Nepali Creators &amp; Freelancers</p>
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