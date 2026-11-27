/** Small helper functions and constants shared by several components. */

/** Same email pattern used by the backend schemas (app/schemas.py). */
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Products with this stock or less are shown as "low stock". */
export const LOW_STOCK_THRESHOLD = 5;

/** Format a number as a currency amount, for example 1500 -> "$1,500.00". */
export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

/** Build a { user_id: name } dictionary to show customer names instead of ids. */
export function buildUserNameMap(users) {
  return Object.fromEntries(users.map((user) => [user.user_id, user.name]));
}
