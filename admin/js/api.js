/* =============================================================================
   ADMIN API CLIENT
   Thin wrapper around fetch(): always sends cookies, always attaches the
   CSRF header on state-changing requests, and normalizes error handling so
   every page can just `await api.get(...)` / `await api.post(...)`.
============================================================================= */

const api = (() => {
  let csrfToken = null;

  function setCsrfToken(token) {
    csrfToken = token;
  }

  async function request(method, path, body, isFormData = false) {
    const headers = {};
    if (!isFormData) headers['Content-Type'] = 'application/json';
    if (csrfToken && !['GET', 'HEAD'].includes(method)) headers['x-csrf-token'] = csrfToken;

    const res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });

    let payload = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await res.json().catch(() => null);
    }

    if (!res.ok) {
      const message = (payload && payload.message) || `Request failed (${res.status})`;
      const err = new Error(message);
      err.status = res.status;
      err.errors = payload && payload.errors;
      throw err;
    }

    return payload;
  }

  return {
    setCsrfToken,
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    del: (path) => request('DELETE', path),
    uploadFiles: (folder, files) => {
      const fd = new FormData();
      fd.append('folder', folder);
      Array.from(files).forEach((f) => fd.append('files', f));
      return request('POST', '/admin/media/upload', fd, true);
    },
  };
})();
