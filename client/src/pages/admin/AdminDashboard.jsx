// src/pages/admin/AdminDashboard.jsx
import React, { useState } from 'react';
import { Users, Building2, AlertCircle, CreditCard, Plus, FileText, Bell, DollarSign } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton, Modal } from '../../components/shared';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { asArray } from '../../utils/dataShape';

dayjs.extend(relativeTime);

const COLORS = ['#6366F1', '#8B5CF6', '#06B6D4', '#10B981'];

export function AdminDashboard() {
  const { data, loading } = useFetch('/admin/dashboard');
  const navigate = useNavigate();
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [studentForm, setStudentForm] = useState({
    name: '', email: '', contact: '', roll_no: '', course: '', year: 1, room_id: ''
  });
  const [roomForm, setRoomForm] = useState({
    student_id: '', room_id: ''
  });
  const [noticeForm, setNoticeForm] = useState({
    title: '', body: '', priority: 'medium', target_role: 'all'
  });
  const [feeForm, setFeeForm] = useState({
    student_id: '', amount: '', description: '', due_date: ''
  });

  const dashboard = {
    ...(data || {}),
    roomDistribution: asArray(data?.roomDistribution),
    recentActivity: asArray(data?.recentActivity),
    monthlyFees: asArray(data?.monthlyFees),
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
            <span className="stat-label">Total Students</span>
            <span className="stat-value">{dashboard.totalStudents}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ background: 'var(--accent-cyan-soft)' }}>
            <Building2 size={24} color="var(--accent-cyan)" />
          </div>
          <div className="stat-card__content">
            <span className="stat-label">Rooms Occupied</span>
            <span className="stat-value">{dashboard.roomsOccupied}/{dashboard.totalRooms}</span>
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
          <div className="stat-card__icon" style={{ background: 'var(--accent-emerald-soft)' }}>
            <CreditCard size={24} color="var(--accent-emerald)" />
          </div>
          <div className="stat-card__content">
            <span className="stat-label">Fees Collected</span>
            <span className="stat-value">₹{((dashboard.feesCollected || 0) / 100000).toFixed(1)}L</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="charts-row">
        {/* Monthly Fee Collection */}
        <div className="section-card chart-card">
          <div className="section-card__header">
            <span className="section-card__title">Monthly Fee Collection</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={dashboard.monthlyFees}>
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: '#1A2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                  labelStyle={{ color: '#F1F5F9' }}
                  formatter={(value) => [`₹${value.toLocaleString()}`, 'Amount']}
                />
                <Bar dataKey="amount" fill="#6366F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Room Distribution */}
        <div className="section-card chart-card">
          <div className="section-card__header">
            <span className="section-card__title">Room Type Distribution</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={dashboard.roomDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {dashboard.roomDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1A2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="chart-legend">
              {dashboard.roomDistribution.map((item, index) => (
                <div key={item.name} className="legend-item">
                  <span className="legend-color" style={{ background: COLORS[index] }} />
                  <span>{item.name}: {item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Recent Activity</span>
        </div>
        <div className="activity-list">
          {dashboard.recentActivity.map((activity) => (
            <div key={activity.id} className="activity-item">
              <div className="activity-avatar">
                {activity.type === 'student' && <Users size={16} />}
                {activity.type === 'fee' && <DollarSign size={16} />}
                {activity.type === 'issue' && <AlertCircle size={16} />}
                {activity.type === 'pass' && <FileText size={16} />}
              </div>
              <div className="activity-content">
                <span className="activity-message">{activity.message}</span>
                <span className="activity-time">{activity.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Quick Actions</span>
        </div>
        <div className="quick-actions">
          <button className="quick-action-btn" onClick={() => setShowStudentModal(true)}>
            <Users size={20} />
            <span>Add Student</span>
          </button>
          <button className="quick-action-btn" onClick={() => setShowRoomModal(true)}>
            <Building2 size={20} />
            <span>Allot Room</span>
          </button>
          <button className="quick-action-btn" onClick={() => setShowNoticeModal(true)}>
            <Bell size={20} />
            <span>Post Notice</span>
          </button>
          <button className="quick-action-btn" onClick={() => navigate('/admin/fees')}>
            <CreditCard size={20} />
            <span>Manage Fees</span>
          </button>
        </div>
      </div>

      {/* Add Student Modal */}
      <Modal show={showStudentModal} onClose={() => setShowStudentModal(false)} title="Add New Student">
        <form onSubmit={handleAddStudent} className="form">
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              className="form-control"
              value={studentForm.name}
              onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                className="form-control"
                value={studentForm.email}
                onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Contact *</label>
              <input
                type="tel"
                className="form-control"
                value={studentForm.contact}
                onChange={(e) => setStudentForm({ ...studentForm, contact: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Roll Number *</label>
              <input
                type="text"
                className="form-control"
                value={studentForm.roll_no}
                onChange={(e) => setStudentForm({ ...studentForm, roll_no: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Course *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. B.Tech CSE"
                value={studentForm.course}
                onChange={(e) => setStudentForm({ ...studentForm, course: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>Year *</label>
            <select
              className="form-control"
              value={studentForm.year}
              onChange={(e) => setStudentForm({ ...studentForm, year: parseInt(e.target.value) })}
              required
            >
              <option value={1}>1st Year</option>
              <option value={2}>2nd Year</option>
              <option value={3}>3rd Year</option>
              <option value={4}>4th Year</option>
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn--secondary" onClick={() => setShowStudentModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Allot Room Modal */}
      <Modal show={showRoomModal} onClose={() => setShowRoomModal(false)} title="Allot Room to Student">
        <form onSubmit={handleAllotRoom} className="form">
          <div className="form-group">
            <label>Student ID *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Enter student ID or roll number"
              value={roomForm.student_id}
              onChange={(e) => setRoomForm({ ...roomForm, student_id: e.target.value })}
              required
            />
            <small className="form-hint">Tip: Go to Students page to see student IDs</small>
          </div>
          <div className="form-group">
            <label>Room ID *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Enter room ID"
              value={roomForm.room_id}
              onChange={(e) => setRoomForm({ ...roomForm, room_id: e.target.value })}
              required
            />
            <small className="form-hint">Tip: Go to Rooms page to see available rooms</small>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn--secondary" onClick={() => setShowRoomModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? 'Allotting...' : 'Allot Room'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Post Notice Modal */}
      <Modal show={showNoticeModal} onClose={() => setShowNoticeModal(false)} title="Post New Notice">
        <form onSubmit={handlePostNotice} className="form">
          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              className="form-control"
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Message *</label>
            <textarea
              className="form-control"
              rows={5}
              value={noticeForm.body}
              onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Priority *</label>
              <select
                className="form-control"
                value={noticeForm.priority}
                onChange={(e) => setNoticeForm({ ...noticeForm, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="form-group">
              <label>Target Audience *</label>
              <select
                className="form-control"
                value={noticeForm.target_role}
                onChange={(e) => setNoticeForm({ ...noticeForm, target_role: e.target.value })}
              >
                <option value="all">Everyone</option>
                <option value="student">Students Only</option>
                <option value="warden">Wardens Only</option>
              </select>
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn--secondary" onClick={() => setShowNoticeModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Notice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );

  // Handler functions
  async function handleAddStudent(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/students', studentForm);
      toast.success('Student added successfully');
      setShowStudentModal(false);
      setStudentForm({ name: '', email: '', contact: '', roll_no: '', course: '', year: 1, room_id: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add student');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAllotRoom(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/admin/students/${roomForm.student_id}`, { room_id: roomForm.room_id });
      toast.success('Room allotted successfully');
      setShowRoomModal(false);
      setRoomForm({ student_id: '', room_id: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to allot room');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePostNotice(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/notices', noticeForm);
      toast.success('Notice posted successfully');
      setShowNoticeModal(false);
      setNoticeForm({ title: '', body: '', priority: 'medium', target_role: 'all' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to post notice');
    } finally {
      setSubmitting(false);
    }
  }
}

export default AdminDashboard;
