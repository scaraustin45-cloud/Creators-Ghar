import { useState, useEffect } from 'react';
import { CREATORS, CATEGORIES, LIVE_GIGS } from './data/marketplaceData';
import { CreatorModal, HireModal, JoinModal, PostGigModal } from './components/Modals';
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
  const [postGigOpen, setPostGigOpen] = useState(false);
  const [joinModalRole, setJoinModalRole] = useState(null);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [dbProfiles, setDbProfiles] = useState([]);
  const [dbGigs, setDbGigs] = useState([]);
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

  const fetchGigs = async () => {
    const { data, error } = await supabase
      .from('gigs')
      .select('id, created_at, title, creator_name, category_tag, shoot_date, budget, cover_url')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formatted = data.map((row) => ({
        id: `gig-${row.id}`,
        title: row.title,
        creator: row.creator_name,
        tag: row.category_tag,
        shootDate: row.shoot_date || null,
        budget: row.budget,
        coverUrl: row.cover_url || null,
        posted: 'Just now',
      }));
      setDbGigs(formatted);
    }
  };

  useEffect(() => {
    fetchProfiles();
    fetchGigs();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cg_current_user');
    setCurrentUser(null);
  };

  const allCreators = [...dbProfiles, ...CREATORS];
  const allGigs = [...dbGigs, ...LIVE_GIGS];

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
    <div className="min-h-screen bg-white text-slate-900 selection:bg-orange-500 selection:text-white">
      <div
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '24px 24px' }}
      />
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[28rem] w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-orange-400/20 via-amber-300/20 to-orange-500/20 blur-3xl" />
      </div>

      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-500 text-base font-black text-white shadow-lg shadow-orange-500/25">
              CG
            </span>
            <div className="leading-none">
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Creators <span className="text-orange-500">Ghar</span>
              </span>
              <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Nepal Creator Hub
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex">
            <a href="#marketplace" className="hover:text-orange-500">Marketplace</a>
            <a href="#how-it-works" className="hover:text-orange-500">How It Works</a>
            <a href="#categories" className="hover:text-orange-500">Categories</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setPostGigOpen(true)}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-orange-500 sm:text-sm"
            >
              + Post a Gig
            </button>

            {currentUser ? (
              <>
                <div className="flex items-center gap-2.5 rounded-full border border-orange-200 bg-orange-50/90 py-1.5 pr-3.5 pl-1.5">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="h-8 w-8 rounded-full object-cover"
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
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-600"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button onClick={() => openJoin('Login')} className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-block">
                  Log In
                </button>
                <button onClick={() => openJoin('Freelancer')} className="rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/25 hover:bg-orange-600 sm:text-sm">
                  Join as Freelancer
                </button>
                <button onClick={() => openJoin('Creator')} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-xs hover:border-orange-400 hover:text-orange-600 sm:text-sm">
                  Join as Creator
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-16">
        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 p-1 shadow-xs backdrop-blur">
          <button
            onClick={() => setHeroMode('freelancer')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${heroMode === 'freelancer' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:text-slate-900'}`}
          >
            For Freelancers
          </button>
          <button
            onClick={() => setHeroMode('creator')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${heroMode === 'creator' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'}`}
          >
            For Creators
          </button>
        </div>

        <h1 className="mx-auto mt-6 max-w-4xl text-4xl leading-[1.08] font-black tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
          Get Hired By Top Nepali{' '}
          <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 bg-clip-text text-transparent">
            Creators
          </span>{' '}
          &amp; Digital Talent
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          {heroMode === 'freelancer'
            ? 'Turn your video editing, thumbnail design, coding, or scriptwriting skills into steady NPR income with Nepal’s fastest-growing creators.'
            : 'Build your dream production team—find reliable Nepali editors, designers, developers, and writers ready to elevate your channel.'}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <button onClick={() => openJoin('Freelancer')} className="w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-8 py-4 text-base font-extrabold text-white shadow-xl shadow-orange-500/25 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 sm:w-auto">
            Join as Freelancer
          </button>
          <button onClick={() => setPostGigOpen(true)} className="w-full rounded-2xl border-2 border-slate-900 bg-white px-8 py-4 text-base font-extrabold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-500 hover:text-orange-600 sm:w-auto">
            Post a Creator Gig
          </button>
        </div>

        <div className="mx-auto mt-10 max-w-2xl">
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-2xl shadow-slate-200/70 backdrop-blur sm:flex-row">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills: 'YouTube Editor', 'Thumbnail', 'React', 'Script'..."
              className="w-full rounded-xl bg-transparent px-4 py-3 text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none"
            />
            <a href="#marketplace" className="rounded-xl bg-slate-900 px-7 py-3 text-sm font-bold text-white transition hover:bg-orange-500">
              Search
            </a>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
            <span className="font-medium">Trending:</span>
            {['Premiere Pro', 'YouTube Thumbnails', 'Shorts/Reels', 'eSewa / Khalti API'].map((tag) => (
              <button
                key={tag}
                onClick={() => setSearchQuery(tag)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { val: '500+', label: 'Verified Nepali Talent', orange: true },
            { val: '120+', label: 'Active Creators & Brands', orange: false },
            { val: '0% Fee', label: 'Direct NPR Payouts', orange: true },
            { val: '7 Provinces', label: 'Remote & Local Collab', orange: false },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 text-left shadow-xs backdrop-blur">
              <p className={`text-2xl font-black sm:text-3xl ${stat.orange ? 'text-orange-500' : 'text-slate-900'}`}>{stat.val}</p>
              <p className="mt-1 text-xs font-semibold text-slate-600">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="marketplace" className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-extrabold tracking-wider text-orange-500 uppercase">Live Directory</span>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">Explore Creators Ghar</h2>
          </div>
          <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/90 p-1.5">
            <button
              onClick={() => setActiveTab('freelancers')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${activeTab === 'freelancers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
            >
              Freelancers ({filteredCreators.length})
            </button>
            <button
              onClick={() => setActiveTab('gigs')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${activeTab === 'gigs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
            >
              Creator Gigs ({allGigs.length})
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
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${selectedCategory === cat ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'border border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:text-orange-600'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCreators.map((c) => {
                const availabilityText = formatAvailabilityRange(c.availableFrom, c.availableTo);
                return (
                  <div key={c.id} className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:border-orange-400 hover:shadow-xl hover:shadow-orange-500/10">
                    <div>
                      <div className="flex items-center gap-3">
                        {c.avatarUrl ? (
                          <img
                            src={c.avatarUrl}
                            alt={c.name}
                            className="h-12 w-12 rounded-2xl object-cover shadow-md"
                          />
                        ) : (
                          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br font-bold text-white shadow-md ${c.avatarColor}`}>
                            {c.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                        )}
                        <div>
                          <h3 className="font-bold text-slate-900 group-hover:text-orange-600">{c.name}</h3>
                          <p className="text-xs text-slate-500">{c.location}, Nepal</p>
                        </div>
                      </div>
                      <div className="mt-3.5 flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 font-bold text-orange-600">{c.badge}</span>
                        <span className="font-medium text-slate-400">Reply {c.responseTime}</span>
                      </div>
                      {availabilityText && (
                        <div className="mt-2.5">
                          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            Available: {availabilityText}
                          </span>
                        </div>
                      )}
                      <p className="mt-3 text-sm font-bold text-slate-800">{c.role}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {c.skills.map((skill) => (
                          <span key={skill} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{skill}</span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-6 border-t border-slate-100 pt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span><span className="text-orange-500">★</span> <strong className="text-slate-900">{c.rating}</strong> ({c.reviews})</span>
                        <span className="text-sm font-black text-slate-900">{c.rate}</span>
                      </div>
                      <button onClick={() => setSelectedCreator(c)} className="mt-3.5 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition group-hover:bg-orange-500">
                        View Profile
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {allGigs.map((gig) => {
              const shootDateLabel = formatDateLabel(gig.shootDate);
              return (
                <div key={gig.id} className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs hover:border-orange-400">
                  <div>
                    {gig.coverUrl && (
                      <img
                        src={gig.coverUrl}
                        alt={gig.title}
                        className="h-40 w-full object-cover"
                      />
                    )}
                    <div className="p-6 pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-full bg-orange-50 px-3 py-1 font-bold text-orange-600">{gig.tag}</span>
<span className="text-slate-400">{gig.posted}</span>
                      </div>
                      {shootDateLabel && (
                        <div className="mt-2.5">
                          <span className="inline-block rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                            Needed: {shootDateLabel}
                          </span>
                        </div>
                      )}
                      <h3 className="mt-3 text-lg font-extrabold text-slate-900">{gig.title}</h3>
                      <p className="mt-2 text-xs font-medium text-slate-500">Posted by {gig.creator}</p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 p-6 pt-4">
                    <span className="text-sm font-black text-orange-600">{gig.budget}</span>
                    <button
                      onClick={() =>
                        setHireTarget({
                          name: gig.creator,
                          availableFrom: gig.shootDate || '',
                          rate: gig.budget || '',
                        })
                      }
                      className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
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

      <section id="how-it-works" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-2xl sm:p-12">
          <span className="text-xs font-extrabold tracking-wider text-orange-400 uppercase">Simple Workflow</span>
          <h2 className="mt-2 text-2xl font-black sm:text-4xl">How <span className="text-orange-400">Creators Ghar</span> Works</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              { step: '01', title: 'Choose Freelancer or Creator', desc: 'Create your profile to get hired for editing, design, dev, or writing—or join as a creator to post gigs.' },
              { step: '02', title: 'Discover & Match Fast', desc: 'Filter by category, skills, and NPR budget to connect directly with trusted talent across Nepal.' },
              { step: '03', title: 'Get Paid in NPR', desc: 'Work in clear milestones and settle payments locally via eSewa, Khalti, Fonepay, or bank transfer.' },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-sm font-black text-white">{item.step}</span>
                <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative border-t border-slate-200 bg-white py-10 text-center text-xs text-slate-500">
        <p className="text-sm font-extrabold text-slate-900">Creators <span className="text-orange-500">Ghar</span></p>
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
      <PostGigModal
        isOpen={postGigOpen}
        defaultCreatorName={currentUser?.name || ''}
        onClose={() => setPostGigOpen(false)}
        onGigPosted={() => {
          fetchGigs();
          setActiveTab('gigs');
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