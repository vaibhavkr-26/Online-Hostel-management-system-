// src/pages/admin/AdminStudentDetail.jsx
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, RefreshCw, User, Mail, Hash, Phone, Building2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton, Modal } from '../../components/shared';
import { asArray, formatDate } from '../../utils/dataShape';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export function AdminStudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, refetch } = useFetch(`/admin/students/${id}`);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    rollNumber: '',
    phone: '',
    course: '',
    year: 1,
    block: '',
    roomNo: '',
  });

  const payload = data?.data || data || {};
  const student = payload.student || payload;
  const feeHistory = asArray(payload.fees, student.feeHistory, student.history);
  const complaints = asArray(payload.complaints, student.complaints);
  const gatePasses = asArray(payload.gatepasses, student.gatePasses);
  const feeStatus = student.feeStatus || student.fee_status || 'unknown';
  const roomLabel = student.room || student.room_id?.room_number || 'N/A';
  const blockLabel = student.block || student.room_id?.block || 'N/A';
  const roomType = student.roomType || student.room_id?.type || 'N/A';

  const openEditModal = () => {
    const safeBlock = (student.block || student.room_id?.block || '').trim();
    const safeRoomNo = student.roomNo || student.room || student.room_id?.room_number || '';

    setFormData({
      name: student.name || '',
      email: student.email || '',
      rollNumber: student.rollNumber || student.roll_no || '',
      phone: student.phone || student.contact || '',
      course: student.course || '',
      year: Number(student.year || 1),
      block: safeBlock === 'N/A' ? '' : safeBlock,
      roomNo: safeRoomNo === 'N/A' ? '' : safeRoomNo,
    });
    setShowEditModal(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: (formData.name || '').trim(),
        email: (formData.email || '').trim(),
        roll_no: (formData.rollNumber || '').trim(),
        contact: (formData.phone || '').trim(),
        course: (formData.course || '').trim(),
        year: Number(formData.year || 1),
        block: (formData.block || '').trim(),
        room_no: (formData.roomNo || '').trim(),
      };

      await api.put(`/admin/students/${id}`, payload);
      toast.success('Student updated successfully');
      setShowEditModal(false);
      await refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    try {
      await api.patch(`/admin/students/${id}/reset-password`);
      toast.success('Password reset to password123');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={4} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Back button */}
      <button className="btn-back" onClick={() => navigate('/admin/students')}>
        <ArrowLeft size={18} />
        <span>Back to Students</span>
      </button>

      {/* Profile Header */}
      <div className="section-card profile-detail-card">
        <div className="profile-detail-header">
          <div className="profile-avatar large">{student.name?.[0] || 'S'}</div>
          <div className="profile-detail-info">
            <h2>{student.name}</h2>
            <div className="profile-badges">
              <Badge variant="info">Student</Badge>
              <Badge variant={feeStatus === 'paid' ? 'success' : 'danger'}>
                Fee {feeStatus}
              </Badge>
            </div>
          </div>
          <div className="profile-detail-actions">
            <button className="btn-secondary" onClick={openEditModal}>
              <Edit2 size={16} />
              <span>Edit</span>
            </button>
            <button className="btn-secondary" onClick={handleResetPassword}>
              <RefreshCw size={16} />
              <span>Reset Password</span>
            </button>
          </div>
        </div>
      </div>

      {/* Personal Info */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Profile Information</span>
        </div>
        <div className="info-grid">
          <div className="info-item">
            <Mail size={16} />
            <div>
              <span className="info-label">Email</span>
              <span className="info-value">{student.email || 'N/A'}</span>
            </div>
          </div>
          <div className="info-item">
            <Hash size={16} />
            <div>
              <span className="info-label">Roll Number</span>
              <span className="info-value">{student.rollNumber || student.roll_no || 'N/A'}</span>
            </div>
          </div>
          <div className="info-item">
            <Phone size={16} />
            <div>
              <span className="info-label">Phone</span>
              <span className="info-value">{student.phone || student.contact || 'N/A'}</span>
            </div>
          </div>
          <div className="info-item">
            <Building2 size={16} />
            <div>
              <span className="info-label">Block</span>
              <span className="info-value">{blockLabel}</span>
            </div>
          </div>
          <div className="info-item">
            <Building2 size={16} />
            <div>
              <span className="info-label">Room</span>
              <span className="info-value">{roomLabel} ({roomType})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fee History */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Fee History</span>
        </div>
        <div className="history-list list-scroll">
          {feeHistory.map((fee, i) => (
            <div key={i} className="history-item">
              <div className="history-info">
                <span className="history-title">{fee.semester || 'N/A'}</span>
                <span className="history-date">{formatDate(fee.date || fee.due_date || fee.payment_date)}</span>
              </div>
              <div className="history-right">
                <span className="history-amount">₹{(fee.amount || 0).toLocaleString()}</span>
                <Badge variant={fee.status === 'paid' ? 'success' : 'danger'}>{fee.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Complaints History */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Complaints History</span>
        </div>
        <div className="history-list list-scroll">
          {complaints.map((complaint, i) => (
            <div key={i} className="history-item">
              <div className="history-info">
                <span className="history-title">{complaint.title}</span>
                <span className="history-date">{formatDate(complaint.date || complaint.createdAt || complaint.created_at)}</span>
              </div>
              <Badge variant={complaint.status === 'resolved' ? 'success' : 'warning'}>{complaint.status}</Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Gate Pass History */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Gate Pass History</span>
        </div>
        <div className="history-list list-scroll">
          {gatePasses.map((pass, i) => (
            <div key={i} className="history-item">
              <div className="history-info">
                <span className="history-title">{pass.type} Pass</span>
                <span className="history-date">{formatDate(pass.date || pass.departure_time || pass.fromDate)}</span>
              </div>
              <Badge variant={pass.status === 'used' ? 'neutral' : pass.status === 'approved' ? 'success' : 'warning'}>
                {pass.status}
              </Badge>
            </div>
          ))}
        </div>
      </div>

      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Student"
      >
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Name *</label>
            <input name="name" value={formData.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} required />
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Roll Number *</label>
              <input name="rollNumber" value={formData.rollNumber} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input name="phone" value={formData.phone} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Course *</label>
              <input name="course" value={formData.course} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Year</label>
              <input type="number" min="1" max="6" name="year" value={formData.year} onChange={handleChange} />
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Block</label>
              <select name="block" value={formData.block} onChange={handleChange}>
                <option value="">Select Block</option>
                <option value="A">Block A</option>
                <option value="B">Block B</option>
                <option value="C">Block C</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Room</label>
              <input name="roomNo" value={formData.roomNo} onChange={handleChange} placeholder="e.g., A-301" />
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Update'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AdminStudentDetail;
