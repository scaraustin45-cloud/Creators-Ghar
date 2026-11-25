import { useState } from "react";
import "./App.css";

const categories = [
  ["🎬", "Video Editors", "Find creative editors"],
  ["📸", "Photographers", "Capture every moment"],
  ["🎥", "Cameramen", "Professional filming"],
  ["🧑‍🎤", "Models", "Male & female models"],
  ["🎨", "Graphic Designers", "Creative visual designs"],
  ["📱", "Social Media", "Grow your brand"],
  ["🎙️", "Voice Artists", "Professional voices"],
  ["💻", "Developers", "Build digital products"],
];

const freelancers = [
  { name: "Creative Editor", role: "Video Editor", price: "Rs. 2,500", rating: "4.9", emoji: "🎬", color: "purple" },
  { name: "Lens Studio", role: "Photographer", price: "Rs. 3,000", rating: "4.8", emoji: "📸", color: "orange" },
  { name: "Model Nepal", role: "Professional Model", price: "Rs. 2,000", rating: "5.0", emoji: "🧑‍🎤", color: "pink" },
];

const projects = [
  { title: "Need a YouTube video editor", type: "Video Editing", budget: "Rs. 5,000", location: "Remote" },
  { title: "Looking for a professional cameraman", type: "Videography", budget: "Rs. 3,500", location: "Pokhara" },
  { title: "Need male and female models", type: "Modeling", budget: "Rs. 4,000", location: "Kathmandu" },
];

function App() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [saved, setSaved] = useState([]);
  
  const filteredCategories = categories.filter(([icon, name, description]) =>
    name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredProjects = projects.filter((project) =>
    (activeCategory === "All" ||
      project.type.toLowerCase().includes(activeCategory.toLowerCase()) ||
      project.title.toLowerCase().includes(activeCategory.toLowerCase())) &&
    (project.title + project.type + project.location)
      .toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="app">
      <header className="navbar">
        <a className="brand" href="#">
          <span className="brand-icon">C</span>
          <span>Creators<span className="brand-accent">Ghar</span></span>
        </a>

        <nav className="nav-links">
          <a href="#categories">Explore</a>
          <a href="#freelancers">Find Talent</a>
          <a href="#projects">Find Work</a>
          <a href="#how">How it works</a>
        </nav>

        <div className="nav-actions">
          <button className="login-btn" onClick={() => alert("Login feature coming soon!")}>Log in</button>
          <button className="primary-btn" onClick={() => alert("Account registration coming soon!")}>Join Creators Ghar ↗</button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <div className="eyebrow"><span></span> NEPAL'S CREATIVE MARKETPLACE</div>
            <h1>Where Nepal's<br />creativity <span>finds opportunity.</span></h1>
            <p>Connect with talented creators, discover exciting projects, and turn your skills into opportunities.</p>

            <div className="search-box">
              <span>⌕</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="What service are you looking for?"
              />
              <button onClick={() => document.getElementById("categories").scrollIntoView({ behavior: "smooth" })}>Search ↗</button>
            </div>

            <div className="hero-tags">
              <span>Popular:</span>
              <a href="#categories">Video Editing</a>
              <a href="#categories">Photography</a>
              <a href="#categories">Models</a>
            </div>
          </div>

          <div className="hero-art">
            <div className="art-circle circle-one"></div>
            <div className="art-circle circle-two"></div>
            <div className="floating-card top-card">✦ Creative opportunities</div>
            <div className="art-main">
              <div className="art-symbol">C<span>G</span></div>
              <div className="art-caption">CREATE. CONNECT. GROW.</div>
            </div>
            <div className="floating-card bottom-card">🚀 Your next opportunity awaits</div>
          </div>
        </section>

        <section className="stats">
          <div><strong>One platform</strong><span>For every creator</span></div>
          <div><strong>Real opportunities</strong><span>Find projects and clients</span></div>
          <div><strong>Made for Nepal</strong><span>Built for creative talent</span></div>
        </section>

        <section className="section" id="categories">
          <div className="section-heading">
            <div>
              <span className="section-label">EXPLORE OPPORTUNITIES</span>
              <h2>Find your creative space.</h2>
              <p>Whatever your talent, there's a place for you here.</p>
            </div>
            <a href="#projects" className="text-link">Explore all →</a>
          </div>

          <div className="category-grid">
            {filteredCategories.map(([icon, name, description]) => (
              <button className="category-card" key={name} onClick={() => {
                setActiveCategory(name);
                document.getElementById("projects").scrollIntoView({ behavior: "smooth" });
              }}>
                <span className="category-icon">{icon}</span>
                <strong>{name}</strong>
                <span>{description}</span>
                <span className="card-arrow">↗</span>
              </button>
            ))}
          </div>
          {filteredCategories.length === 0 && <p>No matching categories found.</p>}
        </section>

        <section className="section talent-section" id="freelancers">
          <div className="section-heading">
            <div>
              <span className="section-label">DISCOVER TALENT</span>
              <h2>Meet creative professionals.</h2>
              <p>Discover people who can bring your ideas to life.</p>
            </div>
            <a href="#projects" className="text-link">View all →</a>
          </div>

          <div className="talent-grid">
            {freelancers.map((person, index) => (
              <article className="talent-card" key={person.name}>
                <div className={`talent-avatar ${person.color}`}>
                  {person.emoji}
                  <span className="online-dot"></span>
                </div>
                <div className="talent-info">
                  <span className="verified">✓ VERIFIED-STYLE DEMO PROFILE</span>
                  <h3>{person.name}</h3>
                  <p>{person.role}</p>
                  <div className="talent-bottom">
                    <span>⭐ {person.rating}</span>
                    <strong>{person.price}<small> / project</small></strong>
                  </div>
                  <button className="outline-btn" onClick={() => alert("Freelancer profiles will be available after registration is built.")}>View profile ↗</button>
                </div>
                <button
                  className="save-btn"
                  onClick={() => setSaved((old) => old.includes(index) ? old.filter(x => x !== index) : [...old, index])}
                  aria-label="Save freelancer"
                >{saved.includes(index) ? "♥" : "♡"}</button>
              </article>
            ))}
          </div>
        </section>

        <section className="section projects-section" id="projects">
          <div className="section-heading">
            <div>
              <span className="section-label">FRESH OPPORTUNITIES</span>
              <h2>Projects waiting for you.</h2>
              <p>Find work, connect with clients and grow your career.</p>
            </div>
            <button className="primary-btn" onClick={() => alert("Project posting will be built in the next stage.")}>Post a project +</button>
          </div>

          <div className="filter-row">
            {["All", "Video", "Videography", "Modeling"].map(item => (
              <button key={item} className={activeCategory === item ? "filter active" : "filter"} onClick={() => setActiveCategory(item)}>{item}</button>
            ))}
          </div>

          <div className="project-list">
            {filteredProjects.map(project => (
              <article className="project-card" key={project.title}>
                <div className="project-icon">✧</div>
                <div className="project-details">
                  <h3>{project.title}</h3>
                  <p>{project.type} · {project.location}</p>
                </div>
                <div className="project-budget">
                  <span>Budget</span>
                  <strong>{project.budget}</strong>
                </div>
                <button className="outline-btn" onClick={() => alert("Project applications will be available in the next stage.")}>View project ↗</button>
              </article>
            ))}
            {filteredProjects.length === 0 && <p className="empty-state">No matching demo projects found. Try another search or filter.</p>}
          </div>
        </section>

        <section className="cta" id="how">
          <span className="section-label">YOUR NEXT CHAPTER STARTS HERE</span>
          <h2>Your talent deserves<br />a bigger platform.</h2>
          <p>Join a growing creative community and discover what's possible.</p>
          <button className="cta-btn" onClick={() => alert("Registration coming soon!")}>Become a Creator ↗</button>
        </section>
      </main>

      <footer>
        <a className="brand" href="#"><span className="brand-icon">C</span><span>Creators<span className="brand-accent">Ghar</span></span></a>
        <p>Connecting Nepal's creative talent with opportunity.</p>
        <span>© 2026 Creators Ghar. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default App;
