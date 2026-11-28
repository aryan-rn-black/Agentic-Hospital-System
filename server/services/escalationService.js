import { db } from '../db/database.js';
import { auditLogger } from './auditLogger.js';

class EscalationService {
  constructor() {
    this.io = null;
    this.timer = null;
  }

  init(io) {
    this.io = io;
    // Check every 15 seconds
    this.timer = setInterval(() => this.checkPendingCriticalDrafts(), 15000);
    console.log('[EscalationService] 10-Minute Clinical Safety Escalation Watcher Active.');
  }

  checkPendingCriticalDrafts() {
    const drafts = db.getAllDiagnosticDrafts();
    const now = Date.now();
    const TEN_MINUTES_MS = 10 * 60 * 1000;

    drafts.forEach(draft => {
      if (draft.riskLevel === 'Critical' && !draft.reviewed && !draft.escalationAlertSent) {
        const elapsedMs = now - new Date(draft.createdAt).getTime();

        if (elapsedMs >= TEN_MINUTES_MS) {
          // Trigger high-priority escalation
          db.updateDiagnosticDraft(draft.draftID, { escalationAlertSent: true });

          const alertPayload = {
            alertID: `ESC-${Date.now()}`,
            type: 'CRITICAL_CLINICAL_ESCALATION',
            draftID: draft.draftID,
            patientID: draft.patientID,
            patientName: draft.patientName,
            elapsedMinutes: Math.floor(elapsedMs / (60 * 1000)),
            message: `URGENT ESCALATION: Critical finding for patient ${draft.patientName} (${draft.findings.slice(0, 70)}...) has remained UNREVIEWED for >10 minutes! Immediate physician attention required!`,
            urgency: 'HIGH_ESCALATION',
            timestamp: new Date().toISOString(),
          };

          auditLogger.log(
            { userID: 'CLINICAL_SAFETY_MONITOR', name: 'Escalation Watcher', role: 'SafetyGuardrail' },
            'CRITICAL_UNREVIEWED_ESCALATION_TRIGGERED',
            alertPayload
          );

          if (this.io) {
            this.io.emit('critical_escalation_alert', alertPayload);
            this.io.emit('alert', {
              type: 'danger',
              title: 'Critical Escalation Alert',
              message: alertPayload.message,
              timestamp: alertPayload.timestamp,
            });
          }
        }
      }
    });
  }

  // Force trigger test helper
  triggerImmediateCheck() {
    this.checkPendingCriticalDrafts();
  }
}

export const escalationService = new EscalationService();
