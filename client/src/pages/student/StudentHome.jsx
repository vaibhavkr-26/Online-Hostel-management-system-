// src/pages/student/StudentHome.jsx
import React, { useEffect, useState } from 'react';
import { Home, FileText, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import { asMealItems } from '../../utils/dataShape';

export function StudentHome() {
  const { data, loading, error } = useFetch('/student/dashboard');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const dashboard = data?.data || data || {};

  // Ensure todayMenu exists with proper fallbacks
  const todayMenu = dashboard.todayMenu || {};

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="stat-card" count={3} />
        <LoadingSkeleton variant="card" count={2} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Stat Cards */}
      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-label">Room Number</span>
          <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>
            {dashboard.roomNumber || dashboard.room?.room_number || 'Not Assigned'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Passes</span>
          <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>
            {dashboard.activePasses || dashboard.stats?.pending_gate_passes || 0}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending Issues</span>
          <span className="stat-value" style={{ color: 'var(--accent-amber)' }}>
            {dashboard.pendingIssues || dashboard.stats?.open_complaints || 0}
          </span>
        </div>
      </div>

      {/* Quick Status */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Quick Status</span>
        </div>
        <div className="status-rows">
          <div className="status-row">
            <span className="status-row__label">Room</span>
            <span className="status-row__value">{dashboard.roomNumber || dashboard.room?.room_number || 'Not Assigned'}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Semester Fee</span>
            <Badge variant={dashboard.feeStatus === 'paid' ? 'success' : 'danger'}>
              {dashboard.feeStatus === 'paid' ? 'Paid' : 'Unpaid'}
            </Badge>
          </div>
          <div className="status-row">
            <span className="status-row__label">Active Complaint</span>
            <Badge variant={dashboard.activeComplaint ? 'warning' : 'neutral'}>
              {dashboard.activeComplaint ? 'Yes' : 'None'}
            </Badge>
          </div>
          <div className="status-row">
            <span className="status-row__label">Gate Pass</span>
            <Badge variant={dashboard.gatePassStatus === 'approved' ? 'success' : 'info'}>
              {dashboard.gatePassStatus || 'None'}
            </Badge>
          </div>
          <div className="status-row">
            <span className="status-row__label">Mess Plan</span>
            <span className="status-row__value">{dashboard.messPlan || 'Not Enrolled'}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Wi-Fi</span>
            <Badge variant={dashboard.wifiStatus === 'connected' ? 'success' : 'danger'}>
              {dashboard.wifiStatus === 'connected' ? (
                <><Wifi size={12} /> Connected</>
              ) : (
                <><WifiOff size={12} /> Disconnected</>
              )}
            </Badge>
          </div>
        </div>
      </div>

      {/* Today's Mess Menu */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Today's Mess Menu</span>
          <span className="section-card__date">
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
        </div>
        <div className="mess-menu-preview">
          <div className="meal-row">
            <span className="meal-label">🌅 Breakfast</span>
            <div className="meal-items">
              {asMealItems(todayMenu.breakfast).map((item, i) => (
                <span key={i} className="food-pill food-pill--amber">{item}</span>
              ))}
            </div>
          </div>
          <div className="meal-row">
            <span className="meal-label">☀️ Lunch</span>
            <div className="meal-items">
              {asMealItems(todayMenu.lunch).map((item, i) => (
                <span key={i} className="food-pill food-pill--emerald">{item}</span>
              ))}
            </div>
          </div>
          <div className="meal-row">
            <span className="meal-label">🌙 Dinner</span>
            <div className="meal-items">
              {asMealItems(todayMenu.dinner).map((item, i) => (
                <span key={i} className="food-pill food-pill--violet">{item}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentHome;
