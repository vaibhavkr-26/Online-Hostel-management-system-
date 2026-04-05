// src/pages/student/StudentRoom.jsx
import React from 'react';
import { Building2, User, Users, Calendar, Layers } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import { asArray } from '../../utils/dataShape';

export function StudentRoom() {
  const { data, loading } = useFetch('/student/room');

  const rawRoom = data?.data || data || {};
  const room = {
    ...rawRoom,
    roomNumber: rawRoom.roomNumber || rawRoom.room_number || 'Not Assigned',
    occupied: rawRoom.occupied ?? rawRoom.current_occupancy ?? 0,
  };
  const amenities = asArray(room.amenities);

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={2} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Room Identity Card */}
      <div className="section-card">
        <div className="room-identity">
          <div className="room-badge">
            <Building2 size={32} />
            <span className="room-number">{room.roomNumber}</span>
          </div>
          <div className="room-info-quick">
            <span>{room.block || 'N/A'} · {room.floor ?? 'N/A'}</span>
            <Badge variant="info">{room.type}</Badge>
            <Badge variant={room.occupied === room.capacity ? 'success' : 'warning'}>
              {room.occupied}/{room.capacity} Occupied
            </Badge>
          </div>
        </div>
      </div>

      {/* Room Details */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Room Details</span>
        </div>
        <div className="status-rows">
          <div className="status-row">
            <span className="status-row__label">Type</span>
            <span className="status-row__value">{room.type}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Roommate</span>
            <span className="status-row__value">
              {room.roommate?.name || 'No roommate'}
            </span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Warden</span>
            <span className="status-row__value">{room.warden?.name || 'N/A'}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Floor</span>
            <span className="status-row__value">{room.floor}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Allotted On</span>
            <span className="status-row__value">
              {room.allottedOn ? new Date(room.allottedOn).toLocaleDateString() : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Amenities */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Amenities</span>
        </div>
        <div className="amenities-grid">
          {amenities.map((amenity, i) => (
            <div key={i} className="amenity-chip">
              <span className="amenity-check">✓</span>
              {amenity}
            </div>
          ))}
        </div>
      </div>

      {/* Contact Info */}
      {room.roommate && (
        <div className="section-card">
          <div className="section-card__header">
            <span className="section-card__title">Roommate Contact</span>
          </div>
          <div className="contact-card">
            <div className="contact-avatar">
              {room.roommate.name[0]}
            </div>
            <div className="contact-details">
              <span className="contact-name">{room.roommate.name}</span>
              <span className="contact-info">{room.roommate.rollNumber}</span>
              <span className="contact-info">{room.roommate.phone}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentRoom;
