// src/api/wardenApi.js
import api from './axios';

export const wardenApi = {
  // Overview/Dashboard
  getOverview: () => api.get('/warden/overview'),
  getDashboard: () => api.get('/warden/overview'),

  // Profile
  getProfile: () => api.get('/warden/profile'),
  updateProfile: (data) => api.put('/warden/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),

  // Students
  getStudents: (params) => api.get('/warden/students', { params }),
  getStudent: (id) => api.get(`/warden/students/${id}`),

  // Gate Passes - Support both ID-based (PATCH) and body-based (POST)
  getGatePasses: (params) => api.get('/warden/gatepasses', { params }),
  approveGatePass: (id, remarks) => api.patch(`/warden/gatepasses/${id}/approve`, { remarks }),
  rejectGatePass: (id, reason) => api.patch(`/warden/gatepasses/${id}/reject`, { reason }),
  approveGatePassLegacy: (id, remarks) => api.post('/warden/gatepass/approve', { gate_pass_id: id, remarks }),
  rejectGatePassLegacy: (id, remarks) => api.post('/warden/gatepass/reject', { gate_pass_id: id, remarks }),

  // Issues/Complaints
  getIssues: (params) => api.get('/warden/issues', { params }),
  updateIssueStatus: (id, status) => api.patch(`/warden/issues/${id}/status`, { status }),
  respondToIssue: (id, response, status) => api.patch(`/warden/issues/${id}/response`, { response, status }),

  // Notices
  getNotices: () => api.get('/notices'),
  createNotice: (data) => api.post('/notices', data),

  // Mess Menu
  getMessMenu: () => api.get('/mess/menu'),
  updateMessMenu: (data) => api.put('/mess/menu', data),

  // Attendance
  getAttendance: (params) => api.get('/warden/attendance', { params }),
  markAttendance: (data) => api.post('/warden/attendance', data),

  // Visitors
  getVisitors: (params) => api.get('/warden/visitors', { params }),
  addVisitor: (data) => api.post('/warden/visitors', data),
  checkoutVisitor: (id) => api.put(`/warden/visitors/${id}/checkout`),
};

export default wardenApi;
