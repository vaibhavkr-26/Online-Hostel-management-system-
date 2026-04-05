// src/pages/admin/AdminStudents.jsx
import React, { useMemo, useState } from 'react';
import { Plus, Search, Filter, Eye, Edit2, Trash2, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, DataTable, LoadingSkeleton, ConfirmDialog } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

export function AdminStudents() {
  const navigate = useNavigate();
  const { data, loading, refetch } = useFetch('/admin/students');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({ block: '', feeStatus: '' });
  const [formData, setFormData] = useState({
    name: '', email: '', rollNumber: '', phone: '', course: '', year: 1, password: '', block: '', roomNo: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const emptyForm = {
    name: '', email: '', rollNumber: '', phone: '', course: '', year: 1, password: '', block: '', roomNo: ''
  };

  const students = asArray(data?.students, data?.data, data);
  const normalizedStudents = useMemo(() => (
    students.map((student) => ({
      ...student,
      rollNumber: student.rollNumber || student.roll_no || 'N/A',
      room: student.room || student.room_id?.room_number || 'N/A',
      block: student.block || student.room_id?.block || 'N/A',
      feeStatus: student.feeStatus || student.fee_status || 'unpaid',
    }))
  ), [students]);

  const filteredStudents = normalizedStudents.filter(s => {
    const matchesSearch = (s.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.rollNumber || s.roll_no || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBlock = !filters.block || s.block === filters.block;
    const matchesFee = !filters.feeStatus || s.feeStatus === filters.feeStatus;
    return matchesSearch && matchesBlock && matchesFee;
  });

  const columns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (_, student) => (
        <div className="table-user">
          <div className="table-avatar">{(student.name || '?')[0]}</div>
          <span>{student.name}</span>
        </div>
      )
    },
    { key: 'rollNumber', label: 'Roll No', sortable: true },
    { key: 'room', label: 'Room', sortable: true },
    { key: 'block', label: 'Block', sortable: true },
    {
      key: 'feeStatus',
      label: 'Fee Status',
      render: (status) => (
        <Badge variant={status === 'paid' ? 'success' : 'danger'}>{status}</Badge>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, student) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => navigate(`/admin/students/${student._id}`)}>
            <Eye size={16} />
          </button>
          <button className="btn-icon" onClick={() => handleEdit(student)}>
            <Edit2 size={16} />
          </button>
          <button className="btn-icon btn-icon--danger" onClick={() => handleDeleteClick(student)}>
            <Trash2 size={16} />
          </button>
        </div>
      )
    }
  ];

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

      if (!selectedStudent) {
        payload.password = formData.password;
      }

      if (selectedStudent?._id) {
        await api.put(`/admin/students/${selectedStudent._id}`, payload);
        toast.success('Student updated successfully');
      } else {
        await api.post('/admin/students', payload);
        toast.success('Student added successfully');
      }

      setShowAddModal(false);
      setSelectedStudent(null);
      setFormData(emptyForm);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || (selectedStudent ? 'Failed to update student' : 'Failed to add student'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (student) => {
    const safeBlock = student.block && student.block !== 'N/A' ? student.block : '';
    const safeRoomNo = student.roomNo || (student.room && student.room !== 'N/A' ? student.room : '');

    setSelectedStudent(student);
    setFormData({
      name: student.name || '',
      email: student.email || '',
      rollNumber: student.rollNumber || student.roll_no || '',
      phone: student.phone || student.contact || '',
      course: student.course || '',
      year: student.year || 1,
      password: '',
      block: safeBlock,
      roomNo: safeRoomNo,
    });
    setShowAddModal(true);
  };

  const handleDeleteClick = (student) => {
    setSelectedStudent(student);
    setShowDeleteDialog(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/students/${selectedStudent._id}`);
      toast.success('Student deleted');
    } catch (error) {
      toast.error('Failed to delete student');
    } finally {
      setShowDeleteDialog(false);
      refetch();
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setSelectedStudent(null);
    setFormData(emptyForm);
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setSelectedStudent(null);
    setFormData(emptyForm);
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
        <h2 className="page-title">Students</h2>
        <div className="page-actions">
          <button className="btn-secondary">
            <Download size={18} />
            <span>Export CSV</span>
          </button>
          <button className="btn-primary" onClick={openAddModal}>
            <Plus size={18} />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filters-row">
          <div className="search-input">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by name or roll number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            value={filters.block}
            onChange={(e) => setFilters(f => ({ ...f, block: e.target.value }))}
          >
            <option value="">All Blocks</option>
            <option value="A">Block A</option>
            <option value="B">Block B</option>
            <option value="C">Block C</option>
          </select>
          <select
            value={filters.feeStatus}
            onChange={(e) => setFilters(f => ({ ...f, feeStatus: e.target.value }))}
          >
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="section-card">
        <DataTable
          columns={columns}
          data={filteredStudents}
          onRowClick={(row) => navigate(`/admin/students/${row._id}`)}
          emptyMessage="No students found"
        />
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={closeAddModal}
        title={selectedStudent ? 'Edit Student' : 'Add Student'}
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
              <input name="course" value={formData.course} onChange={handleChange} placeholder="e.g., B.Tech CSE" required />
            </div>
            <div className="form-group">
              <label className="form-label">Year</label>
              <input type="number" min="1" max="6" name="year" value={formData.year} onChange={handleChange} />
            </div>
          </div>
          {!selectedStudent && (
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} required />
            </div>
          )}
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
            <button type="button" className="btn-secondary" onClick={closeAddModal}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedStudent ? 'Update' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Student"
        message={`Are you sure you want to delete ${selectedStudent?.name}? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
        danger
      />
    </div>
  );
}

export default AdminStudents;
