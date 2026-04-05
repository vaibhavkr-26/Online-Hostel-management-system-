// src/components/Layout/Topbar.jsx
import React, { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLocation, useNavigate } from 'react-router-dom';

const pageTitles = {
  '/student': 'Home',
  '/student/room': 'My Room',
  '/student/fees': 'Fee Details',
  '/student/issues': 'My Complaints',
  '/student/gatepass': 'Gate Passes',
  '/student/mess': 'Mess Menu',
  '/student/notices': 'Notices',
  '/student/profile': 'Profile',
  '/admin': 'Dashboard',
  '/admin/students': 'Students',
  '/admin/rooms': 'Rooms',
  '/admin/fees': 'Fees',
  '/admin/issues': 'Issues',
  '/admin/mess': 'Mess Menu',
  '/admin/notices': 'Notices',
  '/admin/wardens': 'Wardens',
  '/admin/reports': 'Reports',
  '/admin/settings': 'Settings',
  '/warden': 'Dashboard',
  '/warden/students': 'My Students',
  '/warden/attendance': 'Attendance',
  '/warden/issues': 'Issues',
  '/warden/gatepasses': 'Gate Passes',
  '/warden/notices': 'Notices',
  '/warden/mess': 'Mess',
  '/warden/profile': 'Profile',
};

export function Topbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pageTitle = pageTitles[location.pathname] || 'Dashboard';

  const roleColors = {
    student: 'var(--accent-primary)',
    admin: 'var(--accent-rose)',
    warden: 'var(--accent-emerald)',
  };

  return (
    <header className="topbar">
      <h1 className="topbar__title">{pageTitle}</h1>

      <div className="topbar__right">
        {/* Sync status */}
        <div className="topbar__sync">
          <span className="topbar__sync-dot" />
          <span>21s ago</span>
        </div>

        {/* Clock */}
        <div className="topbar__clock">
          {`${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`}
        </div>

        {/* User menu */}
        <div className="topbar__user">
          <button 
            className="topbar__user-btn"
            onClick={() => setShowMenu(!showMenu)}
          >
            <div 
              className="topbar__avatar"
              style={{ background: roleColors[user?.role] || 'var(--accent-primary)' }}
            >
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <ChevronDown size={16} />
          </button>

          {showMenu && (
            <div className="topbar__menu">
              <button onClick={() => { navigate(`/${user?.role}/profile`); setShowMenu(false); }}>
                Profile
              </button>
              <button onClick={() => { logout(); navigate('/login'); }}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
