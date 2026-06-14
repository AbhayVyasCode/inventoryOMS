import client from './client.js';

/**
 * Order API calls. Paths match the backend contract exactly.
 */

/** List orders, newest first (includes nested items and customer_name). */
export async function listOrders() {
  const { data } = await client.get('/orders');
  return data;
}

/** Get a single order by id. */
export async function getOrder(id) {
  const { data } = await client.get(`/orders/${id}`);
  return data;
}

/**
 * Create an order.
 * @param {{ customer_id: number, items: Array<{product_id:number, quantity:number}> }} payload
 */
export async function createOrder(payload) {
  const { data } = await client.post('/orders', payload);
  return data;
}

/**
 * Delete / cancel an order. The backend restores stock for the order's
 * items before deletion. Resolves to undefined on success (204).
 */
export async function deleteOrder(id) {
  await client.delete(`/orders/${id}`);
}
