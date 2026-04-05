import React from 'react';
import { useNavigate } from 'react-router-dom';

const FEATURES = [
  { icon: '🏠', title: 'Room Management', color: '#6366F1', desc: 'View your room details, roommate info, warden contact, and allotment history.' },
  { icon: '💳', title: 'Fee Tracking', color: '#10B981', desc: 'See semester fees, payment status, breakdown, and download receipts instantly.' },
  { icon: '🔧', title: 'Complaint System', color: '#F43F5E', desc: 'Raise issues with priority levels. Track resolution status in real time.' },
  { icon: '🎫', title: 'Gate Pass', color: '#F59E0B', desc: 'Request day/weekend/medical passes. Get QR codes for easy security verification.' },
  { icon: '🍽️', title: 'Mess Menu', color: '#8B5CF6', desc: 'Check weekly meal schedule. Color-coded breakfast, lunch, and dinner.' },
  { icon: '📢', title: 'Notice Board', color: '#06B6D4', desc: 'Pinned announcements, water/power alerts, and event notices — never miss updates.' },
  { icon: '👮', title: 'Warden Dashboard', color: '#F59E0B', desc: 'Wardens manage their block — approve passes, resolve issues, mark attendance.' },
  { icon: '⚙️', title: 'Admin Control', color: '#6366F1', desc: 'Full CRUD for students, rooms, fees. Analytics charts and exportable reports.' },
  { icon: '🔔', title: 'Live Notifications', color: '#10B981', desc: 'Real-time alerts for fee reminders, issue updates, and gate pass approvals.' },
];

const ROLES = [
  {
    role: 'Student',
    color: '#6366F1',
    icon: '🎓',
    features: [
      'View room & roommate details',
      'Track fee payment status',
      'Raise & track complaints',
      'Request gate passes with QR',
      'Check weekly mess menu',
      'Receive real-time notices',
    ],
  },
  {
    role: 'Warden',
    color: '#10B981',
    icon: '👮',
    features: [
      'Manage assigned block students',
      'Approve / reject gate passes',
      'Resolve student complaints',
      'Mark daily attendance',
      'Post block notices',
      'View student gate pass history',
    ],
  },
  {
    role: 'Admin',
    color: '#F59E0B',
    icon: '⚙️',
    features: [
      'Full student CRUD + CSV export',
      'Room allotment & management',
      'Fee records & bulk reminders',
      'Issue assignment to wardens',
      'Analytics charts & reports',
      'Manage wardens & notices',
    ],
  },
];

const STATS = [
  { value: '1200+', label: 'Students Enrolled' },
  { value: '500+', label: 'Rooms Managed' },
  { value: '3', label: 'User Roles' },
  { value: '99%', label: 'Uptime' },
  { value: '24/7', label: 'Support Available' },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="landing-wrapper">
      <nav className="landing-nav">
        <div className="landing-nav__logo">HOSTILERZ</div>
        <div className="landing-nav__links">
          <a href="#features">Features</a>
          <a href="#roles">For You</a>
          <a href="#stats">Stats</a>
        </div>
        <button onClick={() => navigate('/login')} className="landing-nav__cta">
          Sign In →
        </button>
      </nav>

      <section className="hero">
        <div className="hero__badge">🏫 KRMU University Hostel System</div>

        <h1 className="hero__title">
          Manage Your Hostel
          <br />
          <span className="hero__title--accent">The Smart Way</span>
        </h1>

        <p className="hero__subtitle">
          One platform for students, wardens, and admins.
          <br />
          Room allotment, fees, complaints, gate passes — all in one place.
        </p>

        <div className="hero__actions">
          <button onClick={() => navigate('/login')} className="hero__btn-primary">
            Get Started →
          </button>
          <a href="#features" className="hero__btn-secondary">
            See Features ↓
          </a>
        </div>

        <div className="hero__chips">
          <div className="hero__chip">🏠 500+ Rooms</div>
          <div className="hero__chip">👥 1200+ Students</div>
          <div className="hero__chip">⚡ Real-time Updates</div>
          <div className="hero__chip">📱 Mobile Friendly</div>
        </div>
      </section>

      <section id="features" className="landing-section">
        <div className="landing-section__header">
          <span className="landing-section__eyebrow">Everything You Need</span>
          <h2 className="landing-section__title">Powerful Features</h2>
          <p className="landing-section__desc">
            Built for the real needs of hostel life — not just a spreadsheet replacement.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature-card">
              <div className="feature-card__icon" style={{ background: `${f.color}18`, color: f.color }}>
                {f.icon}
              </div>
              <h3 className="feature-card__title">{f.title}</h3>
              <p className="feature-card__desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="roles" className="landing-section landing-section--roles">
        <div className="landing-section__header">
          <span className="landing-section__eyebrow">Built For Everyone</span>
          <h2 className="landing-section__title">Your Role, Your Dashboard</h2>
        </div>

        <div className="roles-grid">
          {ROLES.map((r) => (
            <div key={r.role} className="role-card">
              <div className="role-card__header">
                <span className="role-card__icon">{r.icon}</span>
                <h3 className="role-card__title" style={{ color: r.color }}>{r.role}</h3>
              </div>
              <ul className="role-card__list">
                {r.features.map((f) => (
                  <li key={f} className="role-card__item">
                    <span className="role-card__check" style={{ color: r.color }}>✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate(`/login/${r.role.toLowerCase()}`)}
                className="role-card__btn"
                style={{ borderColor: `${r.color}40`, color: r.color }}
              >
                Login as {r.role} →
              </button>
            </div>
          ))}
        </div>
      </section>

      <section id="stats" className="stats-bar">
        {STATS.map((s) => (
          <div key={s.label} className="stats-bar__item">
            <span className="stats-bar__value">{s.value}</span>
            <span className="stats-bar__label">{s.label}</span>
          </div>
        ))}
      </section>

      <footer className="landing-footer">
        <div className="landing-footer__logo">HOSTILERZ</div>
        <p className="landing-footer__text">© 2025 HOSTILERZ · KRMU University · Built with ❤️</p>
        <button onClick={() => navigate('/login')} className="landing-nav__cta">
          Sign In →
        </button>
      </footer>
    </div>
  );
}
