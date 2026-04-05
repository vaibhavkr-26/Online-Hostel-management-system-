// src/pages/admin/AdminGatePasses.jsx
import React, { useMemo, useState } from 'react';
import { CheckCircle, XCircle, QrCode, Eye } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, DataTable, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

export function AdminGatePasses() {
  const { data, loading, refetch } = useFetch('/admin/gatepasses');
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedPass, setSelectedPass] = useState(null);
  const [filters, setFilters] = useState({ status: '', type: '', dateFrom: '', dateTo: '' });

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
  const filteredPasses = passes.filter((pass) => {
    const passType = String(pass.type || '').toLowerCase();
    const passStatus = String(pass.status || '').toLowerCase();
    const passFrom = pass.fromDate ? new Date(pass.fromDate).getTime() : null;
    const dateFrom = filters.dateFrom ? new Date(filters.dateFrom).getTime() : null;
    const dateTo = filters.dateTo ? new Date(filters.dateTo).getTime() : null;

    const matchesStatus = !filters.status || passStatus === filters.status.toLowerCase();
    const matchesType = !filters.type || passType === filters.type.toLowerCase();
    const matchesFrom = !dateFrom || (passFrom && passFrom >= dateFrom);
    const matchesTo = !dateTo || (passFrom && passFrom <= (dateTo + 24 * 60 * 60 * 1000));
    return matchesStatus && matchesType && matchesFrom && matchesTo;
  });

  const statusVariant = {
    approved: 'success',
    pending: 'warning',
    rejected: 'danger',
    used: 'neutral',
  };

  const columns = [
    { key: 'student', label: 'Student', sortable: true },
    { key: 'room', label: 'Room', sortable: true },
    { key: 'type', label: 'Pass Type' },
    {
      key: 'fromDate',
      label: 'From',
      render: (date) => {
        if (!date) return 'N/A';
        const parsed = new Date(date);
        return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleDateString();
      }
    },
    {
      key: 'toDate',
      label: 'To',
      render: (date) => {
        if (!date) return 'N/A';
        const parsed = new Date(date);
        return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleDateString();
      }
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      render: (status) => <Badge variant={statusVariant[status]}>{status}</Badge>
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, pass) => (
        <div className="table-actions">
          {pass.status === 'pending' && (
            <>
              <button className="btn-icon btn-icon--success" onClick={() => handleApprove(pass._id)} title="Approve">
                <CheckCircle size={16} />
              </button>
              <button className="btn-icon btn-icon--danger" onClick={() => handleReject(pass._id)} title="Reject">
                <XCircle size={16} />
              </button>
            </>
          )}
          {pass.status === 'approved' && (
            <button className="btn-icon" onClick={() => openQRModal(pass)} title="View QR">
              <QrCode size={16} />
            </button>
          )}
          <button className="btn-icon" title="View Details" onClick={() => openQRModal(pass)}>
            <Eye size={16} />
          </button>
        </div>
      )
    }
  ];

  const handleApprove = async (passId) => {
    try {
      await api.patch(`/admin/gatepasses/${passId}/approve`);
      toast.success('Gate pass approved');
      refetch();
    } catch (error) {
      toast.error('Failed to approve gate pass');
    }
  };

  const handleReject = async (passId) => {
    try {
      await api.patch(`/admin/gatepasses/${passId}/reject`);
      toast.success('Gate pass rejected');
      refetch();
    } catch (error) {
      toast.error('Failed to reject gate pass');
    }
  };

  const openQRModal = (pass) => {
    setSelectedPass(pass);
    setShowQRModal(true);
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={1} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Gate Passes</h2>
      </div>

      {/* Filters */}
      <div className="section-card">
        <div className="filters-row">
          <select value={filters.status} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="used">Used</option>
          </select>
          <select value={filters.type} onChange={(e) => setFilters(f => ({ ...f, type: e.target.value }))}>
            <option value="">All Types</option>
            <option value="Day">Day</option>
            <option value="Weekend">Weekend</option>
            <option value="Medical">Medical</option>
            <option value="Emergency">Emergency</option>
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
            placeholder="From Date"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters(f => ({ ...f, dateTo: e.target.value }))}
            placeholder="To Date"
          />
        </div>
      </div>

      {/* Table */}
      <div className="section-card">
        <DataTable columns={columns} data={filteredPasses} emptyMessage="No gate passes found" />
      </div>

      {/* QR Modal */}
      <Modal isOpen={showQRModal} onClose={() => setShowQRModal(false)} title="Gate Pass QR Code">
        {selectedPass && (
          <div className="qr-modal-content">
            {selectedPass.status === 'approved' && (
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
            )}
            <div className="qr-details">
              <span className="qr-code-text">{selectedPass.code}</span>
              <span className="qr-student">{selectedPass.student}</span>
              <Badge variant="info">{selectedPass.type} Pass</Badge>
              <span>Status: {selectedPass.status}</span>
              <span>From: {selectedPass.fromDate ? new Date(selectedPass.fromDate).toLocaleString() : 'N/A'}</span>
              <span>To: {selectedPass.toDate ? new Date(selectedPass.toDate).toLocaleString() : 'N/A'}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default AdminGatePasses;
