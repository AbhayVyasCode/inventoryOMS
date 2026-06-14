/**
 * StatCard — dashboard metric card with a colored accent stripe + icon.
 *
 * @param {string} label
 * @param {string|number} value
 * @param {React.ReactNode} [icon]
 * @param {('indigo'|'green'|'amber'|'red')} [accent]
 * @param {string} [hint] small secondary line under the value
 */
export default function StatCard({ label, value, icon, accent = 'indigo', hint }) {
  return (
    <div className={`stat-card stat-card--${accent}`}>
      <div className={`stat-card__icon stat-card__icon--${accent}`}>{icon}</div>
      <div className="stat-card__body">
        <div className="stat-card__label">{label}</div>
        <div className="stat-card__value">{value}</div>
        {hint ? <div className="stat-card__hint">{hint}</div> : null}
      </div>
    </div>
  );
}
