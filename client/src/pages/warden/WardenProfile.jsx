// src/pages/warden/WardenProfile.jsx
import React, { useState } from 'react';
import { User, Mail, Phone, Building2, Lock } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import { Badge, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export function WardenProfile() {
  const { user } = useAuth();
  const { data, loading } = useFetch('/warden/profile');
  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changing, setChanging] = useState(false);

  const profile = data?.data || data || user || {};

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (passwords.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setChanging(true);
    try {
      await api.patch('/warden/profile/password', {
        oldPassword: passwords.oldPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setChanging(false);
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
      {/* Avatar Card */}
      <div className="section-card profile-header-card">
        <div className="profile-avatar" style={{ background: 'var(--accent-emerald)' }}>
          {profile.name?.[0]?.toUpperCase() || 'W'}
        </div>
        <div className="profile-info">
          <h2 className="profile-name">{profile.name}</h2>
          <Badge variant="success">Warden</Badge>
        </div>
      </div>

      {/* Account Details */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Account Details</span>
        </div>
        <div className="status-rows">
          <div className="status-row">
            <span className="status-row__label">
              <Mail size={14} /> Email
            </span>
            <span className="status-row__value">{profile.email}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">
              <Phone size={14} /> Phone
            </span>
            <span className="status-row__value">{profile.phone}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">
              <Building2 size={14} /> Assigned Block
            </span>
            <span className="status-row__value">{profile.block ? `Block ${profile.block}` : 'Not Assigned'}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">
              <User size={14} /> Students Under Care
            </span>
            <span className="status-row__value">{profile.studentsCount || 0} students</span>
          </div>
        </div>
      </div>

      {/* Change Password */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">
            <Lock size={14} /> Change Password
          </span>
        </div>
        <form className="password-form" onSubmit={handlePasswordChange}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              placeholder="Enter current password"
              value={passwords.oldPassword}
              onChange={(e) => setPasswords(p => ({ ...p, oldPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              placeholder="Enter new password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords(p => ({ ...p, newPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              placeholder="Confirm new password"
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords(p => ({ ...p, confirmPassword: e.target.value }))}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={changing}>
            {changing ? 'Saving...' : 'Save Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default WardenProfile;
