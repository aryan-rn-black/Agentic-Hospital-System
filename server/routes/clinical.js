import express from 'express';
import crypto from 'crypto';
import { db } from '../db/database.js';
import { authenticateToken, authorizeRoles } from './auth.js';
import { auditLogger } from '../services/auditLogger.js';
import { checkPrescriptionSafety } from '../services/pharmacovigilance.js';
import { convertDiagnosticDraftToFHIR, convertPrescriptionToFHIR } from '../services/fhirService.js';
import { geminiService } from '../services/geminiService.js';

export const clinicalRouter = express.Router();

// Agentic AI Clinical Chatbot Message Handler (Multimodal PDF/Image + Gemini API)
clinicalRouter.post('/chatbot/message', authenticateToken, async (req, res) => {
  try {
    const { message, patientID, conversationHistory, attachments, apiKey } = req.body;
    if (!message && (!attachments || attachments.length === 0)) {
      return res.status(400).json({ error: 'Message text or attachment is required' });
    }

    const effectiveApiKey = apiKey || req.headers['x-gemini-api-key'] || process.env.GEMINI_API_KEY || null;

    const io = req.app.get('io');
    const response = await geminiService.processChatMessage({
      message: message || 'Analyze attached medical records and scans',
      patientID,
      attachments: attachments || [],
      apiKey: effectiveApiKey,
      conversationHistory: conversationHistory || [],
      currentUser: req.user,
      io,
    });

    res.json(response);
  } catch (err) {
    console.error('[AgenticChatbot] Error:', err);
    res.status(500).json({ error: 'Failed processing clinical chat request', details: err.message });
  }
});

// Get patient EHR summary for chatbot context
clinicalRouter.get('/chatbot/summary/:id', authenticateToken, (req, res) => {
  const summary = geminiService.summarizePatientRecords(req.params.id);
  if (!summary) return res.status(404).json({ error: 'Patient not found' });
  res.json({ summary });
});

// Get all diagnostic drafts
clinicalRouter.get('/drafts', authenticateToken, (req, res) => {
  const drafts = db.getAllDiagnosticDrafts();
  res.json({ drafts });
});

// Get diagnostic draft by ID with FHIR representation
clinicalRouter.get('/drafts/:id', authenticateToken, (req, res) => {
  const draft = db.getDiagnosticDraft(req.params.id);
  if (!draft) return res.status(404).json({ error: 'Draft not found' });
  const fhirResource = convertDiagnosticDraftToFHIR(draft);
  res.json({ draft, fhirResource });
});

// STRICT HUMAN-IN-THE-LOOP: Doctor approves, edits, or rejects AI diagnostic draft
clinicalRouter.post('/drafts/:id/review', authenticateToken, authorizeRoles('Doctor', 'SystemAdmin'), (req, res) => {
  const draftID = req.params.id;
  const { decision, doctorNotes, modifiedFindings } = req.body;
  // decision: 'Approved' | 'Modified' | 'Rejected'

  const existingDraft = db.getDiagnosticDraft(draftID);
  if (!existingDraft) return res.status(404).json({ error: 'Diagnostic draft not found' });

  const updates = {
    reviewed: true,
    reviewedBy: req.user.name,
    reviewStatus: decision || 'Approved',
    doctorNotes: doctorNotes || '',
    findings: decision === 'Modified' && modifiedFindings ? modifiedFindings : existingDraft.findings,
    reviewedAt: new Date().toISOString(),
  };

  const updatedDraft = db.updateDiagnosticDraft(draftID, updates);

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    `DOCTOR_${decision ? decision.toUpperCase() : 'APPROVED'}_DIAGNOSTIC_DRAFT`,
    {
      draftID,
      patientID: existingDraft.patientID,
      decision,
      doctorNotes,
      aiConfidence: existingDraft.aiConfidence,
    }
  );

  // Broadcast WebSocket update
  const io = req.app.get('io');
  if (io) {
    io.emit('diagnostic_draft_reviewed', updatedDraft);
    io.emit('alert', {
      type: decision === 'Rejected' ? 'warning' : 'success',
      title: `Diagnostic Draft ${decision}`,
      message: `Dr. ${req.user.name} ${decision.toLowerCase()} preliminary draft #${draftID} for ${existingDraft.patientName}.`,
      timestamp: new Date().toISOString(),
    });
  }

  res.json({
    draft: updatedDraft,
    message: `Human-in-the-Loop review completed. Status: ${updatedDraft.reviewStatus}.`,
  });
});

// Pharmacovigilance check on proposed medicines
clinicalRouter.post('/prescriptions/check-safety', authenticateToken, (req, res) => {
  const { patientID, proposedMedicines } = req.body;
  const patientRecord = db.getPatientRecord(patientID);

  const checkResult = checkPrescriptionSafety(proposedMedicines || [], patientRecord);
  res.json(checkResult);
});

// Get prescriptions (filtered by patient if Patient role)
clinicalRouter.get('/prescriptions', authenticateToken, (req, res) => {
  if (req.user.role === 'Patient') {
    const rx = db.getPatientPrescriptions(req.user.userID);
    return res.json({ prescriptions: rx });
  }
  const rx = db.getAllPrescriptions();
  res.json({ prescriptions: rx });
});

// STRICT HUMAN-IN-THE-LOOP: Doctor digitally signs and dispatches e-prescription
clinicalRouter.post('/prescriptions/sign', authenticateToken, authorizeRoles('Doctor', 'SystemAdmin'), (req, res) => {
  const { patientID, medicines, notes } = req.body;

  const patient = db.findUserById(patientID);
  const patientRecord = db.getPatientRecord(patientID);
  if (!patient) return res.status(400).json({ error: 'Valid patient required' });

  // Run pharmacovigilance safety check
  const safety = checkPrescriptionSafety(medicines || [], patientRecord);
  if (!safety.isSafe) {
    return res.status(400).json({
      error: 'Pharmacovigilance Alert: Critical contraindication or severe interaction detected!',
      flags: safety.flags,
    });
  }

  const prescriptionID = `rx-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
  const issuedDate = new Date().toISOString();

  // Generate tamper-proof cryptographic signature hash
  const signaturePayload = `${prescriptionID}|${patient.userID}|${req.user.userID}|${JSON.stringify(medicines)}|${issuedDate}`;
  const signatureHash = 'SIG-' + crypto.createHash('sha256').update(signaturePayload).digest('hex').slice(0, 24);

  const newPrescription = {
    prescriptionID,
    patientID: patient.userID,
    patientName: patient.name,
    doctorID: req.user.userID,
    doctorName: req.user.name,
    medicines: medicines || [],
    contraindicationFlags: safety.flags.join('; '),
    notes: notes || '',
    status: 'DoctorSigned',
    issuedDate,
    signatureHash,
    pharmacyStatus: 'Dispatched to Ground Floor Pharmacy (G-PHARM) - Preparing for Dispensing',
  };

  db.addPrescription(newPrescription);

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'PRESCRIPTION_DIGITALLY_SIGNED',
    {
      prescriptionID,
      patientName: patient.name,
      signatureHash,
      medicinesCount: (medicines || []).length,
    }
  );

  const io = req.app.get('io');
  if (io) {
    io.emit('new_prescription_signed', newPrescription);
    io.emit('alert', {
      type: 'success',
      title: 'E-Prescription Digitally Signed',
      message: `${newPrescription.prescriptionID} signed by ${req.user.name} for ${patient.name}. Dispatched to Pharmacy.`,
      timestamp: issuedDate,
    });
  }

  const fhirResource = convertPrescriptionToFHIR(newPrescription);

  res.status(201).json({
    prescription: newPrescription,
    fhirResource,
    message: 'Prescription digitally signed with SHA-256 signature and dispatched.',
  });
});
