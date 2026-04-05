// src/components/shared/EmptyState.jsx
import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({ 
  icon: Icon = Inbox, 
  title = 'No data', 
  description = 'Nothing to show here yet.', 
  actionLabel, 
  onAction 
}) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">
        <Icon size={48} />
      </div>
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__description">{description}</p>
      {actionLabel && onAction && (
        <button className="btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
