// src/pages/student/StudentMess.jsx
import React from 'react';
import { Utensils } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import { asMealItems, asMenuDays } from '../../utils/dataShape';

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function StudentMess() {
  const { data, loading } = useFetch('/mess/menu');
  const today = new Date().getDay();

  const menu = asMenuDays(data);
  const todayName = daysOfWeek[today];

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={4} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Weekly Mess Menu</h2>
        <Badge variant="info">Today: {todayName}</Badge>
      </div>

      {/* Menu Cards */}
      <div className="mess-menu-list">
        {menu.map((dayMenu, index) => (
          <div
            key={dayMenu.day}
            className={`mess-day-card ${dayMenu.day === todayName ? 'mess-day-card--today' : ''}`}
          >
            <div className="mess-day-card__header">
              <span className="mess-day-name">{dayMenu.day}</span>
              {dayMenu.day === todayName && (
                <Badge variant="info">● Today</Badge>
              )}
            </div>

            <div className="mess-day-card__meals">
              <div className="meal-row">
                <span className="meal-label">🌅 Breakfast</span>
                <div className="meal-items">
                  {asMealItems(dayMenu.breakfast).map((item, i) => (
                    <span key={i} className="food-pill food-pill--amber">{item}</span>
                  ))}
                </div>
              </div>

              <div className="meal-row">
                <span className="meal-label">☀️ Lunch</span>
                <div className="meal-items">
                  {asMealItems(dayMenu.lunch).map((item, i) => (
                    <span key={i} className="food-pill food-pill--emerald">{item}</span>
                  ))}
                </div>
              </div>

              <div className="meal-row">
                <span className="meal-label">🌙 Dinner</span>
                <div className="meal-items">
                  {asMealItems(dayMenu.dinner).map((item, i) => (
                    <span key={i} className="food-pill food-pill--violet">{item}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StudentMess;
