/** Product module: calls to the /products endpoints (FR2, FR6). */
import { request } from './client.js';

/** Return the list of products. */
export async function getProducts() {
  const data = await request('/products');
  return data.products;
}

/** Create a product. @param {{ name: string, price: number, stock: number }} product */
export function createProduct(product) {
  return request('/products', { method: 'POST', body: product });
}

/** Update the price and/or the stock of a product (the API does not change the name). */
export function updateProduct(productId, changes) {
  return request(`/products/${productId}`, { method: 'PUT', body: changes });
}

/** Delete a product by its identifier. */
export function deleteProduct(productId) {
  return request(`/products/${productId}`, { method: 'DELETE' });
}
