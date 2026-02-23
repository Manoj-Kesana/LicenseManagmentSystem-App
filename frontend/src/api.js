const BASE = '';

function getToken() {
  return localStorage.getItem('token');
}

export async function api(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(BASE + url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || (Array.isArray(data.detail) ? data.detail.map((d) => d.msg || d).join(', ') : data.detail) || 'Request failed';
    throw new Error(typeof msg === 'string' ? msg : 'Request failed');
  }
  return data;
}

// Auth
export const auth = {
  adminLogin: (email, password) => api('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  customerLogin: (email, password) => api('/api/customer/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  customerSignup: (body) => api('/api/customer/signup', { method: 'POST', body: JSON.stringify(body) }),
};

// Build query string, omitting undefined/empty so backend gets no param
function queryString(params) {
  const clean = Object.fromEntries(
    Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== '')
  )
  const q = new URLSearchParams(clean).toString()
  return q ? '?' + q : ''
}

// Admin
export const admin = {
  dashboard: () => api('/api/v1/admin/dashboard'),
  customers: (params) => api('/api/v1/admin/customers' + queryString(params)),
  getCustomer: (id) => api(`/api/v1/admin/customers/${id}`),
  createCustomer: (body) => api('/api/v1/admin/customers', { method: 'POST', body: JSON.stringify(body) }),
  updateCustomer: (id, body) => api(`/api/v1/admin/customers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCustomer: (id) => api(`/api/v1/admin/customers/${id}`, { method: 'DELETE' }),
  packs: (params) => api('/api/v1/admin/subscription-packs' + queryString(params)),
  createPack: (body) => api('/api/v1/admin/subscription-packs', { method: 'POST', body: JSON.stringify(body) }),
  updatePack: (id, body) => api(`/api/v1/admin/subscription-packs/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePack: (id) => api(`/api/v1/admin/subscription-packs/${id}`, { method: 'DELETE' }),
  subscriptions: (params) => api('/api/v1/admin/subscriptions' + queryString(params)),
  approveSubscription: (id) => api(`/api/v1/admin/subscriptions/${id}/approve`, { method: 'POST' }),
  activateSubscription: (id) => api(`/api/v1/admin/subscriptions/${id}/activate`, { method: 'POST' }),
  assignSubscription: (customerId, packId) => api(`/api/v1/admin/customers/${customerId}/assign-subscription`, { method: 'POST', body: JSON.stringify({ pack_id: packId }) }),
  unassignSubscription: (customerId, subscriptionId) => api(`/api/v1/admin/customers/${customerId}/subscription/${subscriptionId}`, { method: 'DELETE' }),
};

// Customer self-service
export const customer = {
  getSubscription: () => api('/api/v1/customer/subscription'),
  getPacks: () => api('/api/v1/customer/packs'),
  requestSubscription: (sku) => api('/api/v1/customer/subscription', { method: 'POST', body: JSON.stringify({ sku }) }),
  deactivateSubscription: () => api('/api/v1/customer/subscription', { method: 'DELETE' }),
  subscriptionHistory: (params) => api('/api/v1/customer/subscription-history' + queryString(params)),
};
