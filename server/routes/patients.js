import express from 'express';
import { db } from '../db/database.js';
import { convertPatientToFHIR } from '../services/fhirService.js';
import { clinicalAgent } from '../agents/ClinicalAgent.js';
import { authenticateToken } from './auth.js';
import { auditLogger } from '../services/auditLogger.js';

export const patientsRouter = express.Router();

// Get all patient records
patientsRouter.get('/', authenticateToken, (req, res) => {
  const records = db.getAllPatientRecords();
  res.json({ records });
});

// Get specific patient record by patient ID (includes FHIR resource)
patientsRouter.get('/:id', authenticateToken, (req, res) => {
  const patientID = req.params.id;
  const user = db.findUserById(patientID);
  const record = db.getPatientRecord(patientID);

  if (!user && !record) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const fhirResource = user && record ? convertPatientToFHIR(user, record) : null;
  res.json({
    user,
    record,
    fhirResource,
  });
});

// Get patient appointments
patientsRouter.get('/:id/appointments', authenticateToken, (req, res) => {
  const appointments = db.getPatientAppointments(req.params.id);
  res.json({ appointments });
});

// Book appointment (triggers automated ClinicalAgent analysis upon check-in)
patientsRouter.post('/appointments', authenticateToken, (req, res) => {
  const { patientID, doctorID, dateTime, department, purpose, urgency } = req.body;

  const patient = db.findUserById(patientID || req.user.userID);
  const doctor = doctorID ? db.findUserById(doctorID) : db.findUserById('usr-doc-001');

  if (!patient) return res.status(400).json({ error: 'Valid patient required' });

  const appointmentID = `apt-${Date.now().toString().slice(-4)}`;
  const newAppointment = {
    appointmentID,
    patientID: patient.userID,
    patientName: patient.name,
    doctorID: doctor?.userID || 'usr-doc-001',
    doctorName: doctor?.name || 'Dr. Evelyn Reed',
    dateTime: dateTime || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    department: department || 'Cardiology & Emergency Triage',
    status: 'Scheduled',
    roomNumber: department?.includes('Cardio') ? 'F2-ICU / OT-1' : 'G-RECEP / Pod A',
    floor: department?.includes('Cardio') ? 'F2' : 'G',
    urgency: urgency || 'Normal',
    purpose: purpose || 'Clinical Evaluation & Diagnostic Consult',
  };

  db.addAppointment(newAppointment);

  // Trigger AI Clinical Agent analysis upon check-in
  let aiDraft = null;
  try {
    aiDraft = clinicalAgent.analyzePatientOnCheckIn(patient.userID, purpose);
  } catch (err) {
    console.warn('[ClinicalAgent] Auto-analysis note:', err.message);
  }

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'APPOINTMENT_BOOKED',
    { appointmentID, patientName: patient.name, department: newAppointment.department }
  );

  res.status(201).json({
    appointment: newAppointment,
    aiDraftGenerated: !!aiDraft,
    aiDraft,
  });
});
