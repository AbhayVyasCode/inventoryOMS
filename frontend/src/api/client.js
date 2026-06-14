import axios from 'axios';

/**
 * Base URL for the backend API.
 *
 * Comes from the build-time Vite env var VITE_API_URL. We never hardcode a
 * deployed URL; the default targets a local backend on port 8000.
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Shared axios instance used by every API module.
const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

/**
 * Normalize an axios error into a consistent Error object whose `.message`
 * is suitable to display directly (e.g. in a toast). It surfaces the
 * backend's FastAPI `{detail: ...}` payload when present.
 *
 * The original axios error is attached as `.original`, and the HTTP status
 * (if any) as `.status`, so callers can branch on specific codes.
 */
export function normalizeError(error) {
  // Request reached the server and it responded with an error status.
  if (error.response) {
    const { status, data } = error.response;
    let message;

    if (data && typeof data === 'object' && 'detail' in data) {
      const detail = data.detail;
      if (typeof detail === 'string') {
        message = detail;
      } else if (Array.isArray(detail)) {
        // FastAPI/Pydantic 422 validation errors come as an array of objects.
        message = detail
          .map((d) => {
            const loc = Array.isArray(d.loc)
              ? d.loc.filter((p) => p !== 'body').join('.')
              : '';
            return loc ? `${loc}: ${d.msg}` : d.msg;
          })
          .filter(Boolean)
          .join('; ');
      } else if (detail != null) {
        message = String(detail);
      }
    }

    if (!message) {
      if (typeof data === 'string' && data.trim()) {
        message = data;
      } else {
        message = `Request failed with status ${status}.`;
      }
    }

    const normalized = new Error(message);
    normalized.status = status;
    normalized.original = error;
    return normalized;
  }

  // Request was made but no response received (network/CORS/timeout).
  if (error.request) {
    const normalized = new Error(
      'Cannot reach the server. Check that the backend is running and reachable.'
    );
    normalized.status = 0;
    normalized.original = error;
    return normalized;
  }

  // Something happened setting up the request.
  const normalized = new Error(error.message || 'Unexpected error.');
  normalized.status = undefined;
  normalized.original = error;
  return normalized;
}

// Reject every failed request with a normalized error so callers get a
// clean, displayable message regardless of the failure mode.
client.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeError(error))
);

export default client;
