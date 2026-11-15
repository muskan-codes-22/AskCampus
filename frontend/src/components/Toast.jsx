import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ message, type = 'info', isVisible, onClose }) {
  useEffect(() => {
    if (isVisible && onClose) {
      const timer = setTimeout(() => {
        onClose();
      }, 2200);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose, message]);

  if (!isVisible || !message) return null;

  const icons = {
    success: <CheckCircle2 size={15} className="toast-icon success" />,
    error: <AlertCircle size={15} className="toast-icon error" />,
    info: <Info size={15} className="toast-icon info" />,
  };

  return (
    <div className={`toast-notification toast-${type}`} role="status" aria-live="polite">
      <div className="toast-content">
        {icons[type] || icons.info}
        <span className="toast-message">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="toast-close-btn"
          aria-label="Dismiss notification"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
