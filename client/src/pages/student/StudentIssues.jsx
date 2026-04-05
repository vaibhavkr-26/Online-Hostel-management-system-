// src/pages/student/StudentIssues.jsx
import React, { useState } from 'react';
import { Plus, AlertCircle, CheckCircle, Image as ImageIcon } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, EmptyState, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const formatDateTime = (value) => {
  if (!value) return 'N/A';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleString();
};

const categories = ['Electrical', 'Plumbing', 'Furniture', 'Internet', 'Cleanliness', 'Other'];
const priorities = ['low', 'medium', 'high'];

export function StudentIssues() {
  const { data, loading, refetch } = useFetch('/student/complaints');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Electrical',
    priority: 'medium',
    description: '',
    image: null,
  });
  const [submitting, setSubmitting] = useState(false);

  const issues = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.issues)
      ? data.issues
      : Array.isArray(data)
        ? data
        : [];

  const priorityColors = {
    high: 'var(--accent-rose)',
    medium: 'var(--accent-amber)',
    low: 'var(--accent-emerald)',
  };

  const statusVariant = {
    pending: 'warning',
    'in-progress': 'info',
    in_progress: 'info',
    resolved: 'success',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const submitData = new FormData();
      // Backend expects `subject`; keep `title` too for compatibility.
      submitData.append('subject', formData.title);
      submitData.append('title', formData.title);
      submitData.append('category', formData.category.toLowerCase());
      submitData.append('priority', formData.priority);
      submitData.append('description', formData.description);
      if (formData.image) {
        submitData.append('attachment', formData.image);
      }

      await api.post('/student/complaints', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Complaint submitted successfully');
      setShowModal(false);
      setFormData({ title: '', category: 'Electrical', priority: 'medium', description: '', image: null });
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">My Complaints</h2>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          <span>New Complaint</span>
        </button>
      </div>

      {/* Issues List */}
      {issues.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="No complaints"
          description="You haven't raised any complaints yet."
          actionLabel="Raise Complaint"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <div className="issues-list list-scroll">
          {issues.map((issue) => (
            <div
              key={issue._id}
              className="issue-card"
              style={{ borderLeftColor: priorityColors[issue.priority] }}
            >
              <div className="issue-card__header">
                <h3 className="issue-card__title">{issue.title || issue.subject || 'Untitled complaint'}</h3>
                <Badge variant={statusVariant[issue.status] || 'neutral'}>{issue.status}</Badge>
              </div>
              <div className="issue-card__meta">
                <span className="issue-card__category">{issue.category}</span>
                <span className="issue-card__date">
                  {formatDateTime(issue.createdAt || issue.created_at)}
                </span>
              </div>
              <p className="issue-card__description">{issue.description}</p>
              <div className="issue-card__footer">
                <Badge variant={issue.priority === 'high' ? 'danger' : issue.priority === 'medium' ? 'warning' : 'success'}>
                  {issue.priority} priority
                </Badge>
              </div>
              {issue.response && (
                <div className="issue-card__response">
                  <span className="response-label">Response:</span>
                  <p>{issue.response}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New Complaint Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Complaint">
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              type="text"
              name="title"
              placeholder="Brief title for your complaint"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select name="category" value={formData.category} onChange={handleChange}>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select name="priority" value={formData.priority} onChange={handleChange}>
                {priorities.map(p => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea
              name="description"
              placeholder="Describe your issue in detail..."
              value={formData.description}
              onChange={handleChange}
              rows={4}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Attach Image (Optional)</label>
            <div className="file-upload">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFormData(prev => ({ ...prev, image: e.target.files[0] }))}
              />
              <div className="file-upload-placeholder">
                <ImageIcon size={24} />
                <span>Click to upload image</span>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default StudentIssues;
