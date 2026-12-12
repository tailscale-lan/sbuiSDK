import { useSbuiLocale } from "../locale/Provider";
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import "./Dialog.css";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className = "",
}) => {
  const { labels } = useSbuiLocale();
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const content = (
    <div className="sbui-dialog-backdrop" onClick={onClose}>
      <div
        className={`sbui-dialog-card ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="sbui-dialog-close-btn"
          onClick={onClose}
          aria-label={labels.close}
        >
          &times;
        </button>

        <div className="sbui-dialog-header">
          <h3 className="sbui-dialog-title">{title}</h3>
          {description && <p className="sbui-dialog-desc">{description}</p>}
        </div>

        <div className="sbui-dialog-body">{children}</div>

        {footer && <div className="sbui-dialog-footer">{footer}</div>}
      </div>
    </div>
  );

  return createPortal(content, document.body);
};

export default Dialog;
