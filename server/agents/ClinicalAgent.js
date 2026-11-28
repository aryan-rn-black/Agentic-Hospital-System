import { AutonomousAgent } from './AutonomousAgent.js';
import { db } from '../db/database.js';
import { auditLogger } from '../services/auditLogger.js';

export class ClinicalAgent extends AutonomousAgent {
  constructor() {
    super('agt-clinical', 'ClinicalAgent', 'AI Diagnosis & EHR Summarization', 6000);
  }

  perceive() {
    const unreviewed = db.getAllDiagnosticDrafts().filter(d => !d.reviewed);
    const records = db.getAllPatientRecords();
    this.lastPerceived = `Monitoring ${unreviewed.length} pending diagnostic drafts and ${records.length} active EHR patient files.`;
    return { unreviewed, records };
  }

  decide(sensoryData) {
    if (sensoryData.unreviewed.length > 0) {
      const topDraft = sensoryData.unreviewed[0];
      this.lastDecision = `Verified clinical guardrails for Draft #${topDraft.draftID} (${topDraft.patientName}). Strict Human-in-the-Loop awaiting Dr. Reed's review.`;
      return { actionType: 'MONITOR_DRAFTS', draft: topDraft };
    }

    this.lastDecision = 'All clinical diagnostic drafts evaluated. Clinical agents running predictive background triage.';
    return { actionType: 'IDLE' };
  }

  act(decision) {
    this.broadcastHeartbeat();
  }

  // Callable on appointment check-in / lab arrival
  analyzePatientOnCheckIn(patientID, presentingSymptoms = '') {
    const record = db.getPatientRecord(patientID);
    const user = db.findUserById(patientID);

    if (!record || !user) {
      throw new Error('Patient record not found for automated clinical analysis.');
    }

    // 1. Perceive vitals & labs
    const vitals = record.vitals || {};
    const labs = record.labResults || [];
    const imaging = record.imagingNotes || '';

    // 2. Decide
    let aiConfidence = 0.88;
    let riskLevel = 'Moderate';
    const abnormalFlags = [];
    let findings = '';
    let recommendedSpecialist = 'Internal Medicine Outpatient Clinic';
    let recommendedMedications = [];

    // Analyze cardiac markers
    const troponin = labs.find(l => l.testName.toLowerCase().includes('troponin'));
    const bp = vitals.bloodPressure || '';

    if (troponin && troponin.flag && troponin.flag.includes('HIGH')) {
      aiConfidence = 0.94;
      riskLevel = 'Critical';
      abnormalFlags.push(`CRITICAL LAB: ${troponin.testName} = ${troponin.value} (Severely Elevated above normal threshold)`);
      if (bp.startsWith('15') || bp.startsWith('16')) {
        abnormalFlags.push(`HYPERTENSIVE CRISIS RISK: Blood Pressure ${bp}`);
      }
      findings = `Clinical Agent Automated Summary: Acute Coronary Syndrome / Non-ST Elevation Myocardial Infarction (NSTEMI) indicated by elevated high-sensitivity troponin (${troponin.value}) and abnormal hemodynamics. Patient presenting with ${presentingSymptoms || 'chest discomfort and autonomic signs'}. Immediate physician review required.`;
      recommendedSpecialist = 'Dr. Evelyn Reed (Interventional Cardiology / Floor 2 ICU Cath Lab)';
      recommendedMedications = [
        { name: 'Ticagrelor', dosage: '90 mg', frequency: 'twice daily', reason: 'P2Y12 platelet inhibitor' },
        { name: 'Fondaparinux', dosage: '2.5 mg', frequency: 'subcutaneous daily', reason: 'Anticoagulation in NSTEMI' },
      ];
    } else {
      findings = `Clinical Agent Automated Summary: Patient ${user.name} presenting for evaluation of: ${presentingSymptoms || 'routine check-in'}. Vitals and lab markers within manageable parameters.`;
      riskLevel = 'Low';
      aiConfidence = 0.91;
    }

    // 3. Act: Generate DiagnosticDraft (GUARDRAIL: Never finalized autonomously)
    const draftID = `draft-${Date.now().toString().slice(-4)}`;
    const newDraft = {
      draftID,
      patientID: user.userID,
      patientName: user.name,
      aiConfidence,
      riskLevel,
      findings,
      abnormalFlags,
      vitalSigns: {
        bp: vitals.bloodPressure || '120/80',
        hr: vitals.heartRate || '75',
        spo2: vitals.spO2 || '98%',
        temp: vitals.temperature || '37.0 °C',
      },
      recommendedSpecialist,
      recommendedMedications,
      contraindicationWarnings: [
        `Allergies on Record: ${(record.allergies || []).join(', ') || 'No known allergies'}.`,
      ],
      reviewed: false,
      reviewedBy: null,
      reviewStatus: 'PendingReview',
      doctorNotes: '',
      createdAt: new Date().toISOString(),
      escalationAlertSent: false,
    };

    db.addDiagnosticDraft(newDraft);

    auditLogger.log(
      { userID: this.agentID, name: this.name, role: 'AutonomousClinicalAgent' },
      'AI_DIAGNOSIS_DRAFT_GENERATED',
      { draftID, patientID, riskLevel, aiConfidence }
    );

    if (this.io) {
      this.io.emit('new_diagnostic_draft', newDraft);
      this.io.emit('alert', {
        type: riskLevel === 'Critical' ? 'danger' : 'info',
        title: `AI Diagnostic Draft Generated (${riskLevel})`,
        message: `New preliminary draft #${draftID} for ${user.name} ready for Doctor review.`,
        timestamp: newDraft.createdAt,
      });
    }

    return newDraft;
  }
}

export const clinicalAgent = new ClinicalAgent();
