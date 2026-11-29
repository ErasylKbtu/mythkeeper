import { useEffect, useId, useRef } from 'react';

/**
 * Modal window on the native <dialog>: focus stays inside, Esc closes it
 * (unless `locked`, e.g. while saving) and focus returns to the opener.
 */
export default function Modal({ open, title, onClose, locked = false, footer, className = '', children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={`modal ${className}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) onClose();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <div className="modal-body">{open && children}</div>
      {footer && <div className="modal-actions">{footer}</div>}
    </dialog>
  );
}
