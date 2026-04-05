// src/pages/admin/AdminReports.jsx
import React, { useEffect } from 'react';
import { Download, FileText, Users, CreditCard, AlertCircle } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import { LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { asArray } from '../../utils/dataShape';

const COLORS = ['#6366F1', '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B'];

export function AdminReports() {
  const { data, loading, refetch } = useFetch('/admin/reports');

  useEffect(() => {
    const intervalId = setInterval(() => {
      refetch();
    }, 15000);

    const handleFocus = () => refetch();
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refetch]);

  const reports = data?.data && !Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? {} : (data || {}));
  const blockOccupancy = asArray(reports.blockOccupancy);
  const complaintTrend = asArray(reports.complaintTrend);
  const feeCollection = asArray(reports.feeCollection);
  const collectedFees = feeCollection.find((item) => item?.name === 'Collected')?.value || 0;
  const pendingFees = feeCollection.find((item) => item?.name === 'Pending')?.value || 0;

  const handleExport = async (type) => {
    try {
      // Map frontend types to backend types
      const typeMap = {
        'students': 'students',
        'fees': 'fees',
        'issues': 'complaints',
        'complaints': 'complaints',
        'gatepasses': 'gatepasses',
        'rooms': 'rooms'
      };
      const exportType = typeMap[type] || type;

      const response = await api.get(`/admin/reports/export?type=${exportType}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}-report-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`${type} report downloaded successfully`);
    } catch (error) {
      console.error('Export error:', error);
      toast.error(`Failed to download ${type} report`);
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={4} />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Reports</h2>
      </div>

      {/* Export Reports */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">Export Reports</span>
        </div>
        <div className="export-buttons">
          <button className="export-btn" onClick={() => handleExport('students')}>
            <Users size={24} />
            <span>Export All Students CSV</span>
          </button>
          <button className="export-btn" onClick={() => handleExport('fees')}>
            <CreditCard size={24} />
            <span>Export Fee Report</span>
          </button>
          <button className="export-btn" onClick={() => handleExport('issues')}>
            <AlertCircle size={24} />
            <span>Export Issue Report</span>
          </button>
          <button className="export-btn" onClick={() => handleExport('gatepasses')}>
            <FileText size={24} />
            <span>Export Gate Pass Log</span>
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-row">
        {/* Block-wise Occupancy */}
        <div className="section-card chart-card">
          <div className="section-card__header">
            <span className="section-card__title">Block-wise Occupancy</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={blockOccupancy}>
                <XAxis dataKey="block" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#1A2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                  labelStyle={{ color: '#F1F5F9' }}
                />
                <Bar dataKey="occupied" name="Occupied" fill="#6366F1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="total" name="Total" fill="rgba(99,102,241,0.3)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Complaint Trend */}
        <div className="section-card chart-card">
          <div className="section-card__header">
            <span className="section-card__title">Monthly Complaint Trend</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={complaintTrend}>
                <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#1A2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                  labelStyle={{ color: '#F1F5F9' }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#F59E0B"
                  strokeWidth={3}
                  dot={{ fill: '#F59E0B', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Fee Collection Doughnut */}
      <div className="section-card chart-card">
        <div className="section-card__header">
          <span className="section-card__title">Fee Collection vs Pending</span>
        </div>
        <div className="chart-container chart-container--centered">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={feeCollection}
                cx="50%"
                cy="50%"
                innerRadius={80}
                outerRadius={120}
                paddingAngle={5}
                dataKey="value"
              >
                {feeCollection.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#10B981' : '#F43F5E'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1A2235', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                formatter={(value) => `₹${(value / 100000).toFixed(1)}L`}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="chart-legend chart-legend--horizontal">
            <div className="legend-item">
              <span className="legend-color" style={{ background: '#10B981' }} />
              <span>Collected: ₹{(collectedFees / 100000).toFixed(1)}L</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ background: '#F43F5E' }} />
              <span>Pending: ₹{(pendingFees / 100000).toFixed(1)}L</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminReports;
