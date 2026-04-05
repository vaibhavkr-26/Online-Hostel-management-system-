// src/pages/admin/AdminMess.jsx
import React, { useEffect, useState } from 'react';
import { Save, Users } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asMealItems, asMenuDays } from '../../utils/dataShape';

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function AdminMess() {
  const { data, loading, refetch } = useFetch('/mess/menu');
  const [editingDay, setEditingDay] = useState(null);
  const [saving, setSaving] = useState(false);

  const [menu, setMenu] = useState([]);

  const stats = data?.stats || {};

  useEffect(() => {
    const apiMenu = asMenuDays(data).map((day) => ({
      ...day,
      breakfast: Array.isArray(day.breakfast) ? day.breakfast.join(', ') : (day.breakfast || ''),
      lunch: Array.isArray(day.lunch) ? day.lunch.join(', ') : (day.lunch || ''),
      dinner: Array.isArray(day.dinner) ? day.dinner.join(', ') : (day.dinner || ''),
    }));
    setMenu(apiMenu);
  }, [data]);

  const handleMenuChange = (day, meal, value) => {
    setMenu(prev => prev.map(d =>
      d.day === day ? { ...d, [meal]: value } : d
    ));
  };

  const handleSave = async (day) => {
    setSaving(true);
    try {
      const dayMenu = menu.find(d => d.day === day);
      await api.put('/mess/menu', { day, ...dayMenu });
      toast.success(`${day} menu saved`);
      setEditingDay(null);
      refetch();
    } catch (error) {
      toast.error('Failed to save menu');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={4} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Stats */}
      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-label">Full Board</span>
          <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>{stats.fullBoard || 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Partial</span>
          <span className="stat-value" style={{ color: 'var(--accent-amber)' }}>{stats.partial || 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">No Subscription</span>
          <span className="stat-value" style={{ color: 'var(--text-muted)' }}>{stats.none || 0}</span>
        </div>
      </div>

      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Mess Menu Editor</h2>
      </div>

      {/* Menu Editor */}
      <div className="mess-editor">
        {menu.map((dayMenu) => (
          <div key={dayMenu.day} className="section-card mess-day-editor">
            <div className="section-card__header">
              <span className="section-card__title">{dayMenu.day}</span>
              {editingDay === dayMenu.day ? (
                <button
                  className="btn-primary btn-sm"
                  onClick={() => handleSave(dayMenu.day)}
                  disabled={saving}
                >
                  <Save size={14} />
                  <span>{saving ? 'Saving...' : 'Save'}</span>
                </button>
              ) : (
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => setEditingDay(dayMenu.day)}
                >
                  Edit
                </button>
              )}
            </div>

            <div className="mess-meals-grid">
              <div className="mess-meal-input">
                <label>🌅 Breakfast</label>
                {editingDay === dayMenu.day ? (
                  <input
                    value={dayMenu.breakfast}
                    onChange={(e) => handleMenuChange(dayMenu.day, 'breakfast', e.target.value)}
                    placeholder="Items separated by commas"
                  />
                ) : (
                  <div className="meal-items-display">
                    {asMealItems(dayMenu.breakfast).map((item, i) => (
                      <span key={i} className="food-pill food-pill--amber">{item.trim()}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mess-meal-input">
                <label>☀️ Lunch</label>
                {editingDay === dayMenu.day ? (
                  <input
                    value={dayMenu.lunch}
                    onChange={(e) => handleMenuChange(dayMenu.day, 'lunch', e.target.value)}
                    placeholder="Items separated by commas"
                  />
                ) : (
                  <div className="meal-items-display">
                    {asMealItems(dayMenu.lunch).map((item, i) => (
                      <span key={i} className="food-pill food-pill--emerald">{item.trim()}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mess-meal-input">
                <label>🌙 Dinner</label>
                {editingDay === dayMenu.day ? (
                  <input
                    value={dayMenu.dinner}
                    onChange={(e) => handleMenuChange(dayMenu.day, 'dinner', e.target.value)}
                    placeholder="Items separated by commas"
                  />
                ) : (
                  <div className="meal-items-display">
                    {asMealItems(dayMenu.dinner).map((item, i) => (
                      <span key={i} className="food-pill food-pill--violet">{item.trim()}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminMess;
