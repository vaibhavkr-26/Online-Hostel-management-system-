// src/pages/admin/AdminRooms.jsx
import React, { useState } from 'react';
import { Plus, Building2, Users, Wrench, Filter } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

export function AdminRooms() {
  const { data, loading, refetch } = useFetch('/admin/rooms');
  const [showAddModal, setShowAddModal] = useState(false);
  const [filters, setFilters] = useState({ block: '', floor: '', type: '', status: '' });
  const [formData, setFormData] = useState({
    roomNo: '', block: '', floor: '', type: 'Double', capacity: 2, rent: 5000,
    amenities: { ac: false, wifi: true, attachedBath: false, geyser: false }
  });
  const [submitting, setSubmitting] = useState(false);

  const rooms = asArray(data?.rooms, data?.data, data);

  const filteredRooms = rooms.filter(r => {
    return (!filters.block || r.block === filters.block) &&
      (!filters.floor || r.floor.toString() === filters.floor) &&
      (!filters.type || r.type === filters.type) &&
      (!filters.status || r.status === filters.status);
  });

  const statusColors = {
    available: 'var(--accent-emerald)',
    occupied: 'var(--accent-primary)',
    maintenance: 'var(--accent-amber)',
  };

  const statusVariant = {
    available: 'success',
    occupied: 'info',
    maintenance: 'warning',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/rooms', formData);
      toast.success('Room added successfully');
      setShowAddModal(false);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add room');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('amenities.')) {
      const key = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        amenities: { ...prev.amenities, [key]: checked }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={6} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Rooms</h2>
        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} />
          <span>Add Room</span>
        </button>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filters-row">
          <select value={filters.block} onChange={(e) => setFilters(f => ({ ...f, block: e.target.value }))}>
            <option value="">All Blocks</option>
            <option value="A">Block A</option>
            <option value="B">Block B</option>
            <option value="C">Block C</option>
          </select>
          <select value={filters.floor} onChange={(e) => setFilters(f => ({ ...f, floor: e.target.value }))}>
            <option value="">All Floors</option>
            <option value="1">Floor 1</option>
            <option value="2">Floor 2</option>
            <option value="3">Floor 3</option>
          </select>
          <select value={filters.type} onChange={(e) => setFilters(f => ({ ...f, type: e.target.value }))}>
            <option value="">All Types</option>
            <option value="Single">Single</option>
            <option value="Double">Double</option>
            <option value="Triple">Triple</option>
            <option value="AC">AC</option>
          </select>
          <select value={filters.status} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {/* Room Grid */}
      <div className="rooms-grid">
        {filteredRooms.map((room) => (
          <div
            key={room._id}
            className="room-card"
            style={{ borderTopColor: statusColors[room.status] }}
          >
            <div className="room-card__header">
              <div className="room-number-badge">
                <Building2 size={20} />
                <span>{room.roomNo}</span>
              </div>
              <Badge variant={statusVariant[room.status]}>{room.status}</Badge>
            </div>
            <div className="room-card__info">
              <span>Block {room.block} · Floor {room.floor}</span>
              <span>{room.type}</span>
            </div>
            <div className="room-card__occupancy">
              <Users size={16} />
              <span>{room.occupied || 0}/{room.capacity || 0} Occupied</span>
            </div>
            <div className="room-card__rent">
              <span>₹{(room.rent || 0).toLocaleString()}/month</span>
            </div>
            <div className="room-card__actions">
              {room.status === 'available' && (
                <button className="btn-secondary btn-sm">Assign Student</button>
              )}
              {room.status !== 'maintenance' && (
                <button className="btn-icon" title="Mark as Maintenance">
                  <Wrench size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Room Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add Room">
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Room Number *</label>
              <input name="roomNo" value={formData.roomNo} onChange={handleChange} placeholder="e.g., A-101" required />
            </div>
            <div className="form-group">
              <label className="form-label">Block *</label>
              <select name="block" value={formData.block} onChange={handleChange} required>
                <option value="">Select Block</option>
                <option value="A">Block A</option>
                <option value="B">Block B</option>
                <option value="C">Block C</option>
              </select>
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Floor *</label>
              <input type="number" name="floor" value={formData.floor} onChange={handleChange} min="1" required />
            </div>
            <div className="form-group">
              <label className="form-label">Type *</label>
              <select name="type" value={formData.type} onChange={handleChange}>
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Triple">Triple</option>
                <option value="AC">AC</option>
              </select>
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Capacity *</label>
              <input type="number" name="capacity" value={formData.capacity} onChange={handleChange} min="1" required />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Rent *</label>
              <input type="number" name="rent" value={formData.rent} onChange={handleChange} min="0" required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Amenities</label>
            <div className="checkbox-grid">
              <label className="checkbox-label">
                <input type="checkbox" name="amenities.ac" checked={formData.amenities.ac} onChange={handleChange} />
                <span>AC</span>
              </label>
              <label className="checkbox-label">
                <input type="checkbox" name="amenities.wifi" checked={formData.amenities.wifi} onChange={handleChange} />
                <span>WiFi</span>
              </label>
              <label className="checkbox-label">
                <input type="checkbox" name="amenities.attachedBath" checked={formData.amenities.attachedBath} onChange={handleChange} />
                <span>Attached Bath</span>
              </label>
              <label className="checkbox-label">
                <input type="checkbox" name="amenities.geyser" checked={formData.amenities.geyser} onChange={handleChange} />
                <span>Geyser</span>
              </label>
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Room'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AdminRooms;
