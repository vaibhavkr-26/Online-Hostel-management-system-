/**
 * PortalSummarySection.jsx
 * 
 * A reusable, accessible, responsive "Portal Summary" UI component.
 * Surfaces key student services, status badges, Today's Mess Menu, and Fees CTA.
 * 
 * This file contains:
 *   Part A — React component (Tailwind CSS, with plain CSS fallback comments)
 *   Part B — Plain HTML/CSS + vanilla JS injector (at bottom, in comments)
 * 
 * @version 1.0.0
 */

import React, { useEffect, useRef, useState } from 'react';

// ============================================================================
// PART A — REACT COMPONENT
// ============================================================================

/**
 * Example data structure for the component
 */
export const exampleData = {
  services: [
    { id: 'mess', label: 'Mess Menu', status: 'active', meta: 'Full board', icon: '/icons/mess.svg' },
    { id: 'gate', label: 'Gate Pass', status: 'pending', meta: '1 PENDING', icon: '/icons/gate.svg' },
    { id: 'complaint', label: 'Complaints', status: 'active', meta: '1 ACTIVE', icon: '/icons/complaint.svg' },
    { id: 'wifi', label: 'Wi‑Fi', status: 'active', meta: 'ACTIVE', icon: '/icons/wifi.svg' }
  ],
  todayMenu: {
    day: 'Saturday',
    breakfast: 'Aloo Paratha',
    lunch: 'Chole, Rice, Roti',
    dinner: 'Dal Makhani, Naan'
  },
  feesUrl: '/fees'
};

/**
 * PropTypes definition (inline for projects without prop-types package)
 * @typedef {Object} Service
 * @property {string} id
 * @property {string} label
 * @property {'active'|'pending'|'closed'|'inactive'} status
 * @property {string} [meta]
 * @property {string} [icon]
 * 
 * @typedef {Object} TodayMenu
 * @property {string} day
 * @property {string} breakfast
 * @property {string} lunch
 * @property {string} dinner
 * 
 * @typedef {Object} PortalData
 * @property {Service[]} services
 * @property {TodayMenu} [todayMenu]
 * @property {string} [feesUrl]
 */

/**
 * Maps status string to Tailwind badge classes
 * 
 * Plain CSS equivalent (if Tailwind not available):
 *   .badge-active  { background: rgba(16,185,129,0.12); color: #10B981; border: 1px solid rgba(16,185,129,0.25); }
 *   .badge-pending { background: rgba(245,158,11,0.12); color: #F59E0B; border: 1px solid rgba(245,158,11,0.25); }
 *   .badge-closed  { background: rgba(148,163,184,0.1);  color: #94A3B8; border: 1px solid rgba(148,163,184,0.2); }
 */
const getBadgeClass = (status) => {
  const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide border transition-colors';
  
  switch (status?.toLowerCase()) {
    case 'active':
      return `${baseClasses} bg-emerald-500/10 text-emerald-400 border-emerald-500/25`;
    case 'pending':
      return `${baseClasses} bg-amber-500/10 text-amber-400 border-amber-500/25`;
    case 'closed':
    case 'inactive':
      return `${baseClasses} bg-slate-400/10 text-slate-400 border-slate-400/20`;
    default:
      return `${baseClasses} bg-indigo-500/10 text-indigo-400 border-indigo-500/25`;
  }
};

/**
 * Get human-readable status label for screen readers
 */
const getStatusLabel = (status, label) => {
  const statusText = status?.charAt(0).toUpperCase() + status?.slice(1);
  return `${label} status: ${statusText}`;
};

/**
 * Default fallback icons (emoji) if SVG icons not available
 */
const defaultIcons = {
  mess: '🍽️',
  gate: '🚪',
  complaint: '📝',
  wifi: '📶'
};

/**
 * PortalSummarySection Component
 * 
 * @param {Object} props
 * @param {PortalData} props.data - Data object containing services, todayMenu, and feesUrl
 * @param {boolean} props.replaceExisting - If true, replaces existing portal-summary; if false, prevents duplicate
 * @returns {JSX.Element|null}
 */
function PortalSummarySection({ data = exampleData, replaceExisting = false }) {
  const containerRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  // Prevent duplicate mounts and log pathname
  useEffect(() => {
    console.log('[PortalSummary] Current path:', window.location.pathname);

    const existingPortal = document.getElementById('portal-summary');
    
    if (existingPortal && !replaceExisting) {
      console.log('[PortalSummary] Already mounted, skipping duplicate.');
      return;
    }

    if (existingPortal && replaceExisting) {
      console.log('[PortalSummary] Replacing existing portal.');
      existingPortal.remove();
    }

    setMounted(true);
  }, [replaceExisting]);

  /**
   * Helper to update statuses and announce via aria-live
   * Call this when status changes (e.g., from websocket/polling)
   * @param {string} serviceId - The service ID to update
   * @param {string} newStatus - New status value
   * @param {string} [newMeta] - Optional new meta text
   */
  const updateStatus = (serviceId, newStatus, newMeta) => {
    const service = data.services.find(s => s.id === serviceId);
    if (service) {
      const announcement = `${service.label} status updated to ${newStatus}. ${newMeta || ''}`;
      setStatusAnnouncement(announcement);
      
      // Clear announcement after screen reader has time to read it
      setTimeout(() => setStatusAnnouncement(''), 3000);
    }
  };

  // Expose updateStatus to window for external use
  useEffect(() => {
    window.portalSummaryUpdateStatus = updateStatus;
    return () => {
      delete window.portalSummaryUpdateStatus;
    };
  }, [data]);

  if (!mounted) return null;

  const { services = [], todayMenu, feesUrl = '/fees' } = data;

  return (
    <section
      id="portal-summary"
      ref={containerRef}
      className="portal-summary"
      aria-labelledby="portal-summary-heading"
      style={{
        background: 'rgba(17, 24, 39, 0.5)',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        borderRadius: '1rem',
        padding: '1.5rem',
        marginBottom: '1.5rem'
      }}
    >
      {/* Section Heading */}
      <h2
        id="portal-summary-heading"
        style={{
          fontSize: '0.625rem',
          fontWeight: 700,
          letterSpacing: '0.1em',
          color: '#64748B',
          textTransform: 'uppercase',
          marginBottom: '1.25rem',
          marginTop: 0
        }}
      >
        Quick Services
      </h2>

      {/* Aria-live region for status announcements */}
      <div
        aria-live="polite"
        aria-atomic="true"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: 0,
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0
        }}
      >
        {statusAnnouncement}
      </div>

      {/* Services Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1.25rem'
        }}
      >
        {services.map((service) => (
          <article
            key={service.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '1rem',
              background: 'rgba(31, 41, 55, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '0.75rem',
              transition: 'all 0.2s'
            }}
          >
            {/* Icon */}
            <div
              style={{
                flexShrink: 0,
                width: '2.5rem',
                height: '2.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(99, 102, 241, 0.1)',
                borderRadius: '0.5rem',
                fontSize: '1.25rem'
              }}
            >
              <span aria-hidden="true">
                {defaultIcons[service.id] || '📋'}
              </span>
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#E2E8F0',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {service.label}
              </div>
              <div
                style={{
                  fontSize: '0.75rem',
                  color: '#94A3B8'
                }}
              >
                {service.meta}
              </div>
            </div>

            {/* Status Badge */}
            <div aria-live="polite">
              <span
                role="status"
                aria-label={getStatusLabel(service.status, service.label)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '0.125rem 0.625rem',
                  borderRadius: '9999px',
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  border: '1px solid',
                  ...(service.status === 'active' ? {
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: '#10B981',
                    borderColor: 'rgba(16, 185, 129, 0.25)'
                  } : service.status === 'pending' ? {
                    background: 'rgba(245, 158, 11, 0.12)',
                    color: '#F59E0B',
                    borderColor: 'rgba(245, 158, 11, 0.25)'
                  } : {
                    background: 'rgba(148, 163, 184, 0.1)',
                    color: '#94A3B8',
                    borderColor: 'rgba(148, 163, 184, 0.2)'
                  })
                }}
              >
                {service.status?.toUpperCase()}
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* Today's Menu Card */}
      {todayMenu && (
        <article
          aria-labelledby="todays-menu-heading"
          style={{
            padding: '1rem',
            background: 'rgba(245, 158, 11, 0.05)',
            border: '1px solid rgba(245, 158, 11, 0.2)',
            borderRadius: '0.75rem',
            marginBottom: '1.25rem'
          }}
        >
          <h3
            id="todays-menu-heading"
            style={{
              fontSize: '0.625rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: '#F59E0B',
              textTransform: 'uppercase',
              margin: '0 0 0.75rem 0',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <span aria-hidden="true">🍽️</span>
            Today's Menu — {todayMenu.day}
          </h3>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '0.5rem',
              fontSize: '0.875rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.625rem', fontWeight: 500, color: 'rgba(245, 158, 11, 0.7)', marginBottom: '0.125rem' }}>
                Breakfast
              </div>
              <div style={{ color: '#E2E8F0' }}>{todayMenu.breakfast}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.625rem', fontWeight: 500, color: 'rgba(16, 185, 129, 0.7)', marginBottom: '0.125rem' }}>
                Lunch
              </div>
              <div style={{ color: '#E2E8F0' }}>{todayMenu.lunch}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.625rem', fontWeight: 500, color: 'rgba(139, 92, 246, 0.7)', marginBottom: '0.125rem' }}>
                Dinner
              </div>
              <div style={{ color: '#E2E8F0' }}>{todayMenu.dinner}</div>
            </div>
          </div>
        </article>
      )}

      {/* CTA Section */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.75rem'
        }}
      >
        {/* Primary CTA */}
        <a
          href={feesUrl}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.5rem',
            background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
            color: 'white',
            fontWeight: 600,
            fontSize: '0.875rem',
            borderRadius: '0.75rem',
            border: 'none',
            textDecoration: 'none',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.2)',
            transition: 'all 0.2s ease'
          }}
        >
          <span aria-hidden="true">💰</span>
          View Fee Details
        </a>

        {/* Quick Links */}
        <nav
          aria-label="Quick service links"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}
        >
          {[
            { href: '/gatepass', label: 'Gate Pass' },
            { href: '/complaints', label: 'Complaints' },
            { href: '/wifi', label: 'Wi‑Fi' }
          ].map(link => (
            <a
              key={link.href}
              href={link.href}
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.75rem',
                fontWeight: 500,
                color: '#94A3B8',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '0.5rem',
                textDecoration: 'none',
                transition: 'all 0.2s ease'
              }}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

export default PortalSummarySection;

// ============================================================================
// USAGE EXAMPLE (React)
// ============================================================================
/*
import PortalSummarySection, { exampleData } from './PortalSummarySection';

function App() {
  return (
    <main>
      <PortalSummarySection data={exampleData} />
      {/* Rest of app *\/}
    </main>
  );
}

// To update a status dynamically:
window.portalSummaryUpdateStatus('gate', 'active', '0 Pending');
*/


// ============================================================================
// PART B — PLAIN HTML/CSS + VANILLA JS INJECTOR
// ============================================================================
/*

<!-- 
  Portal Summary Section — Plain HTML/CSS Version
  Copy this entire block and include in your HTML page.
  The injector script at the bottom handles insertion logic.
-->

<style>
  /* CSS Variables for theming */
  :root {
    --ps-bg: rgba(17, 24, 39, 0.5);
    --ps-border: rgba(255, 255, 255, 0.05);
    --ps-text: #E2E8F0;
    --ps-text-muted: #94A3B8;
    --ps-text-dim: #64748B;
    --ps-tile-bg: rgba(31, 41, 55, 0.5);
    --ps-tile-hover: rgba(31, 41, 55, 0.8);
    --ps-indigo: #818CF8;
    --ps-emerald: #10B981;
    --ps-amber: #F59E0B;
    --ps-violet: #8B5CF6;
    --ps-focus: #6366F1;
  }

  /* Base container */
  #portal-summary {
    background: var(--ps-bg);
    border: 1px solid var(--ps-border);
    border-radius: 1rem;
    padding: 1.5rem;
    margin-bottom: 1.5rem;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  }

  /* Heading */
  #portal-summary .ps-heading {
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--ps-text-dim);
    text-transform: uppercase;
    margin: 0 0 1.25rem 0;
  }

  /* Screen reader only */
  #portal-summary .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  /* Services grid */
  #portal-summary .ps-services {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
  }

  @media (min-width: 640px) {
    #portal-summary .ps-services {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (min-width: 1024px) {
    #portal-summary .ps-services {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  /* Service tile */
  #portal-summary .ps-tile {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    background: var(--ps-tile-bg);
    border: 1px solid var(--ps-border);
    border-radius: 0.75rem;
    transition: all 0.2s ease;
  }

  #portal-summary .ps-tile:hover {
    background: var(--ps-tile-hover);
    border-color: rgba(255, 255, 255, 0.1);
  }

  #portal-summary .ps-tile:focus-within {
    outline: 2px solid var(--ps-focus);
    outline-offset: 2px;
  }

  #portal-summary .ps-tile-icon {
    flex-shrink: 0;
    width: 2.5rem;
    height: 2.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(99, 102, 241, 0.1);
    border-radius: 0.5rem;
    font-size: 1.25rem;
  }

  #portal-summary .ps-tile-content {
    flex: 1;
    min-width: 0;
  }

  #portal-summary .ps-tile-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--ps-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  #portal-summary .ps-tile-meta {
    font-size: 0.75rem;
    color: var(--ps-text-muted);
  }

  /* Badges */
  #portal-summary .ps-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.125rem 0.625rem;
    border-radius: 9999px;
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    border: 1px solid;
    transition: colors 0.2s;
  }

  #portal-summary .ps-badge--active {
    background: rgba(16, 185, 129, 0.12);
    color: var(--ps-emerald);
    border-color: rgba(16, 185, 129, 0.25);
  }

  #portal-summary .ps-badge--pending {
    background: rgba(245, 158, 11, 0.12);
    color: var(--ps-amber);
    border-color: rgba(245, 158, 11, 0.25);
  }

  #portal-summary .ps-badge--closed {
    background: rgba(148, 163, 184, 0.1);
    color: var(--ps-text-muted);
    border-color: rgba(148, 163, 184, 0.2);
  }

  /* Today's Menu */
  #portal-summary .ps-menu {
    padding: 1rem;
    background: rgba(245, 158, 11, 0.05);
    border: 1px solid rgba(245, 158, 11, 0.2);
    border-radius: 0.75rem;
    margin-bottom: 1.25rem;
  }

  #portal-summary .ps-menu-heading {
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--ps-amber);
    text-transform: uppercase;
    margin: 0 0 0.75rem 0;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  #portal-summary .ps-menu-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.5rem;
    font-size: 0.875rem;
  }

  @media (min-width: 640px) {
    #portal-summary .ps-menu-grid {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  #portal-summary .ps-menu-item-label {
    font-size: 0.625rem;
    font-weight: 500;
    margin-bottom: 0.125rem;
  }

  #portal-summary .ps-menu-item-label--breakfast { color: rgba(245, 158, 11, 0.7); }
  #portal-summary .ps-menu-item-label--lunch { color: rgba(16, 185, 129, 0.7); }
  #portal-summary .ps-menu-item-label--dinner { color: rgba(139, 92, 246, 0.7); }

  #portal-summary .ps-menu-item-value {
    color: var(--ps-text);
  }

  /* CTA Section */
  #portal-summary .ps-cta {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  @media (min-width: 640px) {
    #portal-summary .ps-cta {
      flex-direction: row;
      align-items: center;
    }
  }

  #portal-summary .ps-cta-primary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    background: linear-gradient(135deg, #6366F1, #8B5CF6);
    color: white;
    font-weight: 600;
    font-size: 0.875rem;
    border-radius: 0.75rem;
    border: none;
    text-decoration: none;
    cursor: pointer;
    box-shadow: 0 4px 14px rgba(99, 102, 241, 0.2);
    transition: all 0.2s ease;
  }

  #portal-summary .ps-cta-primary:hover {
    background: linear-gradient(135deg, #4F46E5, #7C3AED);
    box-shadow: 0 4px 20px rgba(99, 102, 241, 0.3);
  }

  #portal-summary .ps-cta-primary:focus {
    outline: 2px solid var(--ps-indigo);
    outline-offset: 2px;
  }

  #portal-summary .ps-quick-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  #portal-summary .ps-quick-link {
    padding: 0.5rem 1rem;
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--ps-text-muted);
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 0.5rem;
    text-decoration: none;
    transition: all 0.2s ease;
  }

  #portal-summary .ps-quick-link:hover {
    background: rgba(255, 255, 255, 0.1);
    color: white;
  }

  #portal-summary .ps-quick-link:focus {
    outline: 2px solid var(--ps-indigo);
    outline-offset: 1px;
  }
</style>

<!-- Injector Script -->
<script>
(function() {
  'use strict';

  // Example data — replace with your actual data source
  var portalData = {
    services: [
      { id: 'mess', label: 'Mess Menu', status: 'active', meta: 'Full board', icon: '/icons/mess.svg' },
      { id: 'gate', label: 'Gate Pass', status: 'pending', meta: '1 PENDING', icon: '/icons/gate.svg' },
      { id: 'complaint', label: 'Complaints', status: 'active', meta: '1 ACTIVE', icon: '/icons/complaint.svg' },
      { id: 'wifi', label: 'Wi‑Fi', status: 'active', meta: 'ACTIVE', icon: '/icons/wifi.svg' }
    ],
    todayMenu: { day: 'Saturday', breakfast: 'Aloo Paratha', lunch: 'Chole, Rice, Roti', dinner: 'Dal Makhani, Naan' },
    feesUrl: '/fees'
  };

  var defaultIcons = { mess: '🍽️', gate: '🚪', complaint: '📝', wifi: '📶' };

  function getBadgeClass(status) {
    switch ((status || '').toLowerCase()) {
      case 'active': return 'ps-badge ps-badge--active';
      case 'pending': return 'ps-badge ps-badge--pending';
      case 'closed': case 'inactive': return 'ps-badge ps-badge--closed';
      default: return 'ps-badge ps-badge--active';
    }
  }

  function injectPortalSummary(data) {
    // Prevent duplicate injection
    if (document.getElementById('portal-summary')) {
      console.log('[PortalSummary] Already exists, skipping injection.');
      return;
    }

    var path = window.location.pathname;
    console.log('[PortalSummary] Injecting on path:', path);

    // Find insertion point
    var insertionPoint = document.getElementById('between-home-fees')
                      || document.querySelector('main')
                      || document.getElementById('content');

    if (!insertionPoint) {
      console.warn('[PortalSummary] No suitable insertion point found.');
      return;
    }

    // Create section element
    var section = document.createElement('section');
    section.id = 'portal-summary';
    section.setAttribute('aria-labelledby', 'ps-heading');

    // Build HTML
    var servicesHTML = data.services.map(function(s) {
      var iconHTML = '<span aria-hidden="true">' + (defaultIcons[s.id] || '📋') + '</span>';
      return '<article class="ps-tile">' +
        '<div class="ps-tile-icon">' + iconHTML + '</div>' +
        '<div class="ps-tile-content">' +
          '<div class="ps-tile-label">' + s.label + '</div>' +
          '<div class="ps-tile-meta">' + (s.meta || '') + '</div>' +
        '</div>' +
        '<span role="status" aria-label="' + s.label + ' status: ' + s.status + '" class="' + getBadgeClass(s.status) + '">' +
          (s.status || '').toUpperCase() +
        '</span>' +
      '</article>';
    }).join('');

    var menuHTML = data.todayMenu ? (
      '<article class="ps-menu" aria-labelledby="ps-menu-heading">' +
        '<h3 id="ps-menu-heading" class="ps-menu-heading"><span aria-hidden="true">🍽️</span> Today\'s Menu — ' + data.todayMenu.day + '</h3>' +
        '<div class="ps-menu-grid">' +
          '<div><div class="ps-menu-item-label ps-menu-item-label--breakfast">Breakfast</div><div class="ps-menu-item-value">' + data.todayMenu.breakfast + '</div></div>' +
          '<div><div class="ps-menu-item-label ps-menu-item-label--lunch">Lunch</div><div class="ps-menu-item-value">' + data.todayMenu.lunch + '</div></div>' +
          '<div><div class="ps-menu-item-label ps-menu-item-label--dinner">Dinner</div><div class="ps-menu-item-value">' + data.todayMenu.dinner + '</div></div>' +
        '</div>' +
      '</article>'
    ) : '';

    section.innerHTML =
      '<h2 id="ps-heading" class="ps-heading">Quick Services</h2>' +
      '<div id="ps-announcer" aria-live="polite" aria-atomic="true" class="sr-only"></div>' +
      '<div class="ps-services">' + servicesHTML + '</div>' +
      menuHTML +
      '<div class="ps-cta">' +
        '<a href="' + (data.feesUrl || '/fees') + '" class="ps-cta-primary"><span aria-hidden="true">💰</span> View Fee Details</a>' +
        '<nav aria-label="Quick service links" class="ps-quick-links">' +
          '<a href="/gatepass" class="ps-quick-link">Gate Pass</a>' +
          '<a href="/complaints" class="ps-quick-link">Complaints</a>' +
          '<a href="/wifi" class="ps-quick-link">Wi‑Fi</a>' +
        '</nav>' +
      '</div>';

    // Insert at top of insertion point
    if (insertionPoint.firstChild) {
      insertionPoint.insertBefore(section, insertionPoint.firstChild);
    } else {
      insertionPoint.appendChild(section);
    }

    console.log('[PortalSummary] Injected successfully.');
  }

  // Helper to update status with aria-live announcement
  window.updatePortalStatus = function(serviceId, newStatus, newMeta) {
    var tiles = document.querySelectorAll('#portal-summary .ps-tile');
    tiles.forEach(function(tile) {
      var label = tile.querySelector('.ps-tile-label');
      if (label && label.textContent.toLowerCase().includes(serviceId)) {
        var badge = tile.querySelector('.ps-badge');
        if (badge) {
          badge.className = getBadgeClass(newStatus);
          badge.textContent = newStatus.toUpperCase();
          badge.setAttribute('aria-label', label.textContent + ' status: ' + newStatus);
        }
        if (newMeta) {
          var meta = tile.querySelector('.ps-tile-meta');
          if (meta) meta.textContent = newMeta;
        }
        // Announce change
        var announcer = document.getElementById('ps-announcer');
        if (announcer) {
          announcer.textContent = label.textContent + ' status updated to ' + newStatus + '. ' + (newMeta || '');
          setTimeout(function() { announcer.textContent = ''; }, 3000);
        }
      }
    });
  };

  // Auto-inject on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      injectPortalSummary(portalData);
    });
  } else {
    injectPortalSummary(portalData);
  }

  // Expose injector for manual use
  window.injectPortalSummary = injectPortalSummary;

})();
</script>

<!-- 
  USAGE (Plain HTML):
  1. Include the <style> block in your <head> or stylesheet.
  2. The injector script auto-runs on page load.
  3. To manually inject with custom data:
     window.injectPortalSummary({ services: [...], todayMenu: {...}, feesUrl: '/fees' });
  4. To update a status dynamically:
     window.updatePortalStatus('gate', 'active', '0 Pending');
-->

*/
