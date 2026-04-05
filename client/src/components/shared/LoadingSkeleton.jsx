// src/components/shared/LoadingSkeleton.jsx
import React from 'react';

export function LoadingSkeleton({ variant = 'card', count = 1 }) {
  const items = Array.from({ length: count }, (_, i) => i);

  if (variant === 'stat-card') {
    return (
      <div className="stat-row">
        {items.map((i) => (
          <div key={i} className="skeleton skeleton--stat" />
        ))}
      </div>
    );
  }

  if (variant === 'table-row') {
    return (
      <>
        {items.map((i) => (
          <div key={i} className="skeleton skeleton--row" />
        ))}
      </>
    );
  }

  return (
    <>
      {items.map((i) => (
        <div key={i} className="skeleton skeleton--card" />
      ))}
    </>
  );
}

export default LoadingSkeleton;
