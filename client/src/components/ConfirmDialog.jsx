/**
 * Confirm Dialog Component
 * 
 * Reusable confirmation modal for destructive actions.
 * Shows warning icon, message, and confirm/cancel buttons.
 */

import { HiExclamation } from 'react-icons/hi';

const ConfirmDialog = ({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Delete', danger = true }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px' }}>
        <div className="confirm-dialog">
          <div className="confirm-dialog-icon">
            <HiExclamation />
          </div>
          <h3>{title || 'Confirm Action'}</h3>
          <p>{message || 'Are you sure you want to proceed? This action cannot be undone.'}</p>
          <div className="confirm-dialog-actions">
            <button className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button
              className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={onConfirm}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
