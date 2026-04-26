async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message ?? 'Request failed');
    error.status = response.status;
    throw error;
  }

  return payload;
}

export const api = {
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  me: (token) => request('/auth/me', { token }),
  dashboard: (token) => request('/dashboard', { token }),
  updateProgress: (token, problemId, body) =>
    request(`/progress/${problemId}`, { method: 'PATCH', token, body }),
  updatePreferences: (token, body) => request('/preferences', { method: 'PATCH', token, body }),
  exportData: (token) => request('/export', { token }),
  importData: (token, body) => request('/import', { method: 'POST', token, body })
};
