/**
 * HTTP client shared by all the API services.
 * It centralizes the base URL, the JSON handling and the error messages,
 * so the components never deal with fetch details.
 */

/** Base URL of the FastAPI backend (configurable with VITE_API_URL). */
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000';

/** Error thrown when the API answers with an error status or cannot be reached. */
export class ApiError extends Error {
  /**
   * @param {string} message - Readable message for the user.
   * @param {number} status - HTTP status code (0 when there was no response).
   */
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Build a readable message from the body of an error response.
 * FastAPI sends { detail: "text" } for business errors (400, 401, 404)
 * and { detail: [ { loc, msg } ] } for validation errors (422).
 */
function extractErrorMessage(body, fallback) {
  if (!body || body.detail === undefined) {
    return fallback;
  }
  if (typeof body.detail === 'string') {
    return body.detail;
  }
  if (Array.isArray(body.detail)) {
    return body.detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : null;
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .join('; ');
  }
  return fallback;
}

/**
 * Send a request to the backend and return the parsed JSON body.
 * @param {string} path - Endpoint path, for example "/products".
 * @param {{ method?: string, body?: object }} [options] - HTTP method and JSON body.
 * @returns {Promise<object>} Parsed response body.
 * @throws {ApiError} When the request fails.
 */
export async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }

  // Some error responses (for example a 500) do not contain JSON.
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, `Request failed (${response.status})`),
      response.status,
    );
  }
  return data;
}
