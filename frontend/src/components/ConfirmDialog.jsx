import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

/**
 * ConfirmDialog — confirmation modal for destructive actions.
 *
 * @param {boolean} open
 * @param {string} [title]
 * @param {React.ReactNode} message
 * @param {string} [confirmLabel]
 * @param {string} [cancelLabel]
 * @param {('danger'|'primary')} [tone] styling of the confirm button
 * @param {boolean} [loading] disables buttons + shows a spinner while working
 * @param {() => void} onConfirm
 * @param {() => void} onCancel
 */
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn--${tone}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <Spinner inline /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="confirm-message">{message}</p>
    </Modal>
  );
}
