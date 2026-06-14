import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getDashboardSummary } from '../api/dashboard.js';
import { useToast } from '../context/ToastContext.jsx';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { TableSkeleton, StatGridSkeleton } from '../components/Skeleton.jsx';
import { StockBadge, StatusBadge } from '../components/Badge.jsx';
import { formatCurrency, formatDateTime } from '../utils/format.js';
import {
  ProductsIcon,
  CustomersIcon,
  OrdersIcon,
  AlertIcon,
  DollarIcon,
} from '../components/icons.jsx';

/**
 * Dashboard page.
 *
 * Shows summary stat cards, a low-stock products table, and the most recent
 * orders. Loading renders shape-matching skeletons; errors offer a retry.
 */
export default function Dashboard() {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await getDashboardSummary();
      setData(summary);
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

  const summary = data || {};
  const lowStock = summary.low_stock_products || [];
  const recentOrders = summary.recent_orders || [];
  const lowStockCount = summary.low_stock_count ?? 0;

  return (
    <div className="page">
      <div className="page-head">
        <div className="page-head__text">
          <h2>Overview</h2>
          <p className="page-head__subtitle">
            A snapshot of your inventory and recent activity.
          </p>
        </div>
      </div>

      {loading ? (
        <>
          <StatGridSkeleton count={5} />
          <div className="dash-grid">
            <section className="card">
              <div className="card__header">
                <h3 className="card__title">Low Stock Products</h3>
              </div>
              <div className="card__body card__body--flush">
                <TableSkeleton rows={5} columns={['40%', '30%', '15%', '25%']} />
              </div>
            </section>
            <section className="card">
              <div className="card__header">
                <h3 className="card__title">Recent Orders</h3>
              </div>
              <div className="card__body card__body--flush">
                <TableSkeleton rows={5} columns={['18%', '42%', '20%', '20%']} />
              </div>
            </section>
          </div>
        </>
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={load}
          title="Couldn't load the dashboard"
        />
      ) : (
        <>
          <div className="stat-grid">
            <StatCard
              label="Total Products"
              value={summary.total_products ?? 0}
              accent="indigo"
              icon={<ProductsIcon size={24} />}
            />
            <StatCard
              label="Total Customers"
              value={summary.total_customers ?? 0}
              accent="green"
              icon={<CustomersIcon size={24} />}
            />
            <StatCard
              label="Total Orders"
              value={summary.total_orders ?? 0}
              accent="indigo"
              icon={<OrdersIcon size={24} />}
            />
            <StatCard
              label="Low Stock"
              value={lowStockCount}
              accent="amber"
              icon={<AlertIcon size={24} />}
              hint={lowStockCount > 0 ? 'Needs attention' : 'All good'}
            />
            <StatCard
              label="Inventory Value"
              value={formatCurrency(summary.total_inventory_value)}
              accent="green"
              icon={<DollarIcon size={24} />}
            />
          </div>

          <div className="dash-grid">
            {/* Low stock products */}
            <section className="card">
              <div className="card__header">
                <h3 className="card__title">Low Stock Products</h3>
                <Link to="/app/products" className="btn btn--ghost btn--sm">
                  View all
                </Link>
              </div>
              <div className="card__body card__body--flush">
                {lowStock.length === 0 ? (
                  <EmptyState
                    title="Everything is well stocked"
                    message="No products are at or below their low-stock threshold."
                    icon={<ProductsIcon size={40} />}
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>SKU</th>
                          <th className="num">Qty</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lowStock.map((p) => (
                          <tr key={p.id}>
                            <td className="cell-strong">{p.name}</td>
                            <td>
                              <span className="cell-mono">{p.sku}</span>
                            </td>
                            <td className="num">{p.quantity}</td>
                            <td>
                              <StockBadge
                                quantity={p.quantity}
                                threshold={p.low_stock_threshold}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* Recent orders */}
            <section className="card">
              <div className="card__header">
                <h3 className="card__title">Recent Orders</h3>
                <Link to="/app/orders" className="btn btn--ghost btn--sm">
                  View all
                </Link>
              </div>
              <div className="card__body card__body--flush">
                {recentOrders.length === 0 ? (
                  <EmptyState
                    title="No orders yet"
                    message="Orders you create will appear here."
                    icon={<OrdersIcon size={40} />}
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Customer</th>
                          <th className="num">Total</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentOrders.map((o) => (
                          <tr
                            key={o.id}
                            className="is-clickable"
                            onClick={() => navigate(`/app/orders/${o.id}`)}
                          >
                            <td className="cell-strong">#{o.id}</td>
                            <td>
                              <div>{o.customer_name || '—'}</div>
                              <div className="cell-muted" style={{ fontSize: 12 }}>
                                {formatDateTime(o.created_at)}
                              </div>
                            </td>
                            <td className="num">
                              {formatCurrency(o.total_amount)}
                            </td>
                            <td>
                              <StatusBadge status={o.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
