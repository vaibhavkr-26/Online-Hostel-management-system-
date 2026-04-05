// src/pages/warden/WardenStudents.jsx
import React, { useState } from 'react';
import { Search, User, AlertCircle, FileText } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { Badge, Modal, LoadingSkeleton } from '../../components/shared';
import { asArray } from '../../utils/dataShape';

export function WardenStudents() {
  const { data, loading } = useFetch('/warden/students');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const students = asArray(data?.students, data?.data, data);

  const filteredStudents = students.filter(s =>
    (s.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.rollNumber || s.roll_no || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStudentClick = (student) => {
    setSelectedStudent(student);
    setShowModal(true);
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
        <h2 className="page-title">My Students</h2>
        <Badge variant="info">{students.length} students</Badge>
      </div>

      {/* Search */}
      <div className="section-card">
        <div className="search-input search-input--full">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by name or roll number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Students List */}
      <div className="students-grid">
        {filteredStudents.map((student) => (
          <div
            key={student._id}
            className="student-card"
            onClick={() => handleStudentClick(student)}
          >
            <div className="student-card__avatar">{student.name[0]}</div>
            <div className="student-card__info">
              <span className="student-card__name">{student.name}</span>
              <span className="student-card__roll">{student.rollNumber}</span>
              <span className="student-card__room">{student.room}</span>
            </div>
            <div className="student-card__badges">
              <Badge variant={student.feeStatus === 'paid' ? 'success' : 'danger'}>
                {student.feeStatus}
              </Badge>
              {student.issueCount > 0 && (
                <Badge variant="warning">
                  <AlertCircle size={10} /> {student.issueCount} issues
                </Badge>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Student Detail Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Student Details"
      >
        {selectedStudent && (
          <div className="student-detail-modal">
            <div className="student-detail-header">
              <div className="student-detail-avatar">{selectedStudent.name[0]}</div>
              <div className="student-detail-info">
                <h3>{selectedStudent.name}</h3>
                <span>{selectedStudent.rollNumber}</span>
              </div>
            </div>

            <div className="student-detail-section">
              <h4>Contact</h4>
              <p>{selectedStudent.phone}</p>
            </div>

            <div className="student-detail-section">
              <h4>Room</h4>
              <p>{selectedStudent.room}</p>
            </div>

            <div className="student-detail-section">
              <h4>Fee Status</h4>
              <Badge variant={selectedStudent.feeStatus === 'paid' ? 'success' : 'danger'}>
                {selectedStudent.feeStatus}
              </Badge>
            </div>

            <div className="student-detail-section">
              <h4>Active Issues</h4>
              <Badge variant={selectedStudent.issueCount > 0 ? 'warning' : 'success'}>
                {selectedStudent.issueCount} active issues
              </Badge>
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>
                Close
              </button>
              <button className="btn-primary">
                <FileText size={16} />
                <span>View History</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default WardenStudents;
