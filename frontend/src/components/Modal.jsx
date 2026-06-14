import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons.jsx';

/**
 * Modal — accessible dialog rendered into a portal.
 *
 * Behavior:
 * - Closes on backdrop click and on Escape.
 * - Locks body scroll while open.
 * - Restores focus to the previously focused element on close.
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {string} [title]
 * @param {React.ReactNode} [footer]
 * @param {('sm'|'md'|'lg')} [size]
 */
export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}) {
  const dialogRef = useRef(null);
  const previouslyFocused = useRef(null);
  const onCloseRef = useRef(onClose);

  // Keep the latest onClose in a ref so the effect below can stay OUT of its
  // deps. If onClose were a dep, the effect would re-run on every parent
  // re-render (e.g. each keystroke in a form) and steal focus back into the
  // dialog after every key — the classic "can only type one character" bug.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocused.current = document.activeElement;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    // Lock background scroll.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog once, when it opens.
    const focusTimer = window.setTimeout(() => {
      if (dialogRef.current) {
        const focusable = dialogRef.current.querySelector(
          'input, select, textarea, button, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable) focusable.focus();
        else dialogRef.current.focus();
      }
    }, 0);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      if (previouslyFocused.current && previouslyFocused.current.focus) {
        previouslyFocused.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        // Only close when the backdrop itself is the mousedown target.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Dialog'}
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="modal__header">
          <h2 className="modal__title">{title}</h2>
          <button
            type="button"
            className="modal__close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}
