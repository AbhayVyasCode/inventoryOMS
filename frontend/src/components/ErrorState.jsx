import { AlertIcon } from './icons.jsx';

/**
 * ErrorState — shown when a data fetch fails. Offers an optional retry.
 *
 * @param {string} [title]
 * @param {string} [message]
 * @param {() => void} [onRetry]
 */
export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}) {
  return (
    <div className="state-block state-block--error">
      <div className="state-block__icon state-block__icon--error">
        <AlertIcon size={40} />
      </div>
      <h3 className="state-block__title">{title}</h3>
      {message ? <p className="state-block__message">{message}</p> : null}
      {onRetry ? (
        <div className="state-block__action">
          <button type="button" className="btn btn--secondary" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}
