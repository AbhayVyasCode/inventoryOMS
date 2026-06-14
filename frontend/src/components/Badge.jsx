/**
 * Badge — small status pill.
 *
 * @param {('default'|'success'|'warning'|'danger'|'info')} [tone]
 */
export default function Badge({ tone = 'default', children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

/**
 * Derive a stock badge from a product's quantity and threshold.
 * - quantity <= 0          -> "Out of stock" (danger)
 * - quantity <= threshold  -> "Low stock"   (warning)
 * - otherwise              -> "In stock"    (success)
 */
export function StockBadge({ quantity, threshold = 10 }) {
  const qty = Number(quantity);
  if (qty <= 0) {
    return <Badge tone="danger">Out of stock</Badge>;
  }
  if (qty <= Number(threshold)) {
    return <Badge tone="warning">Low stock</Badge>;
  }
  return <Badge tone="success">In stock</Badge>;
}

/** Order status badge: confirmed (success) / cancelled (danger). */
export function StatusBadge({ status }) {
  const tone =
    status === 'cancelled' ? 'danger' : status === 'confirmed' ? 'success' : 'info';
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : '—';
  return <Badge tone={tone}>{label}</Badge>;
}
