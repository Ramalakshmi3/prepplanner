// All server calls live here. Adds the JWT and the user's timezone to every request.
const TOKEN_KEY = 'pp_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(path, { method = 'GET', body } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    // Minutes ahead of UTC (India = 330) so the server knows where "today" starts
    'X-TZ-Offset': String(-new Date().getTimezoneOffset()),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. Is the API running?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    err.fieldErrors = data.errors || [];
    throw err;
  }
  return data;
}

const toQuery = (params) => {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return qs ? `?${qs}` : '';
};

export const api = {
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  me: () => request('/auth/me'),

  listTopics: (params = {}) => request(`/topics${toQuery(params)}`),
  dueTopics: () => request('/topics/due'),
  createTopic: (b) => request('/topics', { method: 'POST', body: b }),
  updateTopic: (id, b) => request(`/topics/${id}`, { method: 'PUT', body: b }),
  deleteTopic: (id) => request(`/topics/${id}`, { method: 'DELETE' }),
  reviewTopic: (id, rating) => request(`/topics/${id}/review`, { method: 'POST', body: { rating } }),

  stats: () => request('/stats'),
};
