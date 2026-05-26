const DEFAULT_API_URL = 'https://onlineclothesthriftingsystem-backend.onrender.com/api';
const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/$/, '');
const API_ORIGIN = API_URL.replace(/\/api$/, '');

export function assetUrl(url) {
  if (!url) return '';
  return url.startsWith('/uploads') ? `${API_ORIGIN}${url}` : url;
}

export function getSession() {
  try {
    const raw = localStorage.getItem('purana-session');
    return raw ? JSON.parse(raw) : null;
  } catch (_error) {
    localStorage.removeItem('purana-session');
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem('purana-session', JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem('purana-session');
}

async function request(path, options = {}) {
  const session = getSession();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (session?.token) {
    headers.set('Authorization', `Bearer ${session.token}`);
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

export const api = {
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  signup: (payload) => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (payload) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
  products: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, value]) => value !== '' && value != null)
    ).toString();
    return request(`/products${query ? `?${query}` : ''}`);
  },
  recommendations: (limit = 6) => request(`/products/recommendations/mine?limit=${limit}`),
  graphRecommendations: (limit = 4) => request(`/products/graph-recommendations/mine?limit=${limit}`),
  systemGraphIntelligence: (limit = 4) => request(`/products/system-graph-intelligence/mine?limit=${limit}`),
  sellerProducts: () => request('/products/mine'),
  createProduct: (formData) => request('/products', { method: 'POST', body: formData }),
  updateProductDescription: (id, description) =>
    request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify({ description }) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  orders: () => request('/orders/mine'),
  adminSummary: () => request('/admin/summary'),
  adminDeleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  placeOrder: (payload) => request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  cancelOrder: (id) => request(`/orders/${id}/cancel`, { method: 'PATCH' }),
  updateOrderStatus: (id, status) =>
    request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
};
