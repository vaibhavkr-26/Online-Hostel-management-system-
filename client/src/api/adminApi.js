// src/api/adminApi.js
import api from './axios';

export const adminApi = {
  // Dashboard
  getDashboard: () => api.get('/admin/dashboard'),

  // Students
  getStudents: (params) => api.get('/admin/students', { params }),
  getStudent: (id) => api.get(`/admin/students/${id}`),
  createStudent: (data) => api.post('/admin/students', data),
  updateStudent: (id, data) => api.put(`/admin/students/${id}`, data),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),
  exportStudents: () => api.get('/admin/reports/export?type=students', { responseType: 'blob' }),

  // Rooms
  getRooms: (params) => api.get('/admin/rooms', { params }),
  createRoom: (data) => api.post('/admin/rooms', data),
  updateRoom: (id, data) => api.put(`/admin/rooms/${id}`, data),
  deleteRoom: (id) => api.delete(`/admin/rooms/${id}`),

  // Fees
  getFees: (params) => api.get('/admin/fees', { params }),
  createFee: (data) => api.post('/admin/fees', data),
  updateFee: (id, data) => api.put(`/admin/fees/${id}`, data),
  generateMonthlyFees: (data) => api.post('/admin/fees/generate', data),
  sendFeeReminder: (id) => api.post(`/admin/fees/${id}/reminder`),

  // Gate Passes
  getGatePasses: (params) => api.get('/admin/gatepasses', { params }),
  approveGatePass: (id) => api.patch(`/admin/gatepasses/${id}/approve`),
  rejectGatePass: (id, reason) => api.patch(`/admin/gatepasses/${id}/reject`, { reason }),
  updateGatePass: (id, data) => api.put(`/admin/gatepasses/${id}`, data),

  // Issues/Complaints
  getIssues: (params) => api.get('/admin/issues', { params }),
  getComplaints: (params) => api.get('/admin/complaints', { params }),
  updateIssue: (id, data) => api.put(`/admin/issues/${id}`, data),
  updateComplaint: (id, data) => api.put(`/admin/complaints/${id}`, data),
  assignIssue: (id, wardenId) => api.patch(`/admin/issues/${id}/assign`, { warden_id: wardenId }),

  // Notices
  getNotices: () => api.get('/notices'),
  createNotice: (data) => api.post('/notices', data),
  updateNotice: (id, data) => api.put(`/notices/${id}`, data),
  deleteNotice: (id) => api.delete(`/notices/${id}`),

  // Wardens
  getWardens: () => api.get('/admin/wardens'),
  createWarden: (data) => api.post('/admin/wardens', data),
  updateWarden: (id, data) => api.put(`/admin/wardens/${id}`, data),
  deleteWarden: (id) => api.delete(`/admin/wardens/${id}`),

  // Reports - Export
  exportReport: (type) => api.get(`/admin/reports/export?type=${type}`, { responseType: 'blob' }),
  exportStudentsReport: () => api.get('/admin/reports/export?type=students', { responseType: 'blob' }),
  exportFeesReport: () => api.get('/admin/reports/export?type=fees', { responseType: 'blob' }),
  exportComplaintsReport: () => api.get('/admin/reports/export?type=complaints', { responseType: 'blob' }),
  exportRoomsReport: () => api.get('/admin/reports/export?type=rooms', { responseType: 'blob' }),

  // Mess Menu
  getMessMenu: () => api.get('/mess/menu'),
  updateMessMenu: (data) => api.put('/mess/menu', data),
  createMessMenu: (data) => api.post('/mess/menu', data),

  // Settings
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
};

export default adminApi;
