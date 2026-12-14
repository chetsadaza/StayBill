import { API_URL } from './constants';

async function request(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Attach JWT token if present in localStorage
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('staybill-token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'เกิดข้อผิดพลาดในการเรียกข้อมูล');
    }

    return result;
  } catch (error) {
    console.error(`API Fetch Error: ${url}`, error);
    throw error;
  }
}

export const api = {
  // Auth
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  getMe: () => request('/auth/me'),

  // Rooms
  getRooms: (params) => {
    let query = '';
    if (params) {
      const searchParams = new URLSearchParams(params);
      query = `?${searchParams.toString()}`;
    }
    return request(`/rooms${query}`);
  },
  getRoom: (id) => request(`/rooms/${id}`),
  createRoom: (data) => request('/rooms', { method: 'POST', body: data }),
  updateRoom: (id, data) => request(`/rooms/${id}`, { method: 'PUT', body: data }),
  deleteRoom: (id) => request(`/rooms/${id}`, { method: 'DELETE' }),

  // Tenants
  getTenants: (params) => {
    let query = '';
    if (params) {
      const searchParams = new URLSearchParams(params);
      query = `?${searchParams.toString()}`;
    }
    return request(`/tenants${query}`);
  },
  getTenant: (id) => request(`/tenants/${id}`),
  createTenant: (data) => request('/tenants', { method: 'POST', body: data }),
  updateTenant: (id, data) => request(`/tenants/${id}`, { method: 'PUT', body: data }),
  deleteTenant: (id) => request(`/tenants/${id}`, { method: 'DELETE' }),

  // Bills
  getPublicBill: (id) => request(`/public/bills/${id}`),
  getBills: (params) => {
    let query = '';
    if (params) {
      const searchParams = new URLSearchParams(params);
      query = `?${searchParams.toString()}`;
    }
    return request(`/bills${query}`);
  },
  getBill: (id) => request(`/bills/${id}`),
  generateBills: (data) => request('/bills/generate', { method: 'POST', body: data }),
  updateBill: (id, data) => request(`/bills/${id}`, { method: 'PUT', body: data }),
  payBill: (id) => request(`/bills/${id}/pay`, { method: 'PUT' }),
  verifySlip: (id, data) => request(`/bills/${id}/verify-slip`, { method: 'POST', body: data }),
  deleteBill: (id) => request(`/bills/${id}`, { method: 'DELETE' }),

  // Reports
  getSummary: () => request('/reports/summary'),
  getRevenue: (year) => request(`/reports/revenue?year=${year || new Date().getFullYear()}`),

  // Settings
  getPublicBranding: () => request('/public/branding'),
  getSettings: () => request('/settings'),
  updateSettings: (data) => request('/settings', { method: 'PUT', body: data }),
  uploadPaymentQr: (imageBase64) => request('/settings/upload-qr', { method: 'POST', body: { imageBase64 } }),
  deletePaymentQr: () => request('/settings/upload-qr', { method: 'DELETE' }),
  uploadDormitoryLogo: (imageBase64) => request('/settings/upload-logo', { method: 'POST', body: { imageBase64 } }),
  deleteDormitoryLogo: () => request('/settings/upload-logo', { method: 'DELETE' }),
  getIntegrations: () => request('/settings/integrations'),
  updateIntegrations: (data) => request('/settings/integrations', { method: 'PUT', body: data }),
  testLineConnection: (data) => request('/settings/integrations/test-line', { method: 'POST', body: data || {} }),
  testSlipOkConnection: (data) => request('/settings/integrations/test-slipok', { method: 'POST', body: data || {} }),
  unlinkAllLineTenants: () => request('/settings/integrations/unlink-all-line', { method: 'POST' }),

  // LINE Integration
  generateLineToken: (tenantId) => request(`/line/generate-token/${tenantId}`, { method: 'POST' }),
  sendBillToLine: (billId) => request(`/line/send-bill/${billId}`, { method: 'POST' }),
  sendBillImageToLine: (billId, data) => request(`/line/send-bill-image/${billId}`, { method: 'POST', body: data }),

  // Users (Admins)
  getUsers: () => request('/users'),
  createUser: (data) => request('/users', { method: 'POST', body: data }),
  updateUser: (id, data) => request(`/users/${id}`, { method: 'PUT', body: data }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),
};
