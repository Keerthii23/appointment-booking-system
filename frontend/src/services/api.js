import { clearSession, expireSession, getSession, saveSession } from './session.js';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api';

export { clearSession, getSession, saveSession };

const request = async (path, options = {}, authenticated = false) => {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const session = getSession();
  if (authenticated && session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (authenticated && response.status === 401) expireSession();
    throw new Error(data.message || 'The request could not be completed.');
  }
  return data;
};

export const checkApiHealth = () => request('/health');

export const registerAccount = (account) =>
  request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(account),
  });

export const loginAccount = (credentials) =>
  request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const createAppointment = (appointmentData) =>
  request('/appointments', {
    method: 'POST',
    body: JSON.stringify(appointmentData),
  }, true);

export const getAppointmentsPage = async ({ page = 1, limit = 20, status = '' } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  const response = await request(`/appointments?${params.toString()}`, {}, true);
  return {
    data: Array.isArray(response.data) ? response.data : [],
    pagination: response.pagination || { page, limit, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
  };
};

export const getAppointments = async () => {
  const response = await getAppointmentsPage();
  return response.data;
};

export const getAppointmentAvailability = async (serviceId, date) => {
  const params = new URLSearchParams({ serviceId, date });
  const response = await request(`/appointments/availability?${params.toString()}`);
  return Array.isArray(response.data?.slots) ? response.data.slots : [];
};

export const cancelAppointment = (appointmentId) =>
  request(`/appointments/${encodeURIComponent(appointmentId)}/cancel`, {
    method: 'PATCH',
  }, true);

export const getAdminAppointmentsPage = async ({ page = 1, limit = 20, status = '', fromDate = '', toDate = '' } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  if (fromDate) params.set('fromDate', fromDate);
  if (toDate) params.set('toDate', toDate);
  const response = await request(`/admin/appointments?${params.toString()}`, {}, true);
  return {
    data: Array.isArray(response.data) ? response.data : [],
    pagination: response.pagination || { page, limit, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
  };
};

export const getAdminAppointments = async (status = '') => {
  const response = await getAdminAppointmentsPage({ status });
  return response.data;
};

export const getAdminAppointmentSummary = async () => {
  const response = await request('/admin/appointments/summary', {}, true);
  return response.data || { total: 0, active: 0, byStatus: { Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 } };
};

export const updateAdminAppointmentStatus = (appointmentId, status) =>
  request(`/admin/appointments/${encodeURIComponent(appointmentId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  }, true);

export const downloadAdminAppointmentsCsv = async ({
  status = '',
  fromDate = '',
  toDate = ''
} = {}) => {
  const params = new URLSearchParams();

  if (status) params.set('status', status);
  if (fromDate) params.set('fromDate', fromDate);
  if (toDate) params.set('toDate', toDate);

  const session = getSession();
  const headers = {};

  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/admin/appointments/export.csv?${params.toString()}`,
    { headers }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    if (response.status === 401) expireSession();

    throw new Error(data.message || 'Unable to export appointments.');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'appointments.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
