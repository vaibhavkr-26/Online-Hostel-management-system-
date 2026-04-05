// src/pages/admin/AdminSettings.jsx
import React, { useState, useEffect } from 'react';
import { Save, Moon, Sun, Bell, Shield, Database } from 'lucide-react';
import { LoadingSkeleton } from '../../components/shared';
import { adminApi } from '../../api';
import toast from 'react-hot-toast';

export function AdminSettings() {
  const [settings, setSettings] = useState({
    darkMode: true,
    emailNotifications: true,
    pushNotifications: true,
    autoApproveGatePass: false,
    maintenanceMode: false,
    feeReminders: true,
    reminderDays: 7,
    maxRoomCapacity: 3,
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await adminApi.getSettings();
        if (data?.settings) {
          setSettings(data.settings);
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
        toast.error('Using default settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminApi.updateSettings(settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error(error.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Settings</h2>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={18} />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Appearance */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">
            <Moon size={16} /> Appearance
          </span>
        </div>
        <div className="settings-group">
          <label className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Dark Mode</span>
              <span className="setting-desc">Use dark theme across the application</span>
            </div>
            <input
              type="checkbox"
              name="darkMode"
              checked={settings.darkMode}
              onChange={handleChange}
              className="toggle-input"
            />
          </label>
        </div>
      </div>

      {/* Notifications */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">
            <Bell size={16} /> Notifications
          </span>
        </div>
        <div className="settings-group">
          <label className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Email Notifications</span>
              <span className="setting-desc">Receive important updates via email</span>
            </div>
            <input
              type="checkbox"
              name="emailNotifications"
              checked={settings.emailNotifications}
              onChange={handleChange}
              className="toggle-input"
            />
          </label>
          <label className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Push Notifications</span>
              <span className="setting-desc">Receive real-time push notifications</span>
            </div>
            <input
              type="checkbox"
              name="pushNotifications"
              checked={settings.pushNotifications}
              onChange={handleChange}
              className="toggle-input"
            />
          </label>
          <label className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Fee Reminders</span>
              <span className="setting-desc">Send automatic fee payment reminders</span>
            </div>
            <input
              type="checkbox"
              name="feeReminders"
              checked={settings.feeReminders}
              onChange={handleChange}
              className="toggle-input"
            />
          </label>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Reminder Days Before Due</span>
              <span className="setting-desc">Days before due date to send reminder</span>
            </div>
            <input
              type="number"
              name="reminderDays"
              value={settings.reminderDays}
              onChange={handleChange}
              min="1"
              max="30"
              className="setting-number"
            />
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">
            <Shield size={16} /> Security & Approvals
          </span>
        </div>
        <div className="settings-group">
          <label className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Auto-approve Gate Passes</span>
              <span className="setting-desc">Automatically approve day passes</span>
            </div>
            <input
              type="checkbox"
              name="autoApproveGatePass"
              checked={settings.autoApproveGatePass}
              onChange={handleChange}
              className="toggle-input"
            />
          </label>
        </div>
      </div>

      {/* System */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">
            <Database size={16} /> System
          </span>
        </div>
        <div className="settings-group">
          <label className="setting-item setting-item--danger">
            <div className="setting-info">
              <span className="setting-label">Maintenance Mode</span>
              <span className="setting-desc">Temporarily disable access for non-admins</span>
            </div>
            <input
              type="checkbox"
              name="maintenanceMode"
              checked={settings.maintenanceMode}
              onChange={handleChange}
              className="toggle-input"
            />
          </label>
          <div className="setting-item">
            <div className="setting-info">
              <span className="setting-label">Max Room Capacity</span>
              <span className="setting-desc">Maximum students per room</span>
            </div>
            <input
              type="number"
              name="maxRoomCapacity"
              value={settings.maxRoomCapacity}
              onChange={handleChange}
              min="1"
              max="6"
              className="setting-number"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminSettings;
