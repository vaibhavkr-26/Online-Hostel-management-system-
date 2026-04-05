// src/pages/student/StudentNotices.jsx
import React, { useMemo } from 'react';
import { Bell, Pin } from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useFetch } from '../../hooks/useFetch';
import { Badge, EmptyState, LoadingSkeleton } from '../../components/shared';
import api from '../../api/axios';
import { asArray } from '../../utils/dataShape';

dayjs.extend(relativeTime);

export function StudentNotices() {
  const { data, loading, refetch } = useFetch('/student/notices');
  const { data: notificationsData } = useFetch('/student/notifications', { showToastOnError: false });

  const notices = asArray(data?.notices, data?.data, data);
  const notifications = asArray(notificationsData?.notifications, notificationsData?.data, notificationsData).map((notification) => ({
    ...notification,
    _id: notification._id,
    title: notification.title || 'Fee Reminder',
    body: notification.message || notification.body || '',
    createdAt: notification.createdAt,
    pinned: notification.type === 'fee_reminder',
    read: notification.is_read,
    source: 'notification',
  }));

  const feedItems = useMemo(() => {
    return [...notices.map((notice) => ({ ...notice, source: 'notice' })), ...notifications]
      .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
  }, [notices, notifications]);

  const pinnedNotices = feedItems.filter(n => n.pinned);
  const regularNotices = feedItems.filter(n => !n.pinned);

  const markAsRead = async (noticeId) => {
    try {
      await api.patch(`/notices/${noticeId}/read`);
      refetch();
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <LoadingSkeleton variant="card" count={3} />
      </div>
    );
  }

  if (feedItems.length === 0) {
    return (
      <div className="page-body">
        <EmptyState
          icon={Bell}
          title="No notices"
          description="There are no notices to display."
        />
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Pinned Notices */}
      {pinnedNotices.length > 0 && (
        <div className="section-card section-card--pinned">
          <div className="section-card__header">
            <span className="section-card__title">
              <Pin size={14} /> Pinned
            </span>
          </div>
          {pinnedNotices.map((notice) => (
            <div
              key={notice._id}
              className={`notice-item ${!notice.read ? 'notice-item--unread' : ''}`}
              onClick={() => notice.source === 'notice' && !notice.read && markAsRead(notice._id)}
            >
              <div className="notice-item__header">
                <h3 className="notice-item__title">{notice.title}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {notice.source === 'notification' && <Badge variant="warning">Fee Reminder</Badge>}
                  {!notice.read && <span className="unread-dot" />}
                </div>
              </div>
              <p className="notice-item__body">{notice.body}</p>
              <span className="notice-item__date">{dayjs(notice.createdAt).fromNow()}</span>
            </div>
          ))}
        </div>
      )}

      {/* All Notices */}
      <div className="section-card">
        <div className="section-card__header">
          <span className="section-card__title">All Notices</span>
        </div>
        {regularNotices.map((notice) => (
          <div
            key={notice._id}
            className={`notice-item ${!notice.read ? 'notice-item--unread' : ''}`}
            onClick={() => notice.source === 'notice' && !notice.read && markAsRead(notice._id)}
          >
            <div className="notice-item__header">
              <h3 className="notice-item__title">{notice.title}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {notice.source === 'notification' && <Badge variant="warning">Fee Reminder</Badge>}
                {!notice.read && <span className="unread-dot" />}
              </div>
            </div>
            <p className="notice-item__body">{notice.body}</p>
            <span className="notice-item__date">{dayjs(notice.createdAt).fromNow()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StudentNotices;
