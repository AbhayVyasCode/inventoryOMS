import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listOrders, createOrder } from '../api/orders.js';
import { listProducts } from '../api/products.js';
import { listCustomers } from '../api/customers.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import Spinner from '../components/Spinner.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { formatCurrency, formatDateTime, round2 } from '../utils/format.js';
import { PlusIcon, TrashIcon, OrdersIcon } from '../components/icons.jsx';

// A single editable line in the order builder.
function newLine() {
  return { key: Math.random().toString(36).slice(2), product_id: '', quantity: '1' };
}

/**
 * Orders page — list orders and create new ones via a builder modal.
 *
 * The create modal lets the user pick a customer and add one or more line
 * items (product + quantity). It shows a live total preview and a client-side
 * stock hint per line. The backend is the source of truth for stock and
 * pricing; insufficient-stock errors (HTTP 400) surface as toasts.
 */
export default function Orders() {
  const toast = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Reference data for the builder.
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);

  // Builder modal state.
  const [builderOpen, setBuilderOpen] = useState(false);
  const [refLoading, setRefLoading] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [lines, setLines] = useState([newLine()]);
  const [builderError, setBuilderError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const productById = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(String(p.id), p));
    return map;
  }, [products]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listOrders();
      setOrders(data);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  // Load reference data (products + customers) when the builder opens.
  const openBuilder = async () => {
    setBuilderOpen(true);
    setCustomerId('');
    setLines([newLine()]);
    setBuilderError('');
    setRefLoading(true);
    try {
      const [prods, custs] = await Promise.all([
        listProducts(),
        listCustomers(),
      ]);
      setProducts(prods);
      setCustomers(custs);
      if (custs.length === 0) {
        setBuilderError('Add a customer before creating an order.');
      } else if (prods.length === 0) {
        setBuilderError('Add a product before creating an order.');
      }
    } catch (err) {
      setBuilderError(err.message);
      toast.error(err.message);
    } finally {
      setRefLoading(false);
    }
  };

  const closeBuilder = () => {
    if (submitting) return;
    setBuilderOpen(false);
  };

  // --- Line editing --------------------------------------------------------
  const updateLine = (key, patch) => {
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...patch } : l))
    );
  };
  const addLine = () => setLines((prev) => [...prev, newLine()]);
  const removeLine = (key) =>
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));

  // Live total preview using current product prices.
  const totalPreview = useMemo(() => {
    let total = 0;
    for (const line of lines) {
      const product = productById.get(String(line.product_id));
      const qty = Number(line.quantity);
      if (product && Number.isFinite(qty) && qty > 0) {
        total += Number(product.price) * qty;
      }
    }
    return round2(total);
  }, [lines, productById]);

  // Per-line stock hint.
  const lineHint = (line) => {
    const product = productById.get(String(line.product_id));
    if (!product) return null;
    const qty = Number(line.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { tone: 'bad', text: 'Quantity must be at least 1.' };
    }
    if (qty > product.quantity) {
      return {
        tone: 'bad',
        text: `Only ${product.quantity} in stock.`,
      };
    }
    // Ordering the entire remaining stock is allowed but worth flagging, as it
    // leaves the product at zero on hand.
    if (qty === product.quantity) {
      return {
        tone: 'warn',
        text: `Uses all ${product.quantity} in stock · ${formatCurrency(
          product.price
        )} each`,
      };
    }
    return {
      tone: 'ok',
      text: `${product.quantity} in stock · ${formatCurrency(
        product.price
      )} each`,
    };
  };

  // --- Submit --------------------------------------------------------------
  const validateBuilder = () => {
    if (!customerId) return 'Please select a customer.';
    const filled = lines.filter((l) => l.product_id);
    if (filled.length === 0) return 'Add at least one line item.';
    for (const line of filled) {
      const qty = Number(line.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        return 'Every line item needs a quantity of at least 1.';
      }
    }
    // Detect duplicate products (combine into one line for clarity).
    const ids = filled.map((l) => String(l.product_id));
    if (new Set(ids).size !== ids.length) {
      return 'Each product can only appear once — combine duplicate lines.';
    }
    return '';
  };

  const submitOrder = async (e) => {
    e.preventDefault();
    const validationMsg = validateBuilder();
    if (validationMsg) {
      setBuilderError(validationMsg);
      return;
    }
    setBuilderError('');

    const payload = {
      customer_id: Number(customerId),
      items: lines
        .filter((l) => l.product_id)
        .map((l) => ({
          product_id: Number(l.product_id),
          quantity: Number(l.quantity),
        })),
    };

    setSubmitting(true);
    try {
      const created = await createOrder(payload);
      toast.success(`Order #${created.id} created.`);
      setBuilderOpen(false);
      await load();
    } catch (err) {
      // 400 -> insufficient stock / invalid; 404 -> missing customer/product.
      setBuilderError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // --- Render --------------------------------------------------------------
  const renderBody = () => {
    if (loading)
      return (
        <TableSkeleton
          rows={6}
          columns={['12%', '30%', '12%', '16%', '15%', '15%']}
        />
      );
    if (error) {
      return (
        <ErrorState
          message={error}
          onRetry={load}
          title="Couldn't load orders"
        />
      );
    }
    if (orders.length === 0) {
      return (
        <EmptyState
          title="No orders yet"
          message="Create an order to reduce stock and record a sale."
          icon={<OrdersIcon size={40} />}
          action={
            <button className="btn btn--primary" onClick={openBuilder}>
              <PlusIcon size={18} /> Create Order
            </button>
          }
        />
      );
    }
    return (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th className="num">Items</th>
              <th className="num">Total</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                className="is-clickable"
                onClick={() => navigate(`/app/orders/${o.id}`)}
              >
                <td className="cell-strong">#{o.id}</td>
                <td>{o.customer_name || '—'}</td>
                <td className="num">
                  {(o.items || []).reduce(
                    (sum, it) => sum + Number(it.quantity || 0),
                    0
                  )}
                </td>
                <td className="num">{formatCurrency(o.total_amount)}</td>
                <td>
                  <StatusBadge status={o.status} />
                </td>
                <td className="cell-muted">{formatDateTime(o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const canSubmit =
    !submitting &&
    !refLoading &&
    customers.length > 0 &&
    products.length > 0;

  return (
    <div className="page">
      <div className="page-head">
        <div className="page-head__text">
          <div className="page-head__title-row">
            <h2>Orders</h2>
            {!loading && !error ? (
              <span className="count-pill">{orders.length}</span>
            ) : null}
          </div>
          <p className="page-head__subtitle">
            Create orders and review past sales. Click a row for details.
          </p>
        </div>
        <div className="page-head__actions">
          <button className="btn btn--primary" onClick={openBuilder}>
            <PlusIcon size={18} /> Create Order
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card__body card__body--flush">{renderBody()}</div>
      </div>

      <Modal
        open={builderOpen}
        onClose={closeBuilder}
        title="Create Order"
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={closeBuilder}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="order-form"
              className="btn btn--primary"
              disabled={!canSubmit}
            >
              {submitting ? <Spinner inline /> : null}
              Create order
            </button>
          </>
        }
      >
        {refLoading ? (
          <Spinner label="Loading customers and products…" />
        ) : (
          <form id="order-form" className="form" onSubmit={submitOrder} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="o-customer">
                Customer<span className="req">*</span>
              </label>
              <select
                id="o-customer"
                className="select"
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setBuilderError('');
                }}
                disabled={customers.length === 0}
              >
                <option value="">Select a customer…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field__label">
                Line items<span className="req">*</span>
              </label>
              <div className="line-items">
                {lines.map((line) => {
                  const hint = lineHint(line);
                  return (
                    <div key={line.key}>
                      <div className="line-item">
                        <select
                          className="select"
                          value={line.product_id}
                          aria-label="Product"
                          onChange={(e) => {
                            updateLine(line.key, { product_id: e.target.value });
                            setBuilderError('');
                          }}
                          disabled={products.length === 0}
                        >
                          <option value="">Select a product…</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — {formatCurrency(p.price)}
                            </option>
                          ))}
                        </select>
                        <input
                          className="input"
                          type="number"
                          min="1"
                          step="1"
                          aria-label="Quantity"
                          value={line.quantity}
                          onChange={(e) => {
                            updateLine(line.key, { quantity: e.target.value });
                            setBuilderError('');
                          }}
                        />
                        <button
                          type="button"
                          className="line-item__remove"
                          aria-label="Remove line item"
                          title="Remove"
                          onClick={() => removeLine(line.key)}
                          disabled={lines.length === 1}
                        >
                          <TrashIcon size={17} />
                        </button>
                      </div>
                      {hint ? (
                        <div className={`line-hint line-hint--${hint.tone}`}>
                          {hint.text}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm mt-16"
                onClick={addLine}
                disabled={products.length === 0}
              >
                <PlusIcon size={16} /> Add line item
              </button>
            </div>

            {builderError ? (
              <span className="field__error">{builderError}</span>
            ) : null}

            <div className="order-total">
              <span className="order-total__label">Estimated total</span>
              <span className="order-total__value">
                {formatCurrency(totalPreview)}
              </span>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
