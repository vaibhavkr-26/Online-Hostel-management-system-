// src/pages/admin/AdminNotices.jsx
import React, { useState } from 'react';
import { Send, Pin, Trash2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton, ConfirmDialog } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { asArray } from '../../utils/dataShape';

dayjs.extend(relativeTime);

export function AdminNotices() {
  const { data, loading, refetch } = useFetch('/notices');
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    targetRole: 'all',
    pinned: false,
    expiryDate: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const notices = asArray(data?.notices, data?.data, data);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/notices', {
        title: formData.title,
        message: formData.body,
        body: formData.body,
        target_role: formData.targetRole,
        targetRole: formData.targetRole,
        pinned: formData.pinned,
        expiresAt: formData.expiryDate || null,
      });
      toast.success('Notice posted successfully');
      setFormData({ title: '', body: '', targetRole: 'all', pinned: false, expiryDate: '' });
      refetch();
    } catch (error) {
      toast.error('Failed to post notice');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/notices/${selectedNotice._id}`);
      toast.success('Notice deleted');
      setShowDeleteDialog(false);
      refetch();
    } catch (error) {
      toast.error('Failed to delete notice');
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={3} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Post Notice Form */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Post New Notice</span>
        </div>
        <form className="notice-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Notice title"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Body *</label>
            <textarea
              name="body"
              value={formData.body}
              onChange={handleChange}
              placeholder="Notice content..."
              rows={4}
              required
            />
          </div>
          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Target Audience</label>
              <select name="targetRole" value={formData.targetRole} onChange={handleChange}>
                <option value="all">All</option>
                <option value="student">Students Only</option>
                <option value="warden">Wardens Only</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Expiry Date (Optional)</label>
              <input
                type="date"
                name="expiryDate"
                value={formData.expiryDate}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="checkbox-label checkbox-inline">
                <input
                  type="checkbox"
                  name="pinned"
                  checked={formData.pinned}
                  onChange={handleChange}
                />
                <span><Pin size={14} /> Pin this notice</span>
              </label>
            </div>
          </div>
          <button type="submit" className="btn-primary" disabled={submitting}>
            <Send size={16} />
            <span>{submitting ? 'Posting...' : 'Post Notice'}</span>
          </button>
        </form>
      </div>

      {/* Notices List */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">All Notices</span>
        </div>
        <div className="notices-list list-scroll">
          {notices.map((notice) => (
            <div key={notice._id} className={`notice-admin-item ${notice.pinned ? 'notice-admin-item--pinned' : ''}`}>
              <div className="notice-admin-header">
                <h3>{notice.title}</h3>
                <div className="notice-admin-badges">
                  {notice.pinned && <Badge variant="info"><Pin size={10} /> Pinned</Badge>}
                  <Badge variant="neutral">{notice.target_role || notice.target || 'all'}</Badge>
                </div>
              </div>
              <p className="notice-admin-body">{notice.body || notice.message}</p>
              <div className="notice-admin-footer">
                <span className="notice-admin-date">{dayjs(notice.createdAt).fromNow()}</span>
                <button
                  className="btn-icon btn-icon--danger"
                  onClick={() => { setSelectedNotice(notice); setShowDeleteDialog(true); }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Notice"
        message="Are you sure you want to delete this notice?"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
        danger
      />
    </div>
  );
}

export default AdminNotices;
