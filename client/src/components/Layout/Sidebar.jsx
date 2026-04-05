// src/components/Layout/Sidebar.jsx
import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  Home, Bed, CreditCard, AlertCircle, LogOut,
  FileText, Bell, User, Menu, X, Users, Calendar,
  Settings, BarChart3, Building2, Utensils
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const studentNav = [
  { path: '/student', icon: Home, label: 'Home', exact: true },
  { path: '/student/room', icon: Bed, label: 'Room' },
  { path: '/student/fees', icon: CreditCard, label: 'Fees' },
  { path: '/student/issues', icon: AlertCircle, label: 'Issues' },
  { path: '/student/gatepass', icon: FileText, label: 'Gate Pass' },
  { path: '/student/mess', icon: Utensils, label: 'Mess' },
  { path: '/student/notices', icon: Bell, label: 'Notices' },
  { path: '/student/profile', icon: User, label: 'Profile' },
];

const adminNav = [
  { path: '/admin', icon: Home, label: 'Dashboard', exact: true },
  { path: '/admin/students', icon: Users, label: 'Students' },
  { path: '/admin/rooms', icon: Building2, label: 'Rooms' },
  { path: '/admin/fees', icon: CreditCard, label: 'Fees' },
  { path: '/admin/issues', icon: AlertCircle, label: 'Issues' },
  { path: '/admin/gatepasses', icon: FileText, label: 'Gate Passes' },
  { path: '/admin/mess', icon: Utensils, label: 'Mess Menu' },
  { path: '/admin/notices', icon: Bell, label: 'Notices' },
  { path: '/admin/wardens', icon: Users, label: 'Wardens' },
  { path: '/admin/reports', icon: BarChart3, label: 'Reports' },
  { path: '/admin/settings', icon: Settings, label: 'Settings' },
];

const wardenNav = [
  { path: '/warden', icon: Home, label: 'Dashboard', exact: true },
  { path: '/warden/students', icon: Users, label: 'My Students' },
  { path: '/warden/attendance', icon: Calendar, label: 'Attendance' },
  { path: '/warden/issues', icon: AlertCircle, label: 'Issues' },
  { path: '/warden/gatepasses', icon: FileText, label: 'Gate Passes' },
  { path: '/warden/notices', icon: Bell, label: 'Notices' },
  { path: '/warden/mess', icon: Utensils, label: 'Mess' },
  { path: '/warden/profile', icon: User, label: 'Profile' },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user?.role === 'admin' 
    ? adminNav 
    : user?.role === 'warden' 
      ? wardenNav 
      : studentNav;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleColors = {
    student: 'var(--accent-primary)',
    admin: 'var(--accent-rose)',
    warden: 'var(--accent-emerald)',
  };

  return (
    <>
      {/* Mobile hamburger */}
      <button 
        className="sidebar-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setMobileOpen(false)} 
        />
      )}

      <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${mobileOpen ? 'sidebar--open' : ''}`}>
        {/* Logo */}
        <div className="sidebar__logo">
          <span className="sidebar__logo-text">HOSTILERZ</span>
        </div>

        {/* Navigation */}
        <nav className="sidebar__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={({ isActive }) => 
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
              }
              onClick={() => setMobileOpen(false)}
            >
              <item.icon size={20} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="sidebar__footer">
          <div className="sidebar__user">
            <div 
              className="sidebar__avatar"
              style={{ background: roleColors[user?.role] || 'var(--accent-primary)' }}
            >
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            {!collapsed && (
              <div className="sidebar__user-info">
                <span className="sidebar__user-name">{user?.name || 'User'}</span>
                <span className="sidebar__user-role">{user?.role || 'Student'}</span>
              </div>
            )}
          </div>
          <button className="sidebar__logout" onClick={handleLogout}>
            <LogOut size={20} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
