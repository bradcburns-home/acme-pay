import React from "react";

interface ToastProps {
  message: string | null;
  onDismiss?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div className="acme-toast" role="status" aria-live="polite" onClick={onDismiss}>
      <span className="acme-toast-dot" />
      <span>{message}</span>
    </div>
  );
};
