// src/components/shared/Badge.jsx
import React from 'react';

const variants = {
  success: 'badge--success',
  warning: 'badge--warning',
  danger: 'badge--danger',
  info: 'badge--info',
  neutral: 'badge--neutral',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span className={`badge ${variants[variant] || variants.neutral} ${className}`}>
      {children}
    </span>
  );
}

export default Badge;
