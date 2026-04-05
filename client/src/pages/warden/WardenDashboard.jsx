// src/pages/warden/WardenDashboard.jsx
import React from 'react';
import { Users, AlertCircle, FileText, Building2, Clock } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import { asArray, formatDate } from '../../utils/dataShape';

export function WardenDashboard() {
  const { data, loading } = useFetch('/warden/dashboard');

  const dashboard = data?.data || data || {};
  const outStudents = asArray(dashboard.outStudents);
  const pendingIssuesList = asArray(dashboard.pendingIssuesList);

  const priorityColors = {
    high: 'var(--accent-rose)',
    medium: 'var(--accent-amber)',
    low: 'var(--accent-emerald)',
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="stat-card" count={4} />
        <LoadingSkeleton variant="card" count={2} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Stat Cards */}
      <div className="stat-row stat-row--4">
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'var(--accent-primary-soft)' }}>
            <Users size={24} color="var(--accent-primary)" />
          </div>
          <div className="stat-card__content">
            <span className="stat-label">My Students</span>
            <span className="stat-value">{dashboard.myStudents}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'var(--accent-amber-soft)' }}>
            <AlertCircle size={24} color="var(--accent-amber)" />
          </div>
          <div className="stat-card__content">
            <span className="stat-label">Pending Issues</span>
            <span className="stat-value">{dashboard.pendingIssues}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'var(--accent-cyan-soft)' }}>
            <FileText size={24} color="var(--accent-cyan)" />
          </div>
          <div className="stat-card__content">
            <span className="stat-label">Today's Passes</span>
            <span className="stat-value">{dashboard.todayPasses}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'var(--accent-emerald-soft)' }}>
            <Building2 size={24} color="var(--accent-emerald)" />
          </div>
          <div className="stat-card__content">
            <span className="stat-label">Block</span>
            <span className="stat-value">{dashboard.block}</span>
          </div>
        </div>
      </div>

      {/* Today's Out Students */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Today's Out Students</span>
          <Badge variant="info">{outStudents.length} students</Badge>
        </div>
        <div className="out-students-list">
          {outStudents.map((student, i) => (
            <div key={i} className="out-student-item">
              <div className="out-student-avatar">{(student.name || '?')[0]}</div>
              <div className="out-student-info">
                <span className="out-student-name">{student.name || 'Unknown'}</span>
                <span className="out-student-room">{student.room || student.room_number || 'N/A'}</span>
              </div>
              <Badge variant="info">{student.type || student.pass_type || 'day'}</Badge>
              <div className="out-student-return">
                <Clock size={14} />
                <span>Returns: {formatDate(student.returnDate || student.return_time)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Issues */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Pending Issues</span>
          <Badge variant="warning">{pendingIssuesList.length} pending</Badge>
        </div>
        <div className="pending-issues-list">
          {pendingIssuesList.slice(0, 5).map((issue) => (
            <div key={issue.id} className="pending-issue-item">
              <div
                className="pending-issue-indicator"
                style={{ background: priorityColors[issue.priority] }}
              />
              <div className="pending-issue-info">
                <span className="pending-issue-title">{issue.title}</span>
                <span className="pending-issue-room">{issue.room}</span>
              </div>
              <button className="btn-secondary btn-sm">Resolve</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default WardenDashboard;
