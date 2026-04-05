// src/pages/admin/AdminFees.jsx
import React, { useMemo, useState } from 'react';
import { Plus, Search, Mail, CreditCard, Download, Eye } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, DataTable, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray, formatDate } from '../../utils/dataShape';

export function AdminFees() {
  const { data, loading, refetch } = useFetch('/admin/fees');
  const { data: studentsResponse } = useFetch('/admin/students?limit=500', { showToastOnError: false });
  const [showAddModal, setShowAddModal] = useState(false);
  const [filters, setFilters] = useState({ semester: '', status: '', block: '' });
  const [formData, setFormData] = useState({
    student_id: '', semester: '', roomRent: '', messCharges: '', otherCharges: '', dueDate: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const rawFees = data?.fees || data?.data || [];
  const stats = data?.stats || {};
  const students = useMemo(() => asArray(studentsResponse?.data), [studentsResponse]);
  const fees = useMemo(() => asArray(rawFees).map((fee) => ({
    ...fee,
    student: fee.student_id?.name || fee.student?.name || fee.student || 'Unknown',
    room: fee.student_id?.room_id?.room_number || fee.room || 'N/A',
    semester: fee.month || fee.semester || 'N/A',
    amount: Number(fee.total_amount || fee.amount || 0),
    dueDate: fee.due_date || fee.dueDate || null,
    status: fee.status === 'pending' ? 'unpaid' : fee.status,
  })), [rawFees]);
  const filteredFees = fees.filter((fee) => {
    const matchesSemester = !filters.semester || fee.semester === filters.semester;
    const matchesStatus = !filters.status || fee.status === filters.status;
    const block = String(fee.student_id?.room_id?.block || fee.block || '').toUpperCase();
    const matchesBlock = !filters.block || block === filters.block;
    return matchesSemester && matchesStatus && matchesBlock;
  });

  const computedStats = useMemo(() => {
    if (stats.totalCollected !== undefined) return stats;

    return fees.reduce((accumulator, fee) => {
      const amount = Number(fee.amount || 0);
      const paidAmount = Number(fee.paid_amount || 0);
      accumulator.totalCollected += paidAmount;
      accumulator.totalPending += Math.max(amount - paidAmount, 0);
      return accumulator;
    }, { totalCollected: 0, totalPending: 0, thisMonth: 0 });
  }, [fees, stats]);

  const columns = [
    { key: 'student', label: 'Student', sortable: true },
    { key: 'room', label: 'Room', sortable: true },
    { key: 'semester', label: 'Semester', sortable: true },
    {
      key: 'amount',
      label: 'Amount',
      render: (amount) => amount ? `₹${amount.toLocaleString()}` : '₹0'
    },
    {
      key: 'status',
      label: 'Status',
      render: (status) => <Badge variant={status === 'paid' ? 'success' : 'danger'}>{status}</Badge>
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      render: (date) => formatDate(date)
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, fee) => (
        <div className="table-actions">
          {fee.status === 'unpaid' && (
            <>
              <button className="btn-icon btn-icon--success" title="Mark Paid" onClick={() => handleMarkPaid(fee._id)}>
                <CreditCard size={16} />
              </button>
              <button className="btn-icon" title="Send Reminder" onClick={() => handleReminder(fee._id)}>
                <Mail size={16} />
              </button>
            </>
          )}
          <button className="btn-icon" title="View Receipt" onClick={() => handleViewReceipt(fee)}>
            <Eye size={16} />
          </button>
        </div>
      )
    }
  ];

  const handleMarkPaid = async (feeId) => {
    try {
      await api.put(`/admin/fees/${feeId}`, { status: 'paid' });
      toast.success('Fee marked as paid');
      refetch();
    } catch (error) {
      toast.error('Failed to update fee status');
    }
  };

  const handleReminder = async (feeId) => {
    try {
      await api.post(`/admin/fees/${feeId}/reminder`);
      toast.success('Reminder sent successfully');
    } catch (error) {
      toast.error('Failed to send reminder');
    }
  };

  const handleBulkReminder = async () => {
    try {
      await api.post('/admin/fees/send-reminder');
      toast.success('Reminders sent to all unpaid students');
    } catch (error) {
      toast.error('Failed to send reminders');
    }
  };

  const handleViewReceipt = (fee) => {
    const receiptUrl = fee.receipt_url || fee.receiptUrl;
    if (!receiptUrl) {
      toast('Receipt not available for this record');
      return;
    }
    window.open(receiptUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const totalAmount = [formData.roomRent, formData.messCharges, formData.otherCharges]
        .map((value) => Number(value || 0))
        .reduce((sum, value) => sum + value, 0);

      await api.post('/admin/fees', {
        student_id: formData.student_id,
        month: formData.semester,
        total_amount: totalAmount,
        paid_amount: 0,
        status: 'pending',
        due_date: formData.dueDate,
        remarks: 'Created from admin panel',
      });
      toast.success('Fee record added');
      setShowAddModal(false);
      setFormData({ student_id: '', semester: '', roomRent: '', messCharges: '', otherCharges: '', dueDate: '' });
      refetch();
    } catch (error) {
      toast.error('Failed to add fee record');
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
        <LoadingSkeleton variant="stat-card" count={3} />
        <LoadingSkeleton variant="card" count={1} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Stats */}
      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-label">Total Collected</span>
          <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>
            ₹{((computedStats.totalCollected || 0) / 100000).toFixed(1)}L
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Pending</span>
          <span className="stat-value" style={{ color: 'var(--accent-rose)' }}>
            ₹{((computedStats.totalPending || 0) / 100000).toFixed(1)}L
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">This Month</span>
          <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>
            ₹{((computedStats.thisMonth || 0) / 100000).toFixed(1)}L
          </span>
        </div>
      </div>

      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Fee Management</h2>
        <div className="page-actions">
          <button className="btn-secondary" onClick={handleBulkReminder}>
            <Mail size={18} />
            <span>Send All Reminders</span>
          </button>
          <button className="btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={18} />
            <span>Add Fee Record</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filters-row">
          <select value={filters.semester} onChange={(e) => setFilters(f => ({ ...f, semester: e.target.value }))}>
            <option value="">All Semesters</option>
            <option value="Fall 2024">Fall 2024</option>
            <option value="Spring 2024">Spring 2024</option>
          </select>
          <select value={filters.status} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <select value={filters.block} onChange={(e) => setFilters(f => ({ ...f, block: e.target.value }))}>
            <option value="">All Blocks</option>
            <option value="A">Block A</option>
            <option value="B">Block B</option>
            <option value="C">Block C</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="section-card">
        <DataTable columns={columns} data={filteredFees} emptyMessage="No fee records found" />
      </div>

      {/* Add Fee Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Fee Record">
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Student *</label>
            <select name="student_id" value={formData.student_id} onChange={handleChange} required>
              <option value="">Select a student</option>
              {students.map((student) => (
                <option key={student._id} value={student._id}>
                  {student.name} ({student.roll_no}){student.room_id?.room_number ? ` - Room ${student.room_id.room_number}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Semester *</label>
            <select name="semester" value={formData.semester} onChange={handleChange} required>
              <option value="">Select Semester</option>
              <option value="Fall 2024">Fall 2024</option>
              <option value="Spring 2025">Spring 2025</option>
            </select>
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Room Rent *</label>
              <input type="number" name="roomRent" value={formData.roomRent} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Mess Charges *</label>
              <input type="number" name="messCharges" value={formData.messCharges} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Other Charges</label>
              <input type="number" name="otherCharges" value={formData.otherCharges} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date *</label>
              <input type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Total Amount</label>
            <input
              type="number"
              value={Number(formData.roomRent || 0) + Number(formData.messCharges || 0) + Number(formData.otherCharges || 0)}
              readOnly
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Record'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AdminFees;
