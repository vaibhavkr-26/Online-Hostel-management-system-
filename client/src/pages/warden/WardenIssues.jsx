// src/pages/warden/WardenIssues.jsx
import React, { useState } from 'react';
import { CheckCircle, MessageSquare } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, EmptyState, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

const normalizeStatus = (value = '') => {
  const raw = String(value || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  if (raw === 'inprogress') return 'in_progress';
  return raw;
};

const formatDateTime = (value) => {
  if (!value) return 'N/A';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleString();
};

export function WardenIssues() {
  const { data, loading, refetch } = useFetch('/warden/issues');
  const [filter, setFilter] = useState('pending');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [response, setResponse] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const issues = asArray(data?.issues, data?.data, data).map((issue) => ({
    ...issue,
    status: normalizeStatus(issue.status),
  }));

  const filteredIssues = issues.filter((issue) => filter === 'all' || issue.status === filter);

  const priorityColors = {
    high: 'var(--accent-rose)',
    medium: 'var(--accent-amber)',
    low: 'var(--accent-emerald)',
  };

  const statusVariant = {
    pending: 'warning',
    in_progress: 'info',
    resolved: 'success',
  };

  const handleStatusChange = async (issueId, newStatus) => {
    try {
      await api.patch(`/warden/issues/${issueId}/status`, { status: newStatus });
      toast.success(`Issue marked as ${newStatus.replace('_', ' ')}`);
      refetch();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleResponse = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.patch(`/warden/issues/${selectedIssue._id}/response`, { response });
      toast.success('Response submitted');
      setShowModal(false);
      setResponse('');
      refetch();
    } catch (error) {
      toast.error('Failed to submit response');
    } finally {
      setSubmitting(false);
    }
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
        <h2 className="page-title">Issues</h2>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filter-tabs">
          {['pending', 'in_progress', 'resolved', 'all'].map((f) => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? 'filter-tab--active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1).replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Issues List */}
      {filteredIssues.length === 0 ? (
        <EmptyState
          title="No issues"
          description={`No ${filter} issues found.`}
        />
      ) : (
        <div className="issues-list list-scroll">
          {filteredIssues.map((issue) => (
            <div
              key={issue._id}
              className="issue-card issue-card--warden"
              style={{ borderLeftColor: priorityColors[issue.priority] }}
            >
              <div className="issue-card__header">
                <h3 className="issue-card__title">{issue.title}</h3>
                <Badge variant={statusVariant[issue.status] || 'neutral'}>
                  {String(issue.status || 'unknown').replace('_', ' ')}
                </Badge>
              </div>
              <div className="issue-card__meta">
                <span>{issue.student}</span>
                <span>•</span>
                <span>{issue.room}</span>
                <span>•</span>
                <span>{issue.category}</span>
              </div>
              <p className="issue-card__description">{issue.description}</p>
              <div className="issue-card__footer">
                <div className="issue-card__date">
                  <span>{formatDateTime(issue.createdAt || issue.created_at)}</span>
                </div>
                <div className="issue-card__actions issue-card__actions--warden">
                  {issue.status === 'pending' && (
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => handleStatusChange(issue._id, 'in_progress')}
                    >
                      Mark In Progress
                    </button>
                  )}
                  {(issue.status === 'pending' || issue.status === 'in_progress') && (
                    <button
                      className="btn-primary btn-sm"
                      onClick={() => handleStatusChange(issue._id, 'resolved')}
                    >
                      <CheckCircle size={14} />
                      <span>Mark Resolved</span>
                    </button>
                  )}
                  <button
                    className="btn-icon"
                    onClick={() => { setSelectedIssue(issue); setShowModal(true); }}
                    title="Add Response"
                  >
                    <MessageSquare size={16} />
                  </button>
                </div>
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

      {/* Response Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Response">
        {selectedIssue && (
          <form className="modal-form" onSubmit={handleResponse}>
            <div className="issue-preview">
              <h4>{selectedIssue.title}</h4>
              <p>{selectedIssue.description}</p>
            </div>
            <div className="form-group">
              <label className="form-label">Response</label>
              <textarea
                placeholder="Enter your response..."
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                rows={4}
                required
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Response'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default WardenIssues;
