/**
 * Skeleton loaders — shimmering placeholders shown while data loads.
 *
 * These preview the shape of the incoming content (a table, the stat grid),
 * which feels more polished and less jarring than a spinner.
 */

/** A single shimmering bar. */
export function SkeletonBar({ width = '100%', height = 12, style }) {
  return (
    <span
      className="skeleton skeleton-text"
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

/**
 * Table placeholder matching the `.table` layout.
 *
 * @param {number} [rows]
 * @param {string[]} [columns] per-column placeholder widths (length = column count)
 */
export function TableSkeleton({
  rows = 6,
  columns = ['40%', '30%', '20%', '20%'],
}) {
  return (
    <div
      className="table-wrap"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <table className="table">
        <thead>
          <tr>
            {columns.map((_, i) => (
              <th key={i}>
                <SkeletonBar width="55%" height={10} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {columns.map((w, c) => (
                <td key={c}>
                  <SkeletonBar width={w} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Stat-card grid placeholder. */
export function StatGridSkeleton({ count = 5 }) {
  return (
    <div
      className="stat-grid"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div className="stat-card" key={i}>
          <span
            className="skeleton"
            style={{ width: 48, height: 48, borderRadius: 11, flexShrink: 0 }}
          />
          <div className="stat-card__body" style={{ flex: 1 }}>
            <SkeletonBar width="60%" height={11} />
            <SkeletonBar width="45%" height={22} style={{ marginTop: 10 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
