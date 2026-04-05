// src/hooks/useSocket.js
import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';
import toast from 'react-hot-toast';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function useSocket() {
  const { token, user } = useAuth();
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token || !user) return;

    socketRef.current = io(SOCKET_URL, {
      auth: { token },
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      const role = user.role;
      const id = role === 'student'
        ? (user.student_id || user.id || user._id)
        : (user.id || user._id);
      const block = user.block;
      socket.emit('join', { role, id, block });

      // Keep compatibility with legacy server emits that may still target user id room.
      if (role === 'student' && user.id && user.student_id && String(user.id) !== String(user.student_id)) {
        socket.emit('join', { role, id: user.id, block });
      }
    });

    socket.on('newNotice', () => {
      toast('📢 New notice posted', { icon: '📌' });
    });

    socket.on('complaintUpdated', (issue) => {
      toast.success(`Issue status updated to ${issue?.status || 'updated'}`);
    });

    socket.on('gatePassApproved', () => {
      toast.success('Your gate pass has been approved! ✓');
    });

    socket.on('gatePassRejected', () => {
      toast.error('Your gate pass was rejected');
    });

    socket.on('feeUpdated', () => {
      toast('💰 Fee payment reminder', { icon: '⚠️' });
    });

    socket.on('feeReminder', (payload) => {
      toast(payload?.message || 'New fee reminder received', { icon: '⚠️' });
      window.dispatchEvent(
        new CustomEvent('hostilerz:data-updated', {
          detail: { type: 'fee_reminder', ...(payload || {}) },
        })
      );
    });

    socket.on('newComplaint', (issue) => {
      toast(`New issue raised: ${issue?.subject || issue?.category || 'Complaint'}`, { icon: '🔧' });
    });

    socket.on('dataUpdated', (payload) => {
      window.dispatchEvent(new CustomEvent('hostilerz:data-updated', { detail: payload || {} }));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, user]);

  const emit = useCallback((event, data) => {
    if (socketRef.current) {
      socketRef.current.emit(event, data);
    }
  }, []);

  return { emit };
}

export default useSocket;
