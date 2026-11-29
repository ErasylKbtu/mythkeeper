import Modal from './Modal.jsx';

/** «Are you sure?» window with Cancel and a confirm button. */
export default function ConfirmDialog({
  open, title, children, confirmLabel = 'Подтвердить', danger = false, pending = false, onConfirm, onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      locked={pending}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={pending}>Отмена</button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? 'Подождите…' : confirmLabel}
          </button>
        </>
      )}
    >
      {children}
    </Modal>
  );
}
