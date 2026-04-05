// src/pages/admin/AdminWardens.jsx
import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Building2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, DataTable, LoadingSkeleton, ConfirmDialog } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

export function AdminWardens() {
  const { data, loading, refetch } = useFetch('/admin/wardens');
  const emptyForm = { name: '', email: '', password: '', phone: '', block: '' };
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedWarden, setSelectedWarden] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const wardens = asArray(data?.wardens, data?.data, data).map((warden) => ({
    ...warden,
    warden_id: warden.warden_id || warden.wardenId || 'N/A',
    active: typeof warden.active === 'boolean'
      ? warden.active
      : (typeof warden.is_active === 'boolean' ? warden.is_active : true),
  }));

  const columns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (_, warden) => (
        <div className="table-user">
          <div className="table-avatar" style={{ background: 'var(--accent-emerald)' }}>{warden?.name?.[0] || 'W'}</div>
          <span>{warden?.name || 'N/A'}</span>
        </div>
      )
    },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'block',
      label: 'Block Assigned',
      render: (block) => block ? <Badge variant="info">Block {block}</Badge> : <span className="text-muted">Unassigned</span>
    },
    { key: 'warden_id', label: 'Warden ID', sortable: true },
    {
      key: 'active',
      label: 'Status',
      render: (active) => <Badge variant={active ? 'success' : 'neutral'}>{active ? 'Active' : 'Inactive'}</Badge>
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, warden) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => handleEdit(warden)} title="Edit">
            <Edit2 size={16} />
          </button>
          <button className="btn-icon" onClick={() => handleAssignBlock(warden)} title="Assign Block">
            <Building2 size={16} />
          </button>
          <button className="btn-icon btn-icon--danger" onClick={() => handleDeleteClick(warden)} title="Delete">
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
        name: String(formData.name || '').trim(),
        email: String(formData.email || '').trim(),
        phone: String(formData.phone || '').trim(),
        block: String(formData.block || '').trim().toUpperCase(),
      };

      if (selectedWarden) {
        await api.put(`/admin/wardens/${selectedWarden._id}`, payload);
        toast.success('Warden updated');
      } else {
        const response = await api.post('/admin/wardens', {
          ...payload,
          password: formData.password,
        });
        const createdWardenId = response?.data?.data?.warden_id || response?.data?.warden?.warden_id;
        toast.success(createdWardenId ? `Warden added (${createdWardenId})` : 'Warden added');
      }
      setShowAddModal(false);
      setFormData(emptyForm);
      setSelectedWarden(null);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (warden) => {
    setSelectedWarden(warden);
    setFormData({
      name: warden.name || '',
      email: warden.email || '',
      password: '',
      phone: warden.phone || '',
      block: warden.block || '',
    });
    setShowAddModal(true);
  };

  const handleAssignBlock = (warden) => {
    setSelectedWarden(warden);
    setFormData({
      name: warden.name || '',
      email: warden.email || '',
      password: '',
      phone: warden.phone || '',
      block: warden.block || '',
    });
    setShowAddModal(true);
  };

  const handleDeleteClick = (warden) => {
    setSelectedWarden(warden);
    setShowDeleteDialog(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/wardens/${selectedWarden._id}`);
      toast.success('Warden deleted');
      setShowDeleteDialog(false);
      refetch();
    } catch (error) {
      toast.error('Failed to delete warden');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
        <h2 className="page-title">Wardens</h2>
        <button className="btn-primary" onClick={() => { setSelectedWarden(null); setFormData(emptyForm); setShowAddModal(true); }}>
          <Plus size={18} />
          <span>Add Warden</span>
        </button>
      </div>

      {/* Table */}
      <div className="section-card">
        <DataTable columns={columns} data={wardens} emptyMessage="No wardens found" />
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setSelectedWarden(null); setFormData(emptyForm); }}
        title={selectedWarden ? 'Edit Warden' : 'Add Warden'}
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
          {!selectedWarden && (
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} required />
            </div>
          )}
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input name="phone" value={formData.phone} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Assign Block</label>
              <select name="block" value={formData.block || ''} onChange={handleChange} required>
                <option value="">Not Assigned</option>
                <option value="A">Block A</option>
                <option value="B">Block B</option>
                <option value="C">Block C</option>
              </select>
            </div>
          </div>
          {!selectedWarden && (
            <p className="text-muted" style={{ marginTop: 0 }}>
              Warden ID will be auto-generated by the system.
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => { setShowAddModal(false); setSelectedWarden(null); setFormData(emptyForm); }}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedWarden ? 'Update' : 'Add Warden'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Warden"
        message={`Are you sure you want to delete ${selectedWarden?.name}?`}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
        danger
      />
    </div>
  );
}

export default AdminWardens;
