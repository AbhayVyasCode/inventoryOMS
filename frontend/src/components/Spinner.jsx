/**
 * LoadingSpinner.
 *
 * `inline` renders a small spinner suitable for buttons; otherwise it renders
 * a centered block spinner with an optional label for full-page/section loads.
 */
export default function Spinner({ inline = false, label = 'Loading…' }) {
  if (inline) {
    return <span className="spinner spinner--inline" aria-hidden="true" />;
  }
  return (
    <div className="spinner-block" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {label ? <span className="spinner-block__label">{label}</span> : null}
    </div>
  );
}
