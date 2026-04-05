// src/api/studentApi.js
import api from './axios';

export const studentApi = {
  // Dashboard
  getDashboard: () => api.get('/student/dashboard'),

  // Profile
  getProfile: () => api.get('/student/profile'),
  updateProfile: (data) => api.put('/student/profile', data),
  changePassword: (data) => api.patch('/student/profile/password', data),
  uploadPhoto: (formData) => api.post('/student/upload-photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),

  // Room
  getRoom: () => api.get('/student/room'),

  // Fees
  getFees: () => api.get('/student/fees'),

  // Issues/Complaints
  getIssues: () => api.get('/student/complaints'),
  getComplaints: () => api.get('/student/complaints'),
  createIssue: (formData) => api.post('/student/complaints', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  createComplaint: (formData) => api.post('/student/complaints', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),

  // Gate Pass
  getGatePasses: () => api.get('/student/gatepasses'),
  createGatePass: (data) => api.post('/student/gatepasses', data),
  cancelGatePass: (id) => api.delete(`/student/gatepasses/${id}`),

  // Notices
  getNotices: () => api.get('/student/notices'),
  markNoticeRead: (id) => api.patch(`/student/notices/${id}/read`),

  // Attendance
  getAttendance: (params) => api.get('/student/attendance', { params }),

  // ID Card
  getIdCard: () => api.get('/student/idcard'),

  // Mess Menu
  getMessMenu: () => api.get('/student/mess-menu'),
};

export default studentApi;
