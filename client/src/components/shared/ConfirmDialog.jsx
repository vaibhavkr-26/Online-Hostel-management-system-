// src/components/shared/ConfirmDialog.jsx
import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog({ 
  isOpen, 
  title, 
  message, 
  onConfirm, 
  onCancel, 
  danger = false 
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-box confirm-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-dialog__icon">
          <AlertTriangle size={32} className={danger ? 'text-danger' : 'text-warning'} />
        </div>
        <h3 className="confirm-dialog__title">{title}</h3>
        <p className="confirm-dialog__message">{message}</p>
        <div className="confirm-dialog__actions">
          <button className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button 
            className={danger ? 'btn-danger' : 'btn-primary'} 
            onClick={onConfirm}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
