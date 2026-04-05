// src/pages/warden/WardenNotices.jsx
import React, { useState } from 'react';
import { Send, Pin } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { asArray } from '../../utils/dataShape';

dayjs.extend(relativeTime);

export function WardenNotices() {
  const { data, loading, refetch } = useFetch('/notices');
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    pinned: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const notices = asArray(data?.notices, data?.data, data);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/notices', { ...formData, scope: 'block' });
      toast.success('Notice posted successfully');
      setFormData({ title: '', body: '', pinned: false });
      refetch();
    } catch (error) {
      toast.error('Failed to post notice');
    } finally {
      setSubmitting(false);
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
      {/* Post Notice */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Post Notice to Block</span>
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
          <div className="form-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="pinned"
                checked={formData.pinned}
                onChange={handleChange}
              />
              <span><Pin size={14} /> Pin this notice</span>
            </label>
            <button type="submit" className="btn-primary" disabled={submitting}>
              <Send size={16} />
              <span>{submitting ? 'Posting...' : 'Post Notice'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Notices List */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">All Notices</span>
        </div>
        <div className="notices-list list-scroll">
          {notices.map((notice) => (
            <div key={notice._id} className={`notice-item ${notice.pinned ? 'notice-item--pinned' : ''}`}>
              <div className="notice-item__header">
                <h3 className="notice-item__title">{notice.title}</h3>
                {notice.pinned && <Badge variant="info"><Pin size={10} /> Pinned</Badge>}
              </div>
              <p className="notice-item__body">{notice.body}</p>
              <div className="notice-item__footer">
                <span className="notice-item__author">{notice.author}</span>
                <span className="notice-item__date">{dayjs(notice.createdAt).fromNow()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default WardenNotices;
