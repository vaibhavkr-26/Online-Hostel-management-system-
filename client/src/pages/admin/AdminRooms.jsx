// src/pages/admin/AdminRooms.jsx
import React, { useMemo, useState } from 'react';
import { Plus, Building2, Users, Wrench, Eye, CheckCircle2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';
import { useNavigate } from 'react-router-dom';

export function AdminRooms() {
  const { data, loading, refetch } = useFetch('/admin/rooms');
  const navigate = useNavigate();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [filters, setFilters] = useState({ block: '', floor: '', type: '', status: '' });
  const [formData, setFormData] = useState({
    roomNo: '', block: '', floor: '', type: 'Double', capacity: 2, rent: 5000,
    amenities: { ac: false, wifi: true, attachedBath: false, geyser: false }
  });
  const [submitting, setSubmitting] = useState(false);

  const rooms = useMemo(
    () =>
      asArray(data?.rooms, data?.data, data).map((room) => ({
        ...room,
        status: room.status === 'occupied' ? 'unavailable' : (room.status || 'available'),
        roomNo: room.roomNo || room.room_number || 'N/A',
        occupied: Number(room.occupied ?? room.current_occupancy ?? 0),
        capacity: Number(room.capacity ?? 0),
        rent: Number(room.rent ?? room.monthly_rent ?? 0),
        typeLabel: room.type ? `${room.type}`.charAt(0).toUpperCase() + `${room.type}`.slice(1) : 'N/A',
        students: asArray(room.students, room.occupants),
        amenitiesList: asArray(room.amenities).map((item) => String(item).replace(/([A-Z])/g, ' $1')).map((item) => item.trim()),
      })),
    [data]
  );

  const getEffectiveStatus = (room) => {
    if (room.status === 'maintenance') return 'maintenance';
    return room.occupied >= room.capacity ? 'unavailable' : 'available';
  };

  const roomStats = useMemo(
    () =>
      rooms.reduce(
        (acc, room) => {
          const effectiveStatus = getEffectiveStatus(room);
          acc.total += 1;
          if (effectiveStatus === 'maintenance') acc.maintenance += 1;
          else if (effectiveStatus === 'unavailable') acc.occupied += 1;
          else acc.available += 1;
          return acc;
        },
        { total: 0, available: 0, occupied: 0, maintenance: 0 }
      ),
    [rooms]
  );

  const filteredRooms = rooms.filter(r => {
    const effectiveStatus = getEffectiveStatus(r);
    return (!filters.block || r.block === filters.block) &&
      (!filters.floor || String(r.floor || '') === filters.floor) &&
      (!filters.type || String(r.typeLabel || '').toLowerCase() === filters.type.toLowerCase()) &&
      (!filters.status || effectiveStatus === filters.status);
  });

  const statusColors = {
    available: 'var(--accent-emerald)',
    unavailable: 'var(--accent-primary)',
    maintenance: 'var(--accent-amber)',
  };

  const statusVariant = {
    available: 'success',
    unavailable: 'info',
    maintenance: 'warning',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const amenities = Object.entries(formData.amenities)
        .filter(([, enabled]) => enabled)
        .map(([key]) => key);

      await api.post('/admin/rooms', {
        room_number: formData.roomNo,
        block: formData.block,
        floor: Number(formData.floor),
        type: String(formData.type || '').toLowerCase(),
        capacity: Number(formData.capacity),
        monthly_rent: Number(formData.rent),
        amenities,
      });
      toast.success('Room added successfully');
      setShowAddModal(false);
      setFormData({
        roomNo: '', block: '', floor: '', type: 'Double', capacity: 2, rent: 5000,
        amenities: { ac: false, wifi: true, attachedBath: false, geyser: false }
      });
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add room');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateRoomStatus = async (roomId, status) => {
    try {
      await api.put(`/admin/rooms/${roomId}`, { status });
      toast.success(`Room marked as ${status}`);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update room');
    }
  };

  const handleViewStudents = (room) => {
    setSelectedRoom(room);
    setShowStudentsModal(true);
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

  const setAllAmenities = (enabled) => {
    setFormData((prev) => ({
      ...prev,
      amenities: {
        ac: enabled,
        wifi: enabled,
        attachedBath: enabled,
        geyser: enabled,
      },
    }));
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

      <div className="stat-row stat-row--4">
        <div className="stat-card">
          <span className="stat-label">Total Rooms</span>
          <span className="stat-value">{roomStats.total}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Available</span>
          <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>{roomStats.available}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Unavailable</span>
          <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>{roomStats.occupied}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Under Maintenance</span>
          <span className="stat-value" style={{ color: 'var(--accent-amber)' }}>{roomStats.maintenance}</span>
        </div>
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
          </select>
          <select value={filters.status} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {/* Room Grid */}
      <div className="rooms-grid">
        {filteredRooms.map((room) => {
          const effectiveStatus = getEffectiveStatus(room);
          return (
            <div
              key={room._id}
              className="room-card"
              style={{ borderTopColor: statusColors[effectiveStatus] }}
            >
            <div className="room-card__header">
              <div className="room-number-badge">
                <Building2 size={20} />
                <span>{room.roomNo}</span>
              </div>
                <Badge variant={statusVariant[effectiveStatus]}>{effectiveStatus}</Badge>
            </div>
            <div className="room-card__info">
              <span>Block {room.block} · Floor {room.floor}</span>
              <span>{room.typeLabel}</span>
            </div>
            <div className="room-card__occupancy">
              <Users size={16} />
              <span>{room.occupied || 0}/{room.capacity || 0} Occupied</span>
            </div>
            <div className="room-card__rent">
              <span>₹{(room.rent || 0).toLocaleString()}/month</span>
            </div>
            {room.amenitiesList.length > 0 && (
              <div className="room-card__info" style={{ marginBottom: 12 }}>
                <span>Amenities: {room.amenitiesList.join(', ')}</span>
              </div>
            )}
            <div className="room-card__actions">
                {effectiveStatus === 'available' && (
                <button className="btn-secondary btn-sm" onClick={() => navigate('/admin/students')}>
                  Assign Student
                </button>
              )}
              <button className="btn-secondary btn-sm" onClick={() => handleViewStudents(room)}>
                <Eye size={14} />
                <span>Students</span>
              </button>
                {effectiveStatus !== 'maintenance' && (
                <button className="btn-icon" title="Mark as Maintenance" onClick={() => handleUpdateRoomStatus(room._id, 'maintenance')}>
                  <Wrench size={16} />
                </button>
              )}
                {effectiveStatus === 'maintenance' && (
                <button className="btn-icon btn-icon--success" title="Mark as Available" onClick={() => handleUpdateRoomStatus(room._id, 'available')}>
                  <CheckCircle2 size={16} />
                </button>
              )}
            </div>
          </div>
          );
        })}
      </div>

      <Modal isOpen={showStudentsModal} onClose={() => setShowStudentsModal(false)} title={`Room ${selectedRoom?.roomNo || ''} Students`}>
        {selectedRoom && (
          <div className="status-rows">
            <div className="status-row">
              <span className="status-row__label">Room</span>
              <span className="status-row__value">{selectedRoom.roomNo} • Block {selectedRoom.block}</span>
            </div>
            <div className="status-row">
              <span className="status-row__label">Occupancy</span>
              <span className="status-row__value">{selectedRoom.occupied}/{selectedRoom.capacity}</span>
            </div>
            {selectedRoom.students.length === 0 ? (
              <div className="empty-state">
                <p style={{ margin: 0, color: 'var(--text-dim)' }}>No students assigned to this room yet.</p>
              </div>
            ) : (
              <div className="history-list list-scroll">
                {selectedRoom.students.map((student, index) => (
                  <div key={student._id || index} className="history-item">
                    <div className="history-info">
                      <span className="history-title">{student.name || 'Unknown Student'}</span>
                      <span className="history-date">Roll No: {student.roll_no || 'N/A'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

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
            <div className="modal-actions" style={{ marginBottom: 12 }}>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setAllAmenities(true)}>
                Full Amenities
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setAllAmenities(false)}>
                Clear Amenities
              </button>
            </div>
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
