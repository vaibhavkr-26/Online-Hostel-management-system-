// src/pages/admin/AdminStudents.jsx
import React, { useMemo, useState } from 'react';
import { Plus, Search, Eye, Edit2, Trash2, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, DataTable, LoadingSkeleton, ConfirmDialog } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

export function AdminStudents() {
  const navigate = useNavigate();
  const { data, loading, refetch } = useFetch('/admin/students');
  const { data: roomsResponse } = useFetch('/admin/rooms', { showToastOnError: false });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRoomPicker, setShowRoomPicker] = useState(false);
  const [roomPickerBlock, setRoomPickerBlock] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({ block: '', feeStatus: '' });
  const [formData, setFormData] = useState({
    name: '', email: '', rollNumber: '', phone: '', course: '', year: 1, semester: 1, password: '', block: '', roomNo: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const emptyForm = {
    name: '', email: '', rollNumber: '', phone: '', course: '', year: 1, semester: 1, password: '', block: '', roomNo: ''
  };

  const students = asArray(data?.students, data?.data, data);
  const rooms = useMemo(
    () =>
      asArray(roomsResponse?.rooms, roomsResponse?.data, roomsResponse).map((room) => {
        const occupied = Number(room.occupied ?? room.current_occupancy ?? 0);
        const capacity = Number(room.capacity ?? 0);
        const normalizedStatus = room.status === 'occupied' ? 'unavailable' : (room.status || 'available');
        return {
          ...room,
          occupied,
          capacity,
          status: normalizedStatus,
          roomNo: room.roomNo || room.room_number || '',
          block: room.block || '',
        };
      }),
    [roomsResponse]
  );

  const availableRooms = useMemo(
    () =>
      rooms
        .filter((room) => {
          if (room.status !== 'available') return false;
          if (room.capacity > 0 && room.occupied >= room.capacity) return false;
          if (roomPickerBlock && String(room.block || '').toUpperCase() !== String(roomPickerBlock || '').toUpperCase()) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          const blockA = String(a.block || '');
          const blockB = String(b.block || '');
          if (blockA !== blockB) return blockA.localeCompare(blockB);
          return String(a.roomNo || '').localeCompare(String(b.roomNo || ''));
        }),
    [rooms, roomPickerBlock]
  );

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
        semester: Number(formData.semester || 1),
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
      semester: student.semester || 1,
      password: '',
      block: safeBlock,
      roomNo: safeRoomNo,
    });
    setRoomPickerBlock(safeBlock || '');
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
    setRoomPickerBlock('');
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setShowRoomPicker(false);
    setRoomPickerBlock('');
    setSelectedStudent(null);
    setFormData(emptyForm);
  };

  const handleSelectRoom = (room) => {
    setFormData((prev) => ({
      ...prev,
      roomNo: room.roomNo || '',
      block: room.block || prev.block || '',
    }));
    setShowRoomPicker(false);
  };

  const handleExportStudents = async () => {
    try {
      const response = await api.get('/admin/reports/export?type=students', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `students-report-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Students report downloaded');
    } catch (error) {
      toast.error('Failed to export students report');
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
        <h2 className="page-title">Students</h2>
        <div className="page-actions">
          <button className="btn-secondary" onClick={handleExportStudents}>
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
          <div className="form-group">
            <label className="form-label">Semester</label>
            <input type="number" min="1" max="12" name="semester" value={formData.semester} onChange={handleChange} />
          </div>
          {!selectedStudent && (
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} required />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Room</label>
            <div className="form-row-2">
              <input
                name="roomNo"
                value={formData.roomNo}
                onChange={handleChange}
                placeholder="Select from available rooms"
                readOnly
              />
              <button type="button" className="btn-secondary" onClick={() => setShowRoomPicker(true)}>
                Select Room
              </button>
            </div>
            <small className="form-hint">
              Filter by block inside room selection popup.
            </small>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={closeAddModal}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedStudent ? 'Update' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showRoomPicker}
        onClose={() => setShowRoomPicker(false)}
        title="Select Available Room"
      >
        <div
          className="status-rows"
          style={{ overflow: 'hidden', maxHeight: '70vh', display: 'flex', flexDirection: 'column' }}
        >
          <div className="form-group">
            <label className="form-label">Filter by Block</label>
            <select value={roomPickerBlock} onChange={(e) => setRoomPickerBlock(e.target.value)}>
              <option value="">All Blocks</option>
              <option value="A">Block A</option>
              <option value="B">Block B</option>
              <option value="C">Block C</option>
            </select>
          </div>
          {availableRooms.length === 0 ? (
            <div className="empty-state">
              <p style={{ margin: 0, color: 'var(--text-dim)' }}>
                No available rooms found{roomPickerBlock ? ` in Block ${roomPickerBlock}` : ''}.
              </p>
            </div>
          ) : (
            <div className="history-list list-scroll" style={{ overflowX: 'hidden', maxHeight: '42vh' }}>
              {availableRooms.map((room) => (
                <button
                  key={room._id}
                  type="button"
                  className="history-item"
                  onClick={() => handleSelectRoom(room)}
                  style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer' }}
                >
                  <div className="history-info">
                    <span className="history-title">
                      Room {room.roomNo} · Block {room.block}
                    </span>
                    <span className="history-date">
                      {room.occupied}/{room.capacity} occupied
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowRoomPicker(false)}>
              Close
            </button>
          </div>
        </div>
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
