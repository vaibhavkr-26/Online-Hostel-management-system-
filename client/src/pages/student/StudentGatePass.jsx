// src/pages/student/StudentGatePass.jsx
import React, { useState } from 'react';
import { Plus, Clock, CheckCircle, XCircle, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, EmptyState, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray, formatDate } from '../../utils/dataShape';

const passTypes = ['Day', 'Weekend', 'Medical', 'Emergency'];

export function StudentGatePass() {
  const { data, loading, refetch } = useFetch('/student/gatepasses');
  const [showModal, setShowModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedPass, setSelectedPass] = useState(null);
  const [formData, setFormData] = useState({
    type: 'Day',
    destination: '',
    fromDate: '',
    toDate: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const passes = asArray(data?.passes, data?.data, data).map((pass) => ({
    ...pass,
    type: pass.type || pass.pass_type || 'day',
    code: pass.code || pass.pass_code || pass.qr_token || '',
    fromDate: pass.fromDate || pass.departure_time || null,
    toDate: pass.toDate || pass.return_time || null,
  }));

  const statusVariant = {
    approved: 'success',
    pending: 'warning',
    rejected: 'danger',
    used: 'neutral',
  };

  const statusBorderColor = {
    approved: 'var(--accent-emerald)',
    pending: 'var(--accent-amber)',
    rejected: 'var(--accent-rose)',
    used: 'var(--text-muted)',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const submitData = {
        destination: formData.destination,
        reason: formData.reason,
        departure_time: formData.fromDate,
        return_time: formData.toDate || formData.fromDate,
        pass_type: formData.type.toLowerCase(),
      };

      await api.post('/student/gatepasses', submitData);
      toast.success('Gate pass request submitted');
      setShowModal(false);
      setFormData({ type: 'Day', destination: '', fromDate: '', toDate: '', reason: '' });
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to request gate pass');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openQRModal = (pass) => {
    setSelectedPass(pass);
    setShowQRModal(true);
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={3} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">My Gate Passes</h2>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          <span>Request Pass</span>
        </button>
      </div>

      {/* Pass History */}
      {passes.length === 0 ? (
        <EmptyState
          icon={QrCode}
          title="No gate passes"
          description="You haven't requested any gate passes yet."
          actionLabel="Request Pass"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <div className="section-card">
          <div className="section-card__header">
            <span className="section-card__title">Pass History</span>
          </div>
          <div className="passes-list list-scroll">
            {passes.map((pass) => (
              <div
                key={pass._id}
                className="pass-card"
                style={{ borderLeftColor: statusBorderColor[pass.status] }}
              >
                <div className="pass-card__header">
                  <Badge variant="info">{pass.type || pass.pass_type} Pass</Badge>
                  <Badge variant={statusVariant[pass.status]}>{pass.status}</Badge>
                </div>
                <div className="pass-card__dates">
                  <span>{formatDate(pass.fromDate)}</span>
                  {pass.toDate !== pass.fromDate && (
                    <>
                      <span className="date-separator">→</span>
                      <span>{formatDate(pass.toDate)}</span>
                    </>
                  )}
                </div>
                <div className="pass-card__reason">
                  <span className="reason-chip">{pass.reason}</span>
                </div>
                <div className="pass-card__footer">
                  <span className="pass-code">{pass.code}</span>
                  {pass.status === 'approved' && (
                    <button
                      className="btn-icon"
                      onClick={() => openQRModal(pass)}
                      title="Show QR Code"
                    >
                      <QrCode size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Request Pass Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Request Gate Pass">
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Pass Type</label>
            <select name="type" value={formData.type} onChange={handleChange}>
              {passTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Destination *</label>
              <input
                type="text"
                name="destination"
                value={formData.destination}
                onChange={handleChange}
                placeholder="Where are you going?"
                required
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">From Date *</label>
              <input
                type="date"
                name="fromDate"
                value={formData.fromDate}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date *</label>
              <input
                type="date"
                name="toDate"
                value={formData.toDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Reason *</label>
            <textarea
              name="reason"
              placeholder="Reason for leaving hostel..."
              value={formData.reason}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* QR Code Modal */}
      <Modal isOpen={showQRModal} onClose={() => setShowQRModal(false)} title="Gate Pass QR Code">
        {selectedPass && (
          <div className="qr-modal-content">
            <div className="qr-code-wrapper">
              <QRCodeSVG
                value={JSON.stringify({
                  code: selectedPass.code,
                  type: selectedPass.type || selectedPass.pass_type,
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
              <Badge variant="info">{selectedPass.type || selectedPass.pass_type} Pass</Badge>
              <span className="qr-dates">
                {formatDate(selectedPass.fromDate)}
                {selectedPass.toDate !== selectedPass.fromDate &&
                  ` - ${formatDate(selectedPass.toDate)}`
                }
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default StudentGatePass;
