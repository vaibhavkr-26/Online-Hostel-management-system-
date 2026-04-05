// src/components/Layout/Layout.jsx
import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useSocket } from '../../hooks/useSocket';

export function Layout() {
  useSocket();

  useEffect(() => {
    document.body.classList.add('app-shell');
    return () => {
      document.body.classList.remove('app-shell');
    };
  }, []);

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        <Topbar />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
