// src/pages/student/StudentFees.jsx
import React, { useMemo, useState } from 'react';
import { CreditCard, Download, ReceiptText, Search } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, DataTable, LoadingSkeleton } from '../../components/shared';
import { asArray, formatDate } from '../../utils/dataShape';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const toCurrency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const statusVariant = {
  paid: 'success',
  pending: 'warning',
  overdue: 'danger',
  partial: 'info',
};

export function StudentFees() {
  const { data, loading, refetch } = useFetch('/student/fees');
  const { data: notificationsData } = useFetch('/student/notifications', { showToastOnError: false });
  const { data: noticesData } = useFetch('/student/notices', { showToastOnError: false });
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const rawFees = asArray(data?.data, data?.fees, data);
  const feeReminders = useMemo(() => {
    const notifications = asArray(notificationsData?.data, notificationsData?.notifications, notificationsData)
      .filter((item) => {
        const text = `${item?.title || ''} ${item?.message || ''} ${item?.body || ''}`.toLowerCase();
        return item?.type === 'fee_reminder' || (text.includes('fee') && text.includes('reminder'));
      })
      .map((item) => ({
        _id: item._id || `notification-${item.createdAt || item.created_at || Math.random()}`,
        title: item.title || 'Fee Reminder',
        message: item.message || item.body || '',
        createdAt: item.createdAt || item.created_at || null,
      }));

    const notices = asArray(noticesData?.data, noticesData?.notices, noticesData)
      .filter((item) => {
        const text = `${item?.title || ''} ${item?.body || ''} ${item?.message || ''}`.toLowerCase();
        return text.includes('fee') && text.includes('reminder');
      })
      .map((item) => ({
        _id: item._id || `notice-${item.createdAt || item.created_at || Math.random()}`,
        title: item.title || 'Fee Reminder',
        message: item.body || item.message || '',
        createdAt: item.createdAt || item.created_at || null,
      }));

    const merged = [...notifications, ...notices];
    const unique = new Map();
    merged.forEach((item) => {
      const key = `${item.title}-${item.message}-${item.createdAt || ''}`;
      if (!unique.has(key)) unique.set(key, item);
    });

    return Array.from(unique.values())
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
      .slice(0, 8);
  }, [notificationsData, noticesData]);

  const fees = useMemo(
    () =>
      rawFees.map((item) => {
        const total = Number(item.total_amount || item.totalAmount || 0);
        const paid = Number(item.paid_amount || item.paidAmount || 0);
        const lateFine = Number(item.late_fine || item.lateFine || 0);
        const outstanding = Math.max(total + lateFine - paid, 0);

        return {
          ...item,
          monthLabel: item.month || 'N/A',
          total,
          paid,
          lateFine,
          outstanding,
          dueDate: item.due_date || item.dueDate || null,
          paidOn: item.payment_date || item.paidOn || null,
          status: item.status || (paid >= total ? 'paid' : 'pending'),
          paymentMethod: item.payment_method || item.paymentMethod || 'N/A',
          transactionId: item.transaction_id || item.transactionId || '',
        };
      }),
    [rawFees]
  );

  const summary = useMemo(() => {
    const now = Date.now();
    return fees.reduce(
      (acc, fee) => {
        acc.totalBilled += fee.total + fee.lateFine;
        acc.totalPaid += fee.paid;
        acc.totalOutstanding += fee.outstanding;
        if (fee.outstanding > 0 && fee.dueDate && new Date(fee.dueDate).getTime() < now) {
          acc.overdueCount += 1;
        }
        return acc;
      },
      { totalBilled: 0, totalPaid: 0, totalOutstanding: 0, overdueCount: 0 }
    );
  }, [fees]);

  const filteredFees = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return fees.filter((fee) => {
      const matchesStatus = !statusFilter || fee.status === statusFilter;
      const matchesSearch = !normalizedSearch
        || String(fee.monthLabel).toLowerCase().includes(normalizedSearch)
        || String(fee.transactionId).toLowerCase().includes(normalizedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [fees, statusFilter, search]);

  const nextDue = useMemo(() => {
    const pending = fees
      .filter((fee) => fee.outstanding > 0 && fee.dueDate)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    return pending[0] || null;
  }, [fees]);

  const downloadReceipt = (fee) => {
    const content = [
      'HOSTILERZ FEE RECEIPT',
      '----------------------------',
      `Month/Semester: ${fee.monthLabel}`,
      `Status: ${fee.status}`,
      `Due Date: ${formatDate(fee.dueDate, 'N/A')}`,
      `Total Amount: ${toCurrency(fee.total)}`,
      `Late Fine: ${toCurrency(fee.lateFine)}`,
      `Paid Amount: ${toCurrency(fee.paid)}`,
      `Outstanding: ${toCurrency(fee.outstanding)}`,
      `Payment Date: ${formatDate(fee.paidOn, 'Not paid yet')}`,
      `Payment Method: ${fee.paymentMethod}`,
      `Transaction ID: ${fee.transactionId || 'N/A'}`,
      `Remarks: ${fee.remarks || 'N/A'}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fee-receipt-${fee.monthLabel || 'record'}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Receipt downloaded');
  };

  const exportAllFees = () => {
    const header = ['Month', 'Status', 'Due Date', 'Total', 'Late Fine', 'Paid', 'Outstanding', 'Payment Date', 'Payment Method', 'Transaction ID'];
    const rows = fees.map((fee) => [
      fee.monthLabel,
      fee.status,
      formatDate(fee.dueDate, ''),
      fee.total,
      fee.lateFine,
      fee.paid,
      fee.outstanding,
      formatDate(fee.paidOn, ''),
      fee.paymentMethod,
      fee.transactionId,
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `my-fees-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Fee report exported');
  };

  const payNowDummy = async (fee) => {
    if (fee.outstanding <= 0) {
      toast('This fee is already paid');
      return;
    }

    try {
      await api.post(`/student/fees/${fee._id}/pay-dummy`, {
        amount: fee.outstanding,
        payment_method: 'online',
      });
      toast.success('Dummy payment successful');
      await refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to process dummy payment');
    }
  };

  const columns = [
    { key: 'monthLabel', label: 'Month/Semester', sortable: true },
    { key: 'dueDate', label: 'Due Date', render: (value) => formatDate(value) },
    { key: 'total', label: 'Total', render: (value) => toCurrency(value) },
    { key: 'paid', label: 'Paid', render: (value) => toCurrency(value) },
    { key: 'outstanding', label: 'Outstanding', render: (value) => toCurrency(value) },
    {
      key: 'status',
      label: 'Status',
      render: (value) => <Badge variant={statusVariant[value] || 'neutral'}>{value}</Badge>,
    },
    {
      key: 'transactionId',
      label: 'Txn ID',
      render: (value) => value || 'N/A',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          {row.outstanding > 0 && (
            <button className="btn-icon btn-icon--success" title="Pay Now (Demo)" onClick={() => payNowDummy(row)}>
              <CreditCard size={16} />
            </button>
          )}
          <button className="btn-icon" title="Download Receipt" onClick={() => downloadReceipt(row)}>
            <Download size={16} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="stat-card" count={4} />
        <LoadingSkeleton variant="card" count={1} />
      </div>
    );
  }

  return (
    <div className="page-body">
      <div className="page-header">
        <h2 className="page-title">My Fees</h2>
        <div className="page-actions">
          <button className="btn-secondary" onClick={exportAllFees}>
            <ReceiptText size={16} />
            <span>Export</span>
          </button>
        </div>
      </div>

      <div className="stat-row stat-row--4">
        <div className="stat-card">
          <span className="stat-label">Total Billed</span>
          <span className="stat-value">{toCurrency(summary.totalBilled)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Paid</span>
          <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>{toCurrency(summary.totalPaid)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Outstanding</span>
          <span className="stat-value" style={{ color: 'var(--accent-rose)' }}>{toCurrency(summary.totalOutstanding)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Overdue Records</span>
          <span className="stat-value">{summary.overdueCount}</span>
        </div>
      </div>

      {nextDue && (
        <div className="section-card">
          <div className="section-card__header">
            <span className="section-card__title">Next Due</span>
            <Badge variant={statusVariant[nextDue.status] || 'warning'}>{nextDue.status}</Badge>
          </div>
          <div className="status-rows">
            <div className="status-row">
              <span className="status-row__label">Month/Semester</span>
              <span className="status-row__value">{nextDue.monthLabel}</span>
            </div>
            <div className="status-row">
              <span className="status-row__label">Due Date</span>
              <span className="status-row__value">{formatDate(nextDue.dueDate)}</span>
            </div>
            <div className="status-row status-row--highlight">
              <span className="status-row__label">Payable Amount</span>
              <span className="status-row__value">{toCurrency(nextDue.outstanding)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Fee Reminders</span>
        </div>
        {feeReminders.length > 0 ? (
          <div className="status-rows">
            {feeReminders.map((reminder) => (
              <div key={reminder._id || `${reminder.createdAt}-${reminder.title}`} className="status-row">
                <span className="status-row__label">{reminder.title || 'Fee Reminder'}</span>
                <span className="status-row__value">{reminder.message || reminder.body || 'Pending fee payment reminder'}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p style={{ margin: 0, color: 'var(--text-dim)' }}>
              No fee reminders yet. Reminders will appear here once admin sends them.
            </p>
          </div>
        )}
      </div>

      <div className="section-card">
        <div className="filters-row">
          <div className="search-input">
            <Search size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by month or txn id"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </div>

      <div className="section-card">
        <DataTable columns={columns} data={filteredFees} emptyMessage="No fee records found" pageSize={8} />
      </div>
    </div>
  );
}

export default StudentFees;
