import client from './client.js';

/**
 * Customer API calls. Paths match the backend contract exactly.
 */

/** List customers, newest first. */
export async function listCustomers() {
  const { data } = await client.get('/customers');
  return data;
}

/** Get a single customer by id. */
export async function getCustomer(id) {
  const { data } = await client.get(`/customers/${id}`);
  return data;
}

/**
 * Create a customer.
 * @param {Object} payload CustomerCreate
 */
export async function createCustomer(payload) {
  const { data } = await client.post('/customers', payload);
  return data;
}

/** Delete a customer. Resolves to undefined on success (204). */
export async function deleteCustomer(id) {
  await client.delete(`/customers/${id}`);
}
