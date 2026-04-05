// src/pages/student/StudentProfile.jsx
import React, { useState, useEffect } from 'react';
import { User, Mail, Hash, Building2, Lock, Trash2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import { Badge, ConfirmDialog, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export function StudentProfile() {
  const { user } = useAuth();
  const { data, loading, refetch } = useFetch('/student/profile');
  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changing, setChanging] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    contact: '',
    parent_name: '',
    parent_contact: '',
    address: '',
  });

  const profile = data?.data || data || user || {};
  const rollNumber = profile.rollNumber || profile.roll_no || 'N/A';
  const block = profile.block || profile.room?.block || 'Not Assigned';
  const roomLabel =
    profile.room && typeof profile.room === 'object'
      ? profile.room.roomNumber || profile.room.room_number || 'Not Assigned'
      : profile.room || 'Not Assigned';

  // Pre-fill form when entering edit mode
  useEffect(() => {
    if (editMode && profile) {
      setProfileForm({
        contact: profile.contact || '',
        parent_name: profile.parent_name || '',
        parent_contact: profile.parent_contact || '',
        address: profile.address || '',
      });
    }
  }, [editMode, profile]);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/student/profile', profileForm);
      toast.success('Profile updated');
      setEditMode(false);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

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
      await api.patch('/student/profile/password', {
        currentPassword: passwords.oldPassword,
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

  const handleDeleteAccount = async () => {
    try {
      await api.delete('/student/profile');
      toast.success('Account deleted');
      // Logout will happen automatically via interceptor
    } catch (error) {
      toast.error('Failed to delete account');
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
        <div className="profile-avatar">
          {profile.name?.[0]?.toUpperCase() || 'U'}
        </div>
        <div className="profile-info">
          <h2 className="profile-name">{profile.name || 'Unknown User'}</h2>
          <Badge variant="info">Student</Badge>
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
            <span className="status-row__value">{profile.email || 'N/A'}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">
              <Hash size={14} /> Roll Number
            </span>
            <span className="status-row__value">{rollNumber}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">
              <Building2 size={14} /> Block
            </span>
            <span className="status-row__value">{block}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">
              <Building2 size={14} /> Room
            </span>
            <span className="status-row__value">{roomLabel}</span>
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

      {/* Danger Zone */}
      <div className="section-card section-card--danger">
        <div className="section-card__header">
          <span className="section-card__title">Danger Zone</span>
        </div>
        <p className="danger-text">
          Once you delete your account, there is no going back. Please be certain.
        </p>
        <button
          className="btn-danger"
          onClick={() => setShowDeleteDialog(true)}
        >
          <Trash2 size={16} />
          <span>Delete Account</span>
        </button>
      </div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Account"
        message="Are you sure you want to delete your account? This action cannot be undone."
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteDialog(false)}
        danger
      />
    </div>
  );
}

export default StudentProfile;
