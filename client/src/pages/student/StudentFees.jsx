// src/pages/student/StudentFees.jsx
import React from 'react';
import { CreditCard, Download, CheckCircle, AlertCircle } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, LoadingSkeleton } from '../../components/shared';
import { asArray, formatDate } from '../../utils/dataShape';

export function StudentFees() {
  const { data, loading } = useFetch('/student/fees');

  const fee = data?.data || data || {};
  const fees = fee;

  console.log('Fee data:', fee);

  const roomRent = fee?.roomRent || fee?.room_rent || fee?.rent || fee?.breakdown?.roomRent || 0;
  const messCharges = fee?.messCharges || fee?.mess_charges || fee?.mess || fee?.breakdown?.messCharges || 0;
  const otherCharges = fee?.otherCharges || fee?.other_charges || fee?.miscCharges || fee?.breakdown?.otherCharges || 0;
  const totalAmount = fee?.totalAmount || fee?.total_amount || fee?.total || fee?.amount || (roomRent + messCharges + otherCharges) || 0;
  const feeHistory = asArray(fees.history, fees.feeHistory);
  const normalizedStatus = fees.status === 'pending' ? 'unpaid' : (fees.status || 'unpaid');
  const normalizedSemester = fees.semester || fees.month || 'N/A';
  const normalizedPaidOn = fees.paidOn || fees.payment_date;
  const normalizedTxnId = fees.transactionId || fees.transaction_id;

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={3} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Fee Summary */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Fee Summary</span>
          <Badge variant={normalizedStatus === 'paid' ? 'success' : 'danger'}>
            {normalizedStatus === 'paid' ? (
              <><CheckCircle size={12} /> Paid</>
            ) : (
              <><AlertCircle size={12} /> Unpaid</>
            )}
          </Badge>
        </div>
        <div className="fee-summary">
          <div className="fee-amount">
            <span className="fee-currency">₹</span>
            <span className="fee-value">{Number(totalAmount || 0).toLocaleString()}</span>
          </div>
          <div className="status-rows">
            <div className="status-row">
              <span className="status-row__label">Semester</span>
              <span className="status-row__value">{normalizedSemester}</span>
            </div>
            <div className="status-row">
              <span className="status-row__label">Paid On</span>
              <span className="status-row__value">
                {formatDate(normalizedPaidOn, 'Not Paid')}
              </span>
            </div>
            <div className="status-row">
              <span className="status-row__label">Transaction ID</span>
              <span className="status-row__value code">{normalizedTxnId || 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fee Breakdown */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Fee Breakdown</span>
        </div>
        <div className="status-rows">
          <div className="status-row">
            <span className="status-row__label">Room Rent</span>
            <span className="status-row__value">₹{roomRent.toLocaleString('en-IN')}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Mess Charges</span>
            <span className="status-row__value">₹{messCharges.toLocaleString('en-IN')}</span>
          </div>
          <div className="status-row">
            <span className="status-row__label">Other Charges</span>
            <span className="status-row__value">₹{otherCharges.toLocaleString('en-IN')}</span>
          </div>
          <div className="status-row status-row--highlight">
            <span className="status-row__label">Total</span>
            <span className="status-row__value">₹{totalAmount.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Fee History */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Fee History</span>
        </div>
        <div className="fee-history">
          {feeHistory.map((record, i) => (
            <div key={i} className="fee-history-row">
              <div className="fee-history-info">
                <span className="fee-history-semester">{record.semester || 'N/A'}</span>
                <span className="fee-history-date">
                  {formatDate(record.date || record.paidOn || record.payment_date)}
                </span>
              </div>
              <div className="fee-history-right">
                <span className="fee-history-amount">₹{(record.amount || 0).toLocaleString()}</span>
                <button className="btn-icon" title="Download Receipt">
                  <Download size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default StudentFees;
