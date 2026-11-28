import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken } from './auth.js';
import { auditLogger } from '../services/auditLogger.js';

export const staffRouter = express.Router();

// Get list of all qualified doctors with experience, ratings, and workload
staffRouter.get('/doctors', authenticateToken, (req, res) => {
  const { specialty, minExperience, status } = req.query;
  let doctors = db.getAllDoctors();

  if (specialty) {
    doctors = doctors.filter(
      d =>
        d.specialization.toLowerCase().includes(specialty.toLowerCase()) ||
        (d.subSpecialties && d.subSpecialties.some(s => s.toLowerCase().includes(specialty.toLowerCase())))
    );
  }

  if (minExperience) {
    const minExp = parseInt(minExperience);
    doctors = doctors.filter(d => (d.experienceYears || 0) >= minExp);
  }

  if (status) {
    doctors = doctors.filter(d => d.status.toLowerCase() === status.toLowerCase());
  }

  res.json({ doctors, total: doctors.length });
});

// Get all staff across departments (Doctors, Nurses, Technicians, CSSD, Admin)
staffRouter.get('/all', authenticateToken, (req, res) => {
  const allStaff = db.getAllStaff();
  const doctors = allStaff.filter(s => s.role === 'Doctor');
  const nurses = allStaff.filter(s => s.role === 'Nurse');
  const clinicalStaff = allStaff.filter(s => s.role === 'ClinicalStaff');
  const cssd = allStaff.filter(s => s.role === 'CSSDManager');
  const admin = allStaff.filter(s => s.role === 'SystemAdmin');

  res.json({
    allStaff,
    counts: {
      total: allStaff.length,
      doctors: doctors.length,
      nurses: nurses.length,
      clinicalStaff: clinicalStaff.length,
      cssd: cssd.length,
      admin: admin.length,
    },
    categorized: {
      doctors,
      nurses,
      clinicalStaff,
      cssd,
      admin,
    },
  });
});

// Intelligent Doctor Matching & Experience Qualification Checker
staffRouter.post('/match-doctor', authenticateToken, (req, res) => {
  const { patientID, symptoms, condition, requiredSpecialty, minExperience, severity } = req.body;

  const matchResult = db.matchDoctorForPatient({
    patientID,
    symptoms: symptoms || '',
    condition: condition || '',
    requiredSpecialty: requiredSpecialty || '',
    minExperience: parseInt(minExperience || '0'),
    severity: severity || 'Urgent',
  });

  res.json(matchResult);
});

// Allot Doctor to Patient
staffRouter.post('/allot', authenticateToken, (req, res) => {
  const { patientID, doctorID, reason, priority } = req.body;

  if (!patientID || !doctorID) {
    return res.status(400).json({ error: 'Both patientID and doctorID are required' });
  }

  const result = db.allotDoctorToPatient({
    patientID,
    doctorID,
    reason,
    priority: priority || 'High',
    allotedBy: req.user.name || 'System Matching Engine',
  });

  if (!result.success) {
    return res.status(404).json({ error: result.error });
  }

  // Audit Log Entry
  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'DOCTOR_ALLOTED_TO_PATIENT',
    {
      allotmentID: result.allotment.allotmentID,
      patientID,
      patientName: result.patient.name,
      doctorID,
      doctorName: result.doctor.name,
      doctorSpecialization: result.doctor.specialization,
      doctorExperience: result.doctor.experienceYears,
      reason,
      priority,
    }
  );

  // Emit WebSocket Real-Time Alert & Event
  const io = req.app.get('io');
  if (io) {
    io.emit('doctor_alloted', result.allotment);
    io.emit('alert', {
      type: 'info',
      title: 'Doctor Alloted to Patient',
      message: `${result.doctor.name} (${result.doctor.experienceYears} yrs exp - ${result.doctor.specialization}) was alloted to ${result.patient.name}.`,
      timestamp: new Date().toISOString(),
    });
  }

  res.status(201).json(result);
});

// Get all active doctor allotments
staffRouter.get('/allotments', authenticateToken, (req, res) => {
  const allotments = db.getDoctorAllotments();
  res.json({ allotments });
});
