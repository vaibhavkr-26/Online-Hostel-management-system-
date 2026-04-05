// src/pages/admin/AdminIssues.jsx
import React, { useMemo, useState } from 'react';
import { Eye, MessageSquare, UserCheck } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, DataTable, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

const normalizeStatus = (value = '') => {
  const raw = String(value || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  if (raw === 'inprogress') return 'in_progress';
  return raw;
};

const normalizePriority = (value = '') => String(value || '').toLowerCase();
const normalizeCategory = (value = '') => String(value || '').toLowerCase();
const formatDateTime = (value) => {
  if (!value) return 'N/A';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleString();
};

export function AdminIssues() {
  const { data, loading, refetch } = useFetch('/admin/issues');
  const { data: wardensResponse } = useFetch('/admin/wardens', { showToastOnError: false });
  const [showModal, setShowModal] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [filters, setFilters] = useState({ status: '', priority: '', category: '' });
  const [updateData, setUpdateData] = useState({ status: '', response: '', assignTo: '' });
  const [submitting, setSubmitting] = useState(false);

  const rawIssues = asArray(data?.issues, data?.data, data);
  const wardens = asArray(wardensResponse?.wardens, wardensResponse?.data, wardensResponse);
  const issues = useMemo(
    () =>
      rawIssues.map((issue) => {
        const createdDate = issue.date || issue.createdAt || issue.created_at || issue.updatedAt || null;
        return {
          ...issue,
          student:
            issue.student ||
            issue.student_name ||
            issue.student_id?.name ||
            issue.student_id?.roll_no ||
            'Unknown',
          room:
            issue.room ||
            issue.room_number ||
            issue.student_id?.room_id?.room_number ||
            'N/A',
          title:
            issue.title ||
            issue.subject ||
            issue.description ||
            'Untitled issue',
          status: normalizeStatus(issue.status),
          priority: normalizePriority(issue.priority || 'medium'),
          category: normalizeCategory(issue.category || 'other'),
          assignedToId: issue.assigned_to?._id || issue.assigned_to || '',
          resolvedBy: issue.resolved_by?.name || issue.resolvedBy || '',
          response: issue.response || '',
          date: createdDate,
        };
      }),
    [rawIssues]
  );
  const filteredIssues = issues.filter((issue) => {
    return (!filters.status || issue.status === filters.status)
      && (!filters.priority || issue.priority === normalizePriority(filters.priority))
      && (!filters.category || issue.category === normalizeCategory(filters.category));
  });

  const priorityVariant = {
    high: 'danger',
    medium: 'warning',
    low: 'success',
  };

  const statusVariant = {
    pending: 'warning',
    in_progress: 'info',
    resolved: 'success',
    rejected: 'danger',
    closed: 'neutral',
  };

  const columns = [
    { key: 'student', label: 'Student', sortable: true },
    { key: 'room', label: 'Room', sortable: true },
    { key: 'title', label: 'Title', sortable: true },
    { key: 'category', label: 'Category' },
    {
      key: 'priority',
      label: 'Priority',
      render: (priority) => <Badge variant={priorityVariant[priority] || 'neutral'}>{priority || 'n/a'}</Badge>
    },
    {
      key: 'status',
      label: 'Status',
      render: (status) => <Badge variant={statusVariant[status] || 'neutral'}>{status || 'unknown'}</Badge>
    },
    {
      key: 'date',
      label: 'Date',
      render: (date) => formatDateTime(date),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, issue) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => handleView(issue)} title="View">
            <Eye size={16} />
          </button>
          {issue.status !== 'resolved' && issue.status !== 'closed' && (
            <>
              <button className="btn-icon" onClick={() => handleUpdateClick(issue)} title="Update Status">
                <MessageSquare size={16} />
              </button>
              <button className="btn-icon" onClick={() => handleAssign(issue)} title="Assign">
                <UserCheck size={16} />
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  const handleView = (issue) => {
    setSelectedIssue(issue);
    setUpdateData({
      status: normalizeStatus(issue.status),
      response: issue.response || '',
      assignTo: issue.assignedToId || '',
    });
    setShowModal(true);
  };

  const handleUpdateClick = (issue) => {
    setSelectedIssue(issue);
    setUpdateData({
      status: normalizeStatus(issue.status),
      response: issue.response || '',
      assignTo: issue.assignedToId || '',
    });
    setShowModal(true);
  };

  const handleAssign = (issue) => {
    setSelectedIssue(issue);
    setUpdateData({
      status: normalizeStatus(issue.status),
      response: issue.response || '',
      assignTo: issue.assignedToId || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        status: normalizeStatus(updateData.status),
        response: updateData.response,
        assignedTo: updateData.assignTo || undefined,
      };

      await api.put(`/admin/issues/${selectedIssue._id}`, payload);
      await refetch();
      toast.success('Issue updated successfully');
      setShowModal(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update issue');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={1} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Issue Management</h2>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filters-row">
          <select value={filters.status} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
          <select value={filters.priority} onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value }))}>
            <option value="">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select value={filters.category} onChange={(e) => setFilters(f => ({ ...f, category: e.target.value }))}>
            <option value="">All Categories</option>
            <option value="Electrical">Electrical</option>
            <option value="Plumbing">Plumbing</option>
            <option value="Internet">Internet</option>
            <option value="Furniture">Furniture</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="section-card">
        <DataTable columns={columns} data={filteredIssues} emptyMessage="No issues found" />
      </div>

      {/* Update Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Update Issue">
        {selectedIssue && (
          <form className="modal-form" onSubmit={handleSubmit}>
            <div className="issue-preview">
              <h4>{selectedIssue.title}</h4>
              <div className="issue-meta">
                <span>{selectedIssue.student} · {selectedIssue.room}</span>
                <Badge variant={priorityVariant[selectedIssue.priority] || 'neutral'}>{selectedIssue.priority || 'n/a'}</Badge>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              {(selectedIssue.status === 'resolved' || selectedIssue.status === 'closed') ? (
                <input value={selectedIssue.status} readOnly />
              ) : (
                <select
                  value={updateData.status}
                  onChange={(e) => setUpdateData(d => ({ ...d, status: e.target.value }))}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                  <option value="closed">Closed</option>
                </select>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Response</label>
              <textarea
                placeholder="Add a response..."
                value={updateData.response}
                onChange={(e) => setUpdateData(d => ({ ...d, response: e.target.value }))}
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Assign To Warden</label>
              {(selectedIssue.status === 'resolved' || selectedIssue.status === 'closed') ? (
                <input
                  value={
                    wardens.find((warden) => String(warden._id) === String(updateData.assignTo))?.name
                    || 'Not Assigned'
                  }
                  readOnly
                />
              ) : (
                <select
                  value={updateData.assignTo}
                  onChange={(e) => setUpdateData(d => ({ ...d, assignTo: e.target.value }))}
                >
                  <option value="">Select Warden</option>
                  {wardens.map((warden) => (
                    <option key={warden._id} value={warden._id}>
                      {warden.name}{warden.block ? ` (Block ${warden.block})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Resolved By</label>
              <input
                value={selectedIssue.resolvedBy || 'Not resolved yet'}
                readOnly
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              {(selectedIssue.status !== 'resolved' && selectedIssue.status !== 'closed') && (
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Issue'}
                </button>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default AdminIssues;
