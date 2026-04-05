// src/pages/NotFound.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

export function NotFound() {
  return (
    <div className="not-found-page">
      <div className="not-found-content">
        <AlertTriangle size={64} className="not-found-icon" />
        <h1>404</h1>
        <p>Page not found</p>
        <Link to="/" className="btn-primary">
          <Home size={18} />
          <span>Go Home</span>
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
