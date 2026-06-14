import client from './client.js';

/**
 * Dashboard API calls.
 */

/**
 * Fetch the dashboard summary.
 * @returns {Promise<Object>} {
 *   total_products, total_customers, total_orders, low_stock_count,
 *   total_inventory_value, low_stock_products, recent_orders
 * }
 */
export async function getDashboardSummary() {
  const { data } = await client.get('/dashboard/summary');
  return data;
}
