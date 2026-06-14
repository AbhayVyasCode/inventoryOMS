import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getOrder, deleteOrder } from '../api/orders.js';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { formatCurrency, formatDateTime } from '../utils/format.js';
import { ArrowLeftIcon, TrashIcon } from '../components/icons.jsx';

/**
 * OrderDetail page — full view of a single order.
 *
 * Shows line items, customer/order metadata and totals. Deleting an order
 * cancels it: the backend restores the ordered stock back to each product
 * before removing the order.
 */
export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const data = await getOrder(id);
      setOrder(data);
    } catch (err) {
      setError(err.message);
      setErrorStatus(err.status ?? null);
      // Surface a toast except for plain 404s, which the page renders inline.
      if (err.status !== 404) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteOrder(id);
      toast.success(`Order #${id} cancelled. Stock has been restored.`);
      navigate('/app/orders');
    } catch (err) {
      toast.error(err.message);
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading)
    return (
      <div className="page">
        <Spinner label="Loading order…" />
      </div>
    );

  if (error) {
    return (
      <div className="page">
        <Link to="/app/orders" className="back-link">
          <ArrowLeftIcon size={16} /> Back to orders
        </Link>
        <ErrorState
          title={errorStatus === 404 ? 'Order not found' : 'Could not load order'}
          message={error}
          onRetry={errorStatus === 404 ? undefined : load}
        />
      </div>
    );
  }

  if (!order) return null;

  const items = order.items || [];
  const itemCount = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="page">
      <Link to="/app/orders" className="back-link">
        <ArrowLeftIcon size={16} /> Back to orders
      </Link>

      <div className="page-head">
        <div className="page-head__text">
          <h2>Order #{order.id}</h2>
          <p className="page-head__subtitle">
            Placed {formatDateTime(order.created_at)}
          </p>
        </div>
        <div className="page-head__actions">
          <StatusBadge status={order.status} />
          {!isCancelled ? (
            <button
              className="btn btn--danger"
              onClick={() => setConfirmOpen(true)}
            >
              <TrashIcon size={17} /> Cancel order
            </button>
          ) : null}
        </div>
      </div>

      <div className="detail-grid">
        {/* Line items */}
        <section className="card">
          <div className="card__header">
            <h3 className="card__title">Line Items</h3>
          </div>
          <div className="card__body card__body--flush">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="num">Unit price</th>
                    <th className="num">Qty</th>
                    <th className="num">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="cell-strong">{it.product_name}</td>
                      <td className="num">{formatCurrency(it.unit_price)}</td>
                      <td className="num">{it.quantity}</td>
                      <td className="num">{formatCurrency(it.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card__body">
              <div className="totals-row">
                <span className="cell-muted">Items</span>
                <span>{itemCount}</span>
              </div>
              <div className="totals-row totals-row--grand">
                <span>Total</span>
                <span>{formatCurrency(order.total_amount)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Order / customer info */}
        <section className="card">
          <div className="card__header">
            <h3 className="card__title">Details</h3>
          </div>
          <div className="card__body">
            <div className="kv">
              <div className="kv__row">
                <span className="kv__key">Customer</span>
                <span className="kv__value">
                  {order.customer_name || '—'}
                </span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Customer ID</span>
                <span className="kv__value">{order.customer_id}</span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Status</span>
                <span className="kv__value">
                  <StatusBadge status={order.status} />
                </span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Created</span>
                <span className="kv__value">
                  {formatDateTime(order.created_at)}
                </span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Total</span>
                <span className="kv__value">
                  {formatCurrency(order.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel order"
        message={
          <>
            Cancel and delete <strong>order #{order.id}</strong>? The ordered
            stock will be restored to each product. This cannot be undone.
          </>
        }
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => (deleting ? null : setConfirmOpen(false))}
      />
    </div>
  );
}
