// src/App.jsx - FINAL CLEAN VERSION
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

// Layout
import { Layout, ProtectedRoute } from './components/Layout';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import NotFound from './pages/NotFound';
import Landing from './pages/Landing';

// Student pages
import StudentHome from './pages/student/StudentHome';
import StudentRoom from './pages/student/StudentRoom';
import StudentFees from './pages/student/StudentFees';
import StudentIssues from './pages/student/StudentIssues';
import StudentGatePass from './pages/student/StudentGatePass';
import StudentMess from './pages/student/StudentMess';
import StudentNotices from './pages/student/StudentNotices';
import StudentProfile from './pages/student/StudentProfile';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudents from './pages/admin/AdminStudents';
import AdminStudentDetail from './pages/admin/AdminStudentDetail';
import AdminRooms from './pages/admin/AdminRooms';
import AdminFees from './pages/admin/AdminFees';
import AdminIssues from './pages/admin/AdminIssues';
import AdminGatePasses from './pages/admin/AdminGatePasses';
import AdminMess from './pages/admin/AdminMess';
import AdminNotices from './pages/admin/AdminNotices';
import AdminWardens from './pages/admin/AdminWardens';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';

// Warden pages
import WardenDashboard from './pages/warden/WardenDashboard';
import WardenStudents from './pages/warden/WardenStudents';
import WardenIssues from './pages/warden/WardenIssues';
import WardenGatePasses from './pages/warden/WardenGatePasses';
import WardenNotices from './pages/warden/WardenNotices';
import WardenMess from './pages/warden/WardenMess';
import WardenProfile from './pages/warden/WardenProfile';

import './index.css';

const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/login', element: <Login /> },
  { path: '/login/:role', element: <Login /> },
  { path: '/register', element: <Register /> },

  // STUDENT ROUTES
  {
    path: '/student',
    element: <ProtectedRoute role="student"><Layout /></ProtectedRoute>,
    children: [
      { index: true, element: <StudentHome /> },
      { path: 'room', element: <StudentRoom /> },
      { path: 'fees', element: <StudentFees /> },
      { path: 'issues', element: <StudentIssues /> },
      { path: 'gatepass', element: <StudentGatePass /> },
      { path: 'mess', element: <StudentMess /> },
      { path: 'notices', element: <StudentNotices /> },
      { path: 'profile', element: <StudentProfile /> },
    ]
  },

  // ADMIN ROUTES
  {
    path: '/admin',
    element: <ProtectedRoute role="admin"><Layout /></ProtectedRoute>,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'students', element: <AdminStudents /> },
      { path: 'students/:id', element: <AdminStudentDetail /> },
      { path: 'rooms', element: <AdminRooms /> },
      { path: 'fees', element: <AdminFees /> },
      { path: 'issues', element: <AdminIssues /> },
      { path: 'gatepasses', element: <AdminGatePasses /> },
      { path: 'mess', element: <AdminMess /> },
      { path: 'notices', element: <AdminNotices /> },
      { path: 'wardens', element: <AdminWardens /> },
      { path: 'reports', element: <AdminReports /> },
      { path: 'settings', element: <AdminSettings /> },
    ]
  },

  // WARDEN ROUTES
  {
    path: '/warden',
    element: <ProtectedRoute role="warden"><Layout /></ProtectedRoute>,
    children: [
      { index: true, element: <WardenDashboard /> },
      { path: 'students', element: <WardenStudents /> },
      { path: 'attendance', element: <WardenDashboard /> },
      { path: 'issues', element: <WardenIssues /> },
      { path: 'gatepasses', element: <WardenGatePasses /> },
      { path: 'notices', element: <WardenNotices /> },
      { path: 'mess', element: <WardenMess /> },
      { path: 'profile', element: <WardenProfile /> },
    ]
  },

  { path: '*', element: <NotFound /> },
]);

function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1A2235',
            color: '#F1F5F9',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '10px',
          },
          success: {
            iconTheme: { primary: '#10B981', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#F43F5E', secondary: '#fff' },
          },
        }}
      />
    </AuthProvider>
  );
}

export default App;