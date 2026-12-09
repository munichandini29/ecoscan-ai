import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'https://ecoscan-ai-z9xn.onrender.com'
).replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60s timeout for Render wake-up & multi-user upload queue
});

export const checkHealth = async () => {
  const res = await api.get('/api/health');
  return res.data;
};

export const fetchReports = async (userId = null, status = null) => {
  const params = {};
  if (userId) params.user_id = userId;
  if (status && status !== 'All') params.status = status;
  const res = await api.get('/api/reports', { params });
  return res.data;
};

export const analyzeImage = async (formData) => {
  const res = await api.post('/api/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const verifyCleanupProof = async (reportId, formData) => {
  const res = await api.post(`/api/reports/${reportId}/verify-cleanup`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const updateReportStatus = async (reportId, payload) => {
  const res = await api.patch(`/api/reports/${reportId}`, payload);
  return res.data;
};

export const deleteReport = async (reportId, userId = null) => {
  const params = userId ? { user_id: userId } : {};
  const res = await api.delete(`/api/reports/${reportId}`, { params });
  return res.data;
};

export default api;