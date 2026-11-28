import express from 'express';
import { db } from '../db/database.js';
import { auditLogger } from '../services/auditLogger.js';
import { authenticateToken, authorizeRoles } from './auth.js';

export const adminRouter = express.Router();

// Get all users (RBAC User Management)
adminRouter.get('/users', authenticateToken, authorizeRoles('SystemAdmin'), (req, res) => {
  const users = db.getAllUsers();
  res.json({ users });
});

// Update user role / clearance
adminRouter.patch('/users/:id', authenticateToken, authorizeRoles('SystemAdmin'), (req, res) => {
  const userID = req.params.id;
  const updates = req.body;
  const updated = db.updateUser(userID, updates);
  if (!updated) return res.status(404).json({ error: 'User not found' });

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'USER_ROLE_UPDATED',
    { targetUserID: userID, updates }
  );

  res.json({ user: updated });
});

// Get Autonomous Agents live status monitor
adminRouter.get('/agents', authenticateToken, (req, res) => {
  const agents = db.getAllAgents();
  res.json({ agents });
});

// Get Tamper-Proof Audit Logs
adminRouter.get('/audit-logs', authenticateToken, authorizeRoles('SystemAdmin', 'Doctor'), (req, res) => {
  const limit = parseInt(req.query.limit || '100');
  const actionFilter = req.query.action || null;
  const logs = auditLogger.getLogs(limit, actionFilter);
  res.json({ logs });
});

// Verify Tamper-Proof Cryptographic Hash Chain Integrity
adminRouter.get('/audit-logs/verify', authenticateToken, authorizeRoles('SystemAdmin', 'Doctor'), (req, res) => {
  const verification = auditLogger.verifyChain();
  res.json({ verification });
});

// Staff Attendance records
adminRouter.get('/attendance', authenticateToken, (req, res) => {
  const attendance = db.getAttendance();
  res.json({ attendance });
});

// Mark attendance
adminRouter.post('/attendance', authenticateToken, (req, res) => {
  const newRecord = {
    attendanceID: `att-${Date.now().toString().slice(-4)}`,
    userID: req.user.userID,
    userName: req.user.name,
    role: req.user.role,
    date: new Date().toISOString().split('T')[0],
    checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    checkOutTime: null,
    status: 'OnDuty',
  };

  db.addAttendance(newRecord);

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'STAFF_ATTENDANCE_CHECKED_IN',
    { time: newRecord.checkInTime }
  );

  res.status(201).json({ attendance: newRecord });
});

// Leave applications
adminRouter.get('/leaves', authenticateToken, (req, res) => {
  const leaves = db.getLeaveApplications();
  res.json({ leaves });
});

// Submit leave request
adminRouter.post('/leaves', authenticateToken, (req, res) => {
  const { startDate, endDate, type, reason } = req.body;
  const newLeave = {
    leaveID: `lv-${Date.now().toString().slice(-4)}`,
    userID: req.user.userID,
    userName: req.user.name,
    role: req.user.role,
    startDate: startDate || new Date().toISOString().split('T')[0],
    endDate: endDate || new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    type: type || 'Annual',
    reason: reason || 'Personal Leave',
    status: 'Pending',
    reviewedBy: null,
  };

  db.addLeaveApplication(newLeave);

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'LEAVE_APPLICATION_SUBMITTED',
    newLeave
  );

  res.status(201).json({ leave: newLeave });
});

// Approve or Reject leave (SystemAdmin or Supervisor)
adminRouter.patch('/leaves/:id', authenticateToken, authorizeRoles('SystemAdmin'), (req, res) => {
  const leaveID = req.params.id;
  const { status } = req.body; // 'Approved' | 'Rejected'

  const updated = db.updateLeaveApplication(leaveID, {
    status: status || 'Approved',
    reviewedBy: req.user.name,
    reviewedDate: new Date().toISOString(),
  });

  if (!updated) return res.status(404).json({ error: 'Leave application not found' });

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    `LEAVE_APPLICATION_${status ? status.toUpperCase() : 'APPROVED'}`,
    { leaveID, status, approvedBy: req.user.name }
  );

  res.json({ leave: updated });
});
