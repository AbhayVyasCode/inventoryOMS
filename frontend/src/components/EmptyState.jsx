import { BoxIcon } from './icons.jsx';

/**
 * EmptyState — shown when a collection has no items, or for "no results".
 *
 * @param {string} title
 * @param {string} [message]
 * @param {React.ReactNode} [icon]
 * @param {React.ReactNode} [action] optional CTA (e.g. an "Add" button)
 */
export default function EmptyState({ title, message, icon, action }) {
  return (
    <div className="state-block">
      <div className="state-block__icon">{icon || <BoxIcon size={40} />}</div>
      <h3 className="state-block__title">{title}</h3>
      {message ? <p className="state-block__message">{message}</p> : null}
      {action ? <div className="state-block__action">{action}</div> : null}
    </div>
  );
}
