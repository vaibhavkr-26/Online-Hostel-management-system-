// src/pages/warden/WardenGatePasses.jsx
import React, { useMemo, useState } from 'react';
import { CheckCircle, XCircle, QrCode, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, EmptyState, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

export function WardenGatePasses() {
  const { data, loading, refetch } = useFetch('/warden/gatepasses');
  const [filter, setFilter] = useState('pending');
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedPass, setSelectedPass] = useState(null);

  const rawPasses = asArray(data?.passes, data?.data, data);
  const passes = useMemo(
    () =>
      rawPasses.map((pass) => ({
        ...pass,
        student: pass.student || pass.student_name || pass.student_id?.name || 'Unknown',
        room: pass.room || pass.room_number || pass.student_id?.room_id?.room_number || 'N/A',
        type: pass.type || pass.pass_type || 'day',
        fromDate: pass.fromDate || pass.departure_time || null,
        toDate: pass.toDate || pass.return_time || null,
        code: pass.code || pass.pass_code || pass.qr_token || '',
      })),
    [rawPasses]
  );
  const stats = data?.stats || {};

  const filteredPasses = passes.filter(p => filter === 'all' || p.status === filter);

  const statusVariant = {
    approved: 'success',
    pending: 'warning',
    rejected: 'danger',
  };

  const handleApprove = async (passId) => {
    try {
      await api.patch(`/warden/gatepasses/${passId}/approve`);
      toast.success('Gate pass approved');
      refetch();
    } catch (error) {
      toast.error('Failed to approve');
    }
  };

  const handleReject = async (passId) => {
    try {
      await api.patch(`/warden/gatepasses/${passId}/reject`);
      toast.success('Gate pass rejected');
      refetch();
    } catch (error) {
      toast.error('Failed to reject');
    }
  };

  const openQRModal = (pass) => {
    setSelectedPass(pass);
    setShowQRModal(true);
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="stat-card" count={3} />
        <LoadingSkeleton variant="card" count={3} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Stats */}
      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-label">Pending</span>
          <span className="stat-value" style={{ color: 'var(--accent-amber)' }}>{stats.pending || 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Approved Today</span>
          <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>{stats.approvedToday || 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Rejected This Week</span>
          <span className="stat-value" style={{ color: 'var(--accent-rose)' }}>{stats.rejectedWeek || 0}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filter-tabs">
          {['pending', 'approved', 'rejected', 'all'].map((f) => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? 'filter-tab--active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Passes List */}
      {filteredPasses.length === 0 ? (
        <EmptyState
          title="No gate passes"
          description={`No ${filter} gate passes found.`}
        />
      ) : (
        <div className="passes-list passes-list--warden list-scroll">
          {filteredPasses.map((pass) => (
            <div key={pass._id} className="pass-card-warden">
              <div className="pass-card-warden__header">
                <div className="pass-card-warden__student">
                  <div className="pass-avatar">{pass.student[0]}</div>
                  <div>
                    <span className="pass-student-name">{pass.student}</span>
                    <span className="pass-student-room">{pass.room}</span>
                  </div>
                </div>
                <Badge variant={statusVariant[pass.status]}>{pass.status}</Badge>
              </div>
              <div className="pass-card-warden__details">
                <div className="pass-detail">
                  <span className="pass-detail-label">Type</span>
                  <Badge variant="info">{pass.type}</Badge>
                </div>
                <div className="pass-detail">
                  <span className="pass-detail-label">Duration</span>
                  <span className="pass-detail-value">
                    {(() => {
                      const from = pass.fromDate ? new Date(pass.fromDate) : null;
                      const to = pass.toDate ? new Date(pass.toDate) : null;
                      const fromLabel = from && !Number.isNaN(from.getTime()) ? from.toLocaleDateString() : 'N/A';
                      const toLabel = to && !Number.isNaN(to.getTime()) ? to.toLocaleDateString() : 'N/A';
                      return fromLabel === toLabel ? fromLabel : `${fromLabel} - ${toLabel}`;
                    })()}
                  </span>
                </div>
                <div className="pass-detail pass-detail--full">
                  <span className="pass-detail-label">Reason</span>
                  <span className="pass-detail-value">{pass.reason}</span>
                </div>
              </div>
              <div className="pass-card-warden__actions">
                {pass.status === 'pending' && (
                  <>
                    <button className="btn-success" onClick={() => handleApprove(pass._id)}>
                      <CheckCircle size={16} />
                      <span>Approve</span>
                    </button>
                    <button className="btn-danger" onClick={() => handleReject(pass._id)}>
                      <XCircle size={16} />
                      <span>Reject</span>
                    </button>
                  </>
                )}
                {pass.status === 'approved' && (
                  <button className="btn-secondary" onClick={() => openQRModal(pass)}>
                    <QrCode size={16} />
                    <span>View QR</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Modal */}
      <Modal isOpen={showQRModal} onClose={() => setShowQRModal(false)} title="Gate Pass QR Code">
        {selectedPass && (
          <div className="qr-modal-content">
            <div className="qr-code-wrapper">
              <QRCodeSVG
                value={JSON.stringify({
                  code: selectedPass.code,
                  student: selectedPass.student,
                  type: selectedPass.type,
                  from: selectedPass.fromDate,
                  to: selectedPass.toDate,
                })}
                size={200}
                level="H"
                bgColor="transparent"
                fgColor="#F1F5F9"
              />
            </div>
            <div className="qr-details">
              <span className="qr-code-text">{selectedPass.code}</span>
              <span className="qr-student">{selectedPass.student}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default WardenGatePasses;
