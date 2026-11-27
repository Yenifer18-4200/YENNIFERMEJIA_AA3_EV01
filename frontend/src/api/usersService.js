/** User module: calls to the /users endpoints (FR1). */
import { request } from './client.js';

/**
 * Validate the credentials and return the authenticated user.
 * @param {{ email: string, password: string }} credentials
 */
export async function loginUser(credentials) {
  const data = await request('/users/login', { method: 'POST', body: credentials });
  return data.user;
}

/** Register a new user. @param {{ name: string, email: string, password: string, role: string }} user */
export async function registerUser(user) {
  const data = await request('/users', { method: 'POST', body: user });
  return data.user;
}

/** Return the list of users (the API never sends passwords). */
export async function getUsers() {
  const data = await request('/users');
  return data.users;
}

/** Update the name and/or the role of a user. */
export function updateUser(userId, changes) {
  return request(`/users/${userId}`, { method: 'PUT', body: changes });
}

/** Delete a user by its identifier. */
export function deleteUser(userId) {
  return request(`/users/${userId}`, { method: 'DELETE' });
}
