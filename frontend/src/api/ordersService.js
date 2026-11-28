/** Order module: calls to the /orders endpoints (FR4, FR5). */
import { request } from './client.js';

/** Return the order history (newest first). */
export async function getOrders() {
  const data = await request('/orders');
  return data.orders;
}

/** Create an order. @param {{ user_id: number, product_id: number, quantity: number }} order */
export function createOrder(order) {
  return request('/orders', { method: 'POST', body: order });
}

/** Return the invoice of an order (customer, items with names and prices, and total). */
export function getInvoice(orderId) {
  return request(`/orders/${orderId}/invoice`);
}

/**
 * Administrators see every order; customers only see their own.
 * @param {Array} orders - Orders returned by the API.
 * @param {{ user_id: number, role: string } | null} user - Authenticated user.
 */
export function filterOrdersForUser(orders, user) {
  if (!user) {
    return [];
  }
  return user.role === 'admin' ? orders : orders.filter((order) => order.user_id === user.user_id);
}
