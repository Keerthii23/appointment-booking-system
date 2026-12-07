const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const checkApiHealth = async () => {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error('Failed to reach backend health endpoint');
  }
  return response.json();
};

export const createAppointment = async (appointmentData) => {
  const response = await fetch(`${API_BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(appointmentData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Failed to create appointment.');
  }

  return data;
};

export const getAppointments = async () => {
  const response = await fetch(`${API_BASE_URL}/appointments`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Failed to load appointments.');
  }

  return Array.isArray(data.data) ? data.data : [];
};
