import client from './client.js';

/**
 * Product API calls. Paths match the backend contract exactly.
 */

/**
 * List products, newest first.
 * @param {{ search?: string, lowStock?: boolean }} [opts]
 * @returns {Promise<Array>} list of ProductOut
 */
export async function listProducts(opts = {}) {
  const params = {};
  if (opts.search) params.search = opts.search;
  if (opts.lowStock) params.low_stock = true;
  const { data } = await client.get('/products', { params });
  return data;
}

/** Get a single product by id. */
export async function getProduct(id) {
  const { data } = await client.get(`/products/${id}`);
  return data;
}

/**
 * Create a product.
 * @param {Object} payload ProductCreate
 */
export async function createProduct(payload) {
  const { data } = await client.post('/products', payload);
  return data;
}

/**
 * Update a product (partial).
 * @param {number} id
 * @param {Object} payload ProductUpdate
 */
export async function updateProduct(id, payload) {
  const { data } = await client.put(`/products/${id}`, payload);
  return data;
}

/** Delete a product. Resolves to undefined on success (204). */
export async function deleteProduct(id) {
  await client.delete(`/products/${id}`);
}
