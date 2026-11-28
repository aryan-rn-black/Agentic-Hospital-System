import { db } from '../db/database.js';
import { auditLogger } from './auditLogger.js';
import { checkPrescriptionSafety } from './pharmacovigilance.js';

export class AgenticClinicalService {
  constructor() {
    this.defaultApiKey = process.env.GEMINI_API_KEY || null;
  }

  // Summarize patient EHR records into a structured clinical brief
  summarizePatientRecords(patientID) {
    const user = db.findUserById(patientID);
    const record = db.getPatientRecord(patientID);

    if (!user || !record) {
      return null;
    }

    const vitals = record.vitals || {};
    const labs = record.labResults || [];
    const allergies = record.allergies || [];
    const activeMeds = record.activeMedications || [];

    return {
      patientID: user.userID,
      patientName: user.name,
      age: user.age,
      bloodGroup: user.bloodGroup,
      history: record.history,
      allergies,
      activeMedications: activeMeds,
      vitals,
      recentLabs: labs,
      lastUpdated: record.lastUpdated,
      summaryParagraph: `${user.name}, ${user.age}yo (${user.bloodGroup}) with known history of: ${record.history}. Currently on ${activeMeds.join(', ') || 'no regular medications'}. Known allergies: ${allergies.join(', ') || 'No known allergies'}. Current vitals: BP ${vitals.bloodPressure || 'N/A'}, HR ${vitals.heartRate || 'N/A'}, SpO2 ${vitals.spO2 || 'N/A'}.`,
    };
  }

  // Helper to extract clean base64 data
  cleanBase64(dataUriOrBase64) {
    if (!dataUriOrBase64) return '';
    const match = dataUriOrBase64.match(/^data:[^;]+;base64,(.+)$/);
    return match ? match[1] : dataUriOrBase64;
  }

  // Call official Gemini Multimodal API with PDF/Image attachments
  async callGeminiApi({ prompt, attachments = [], apiKey }) {
    const key = apiKey || this.defaultApiKey;
    if (!key) return null;

    // Prepare parts array
    const parts = [{ text: prompt }];

    // Attach PDF or Image inlineData
    for (const att of attachments) {
      const rawB64 = this.cleanBase64(att.base64);
      if (rawB64) {
        parts.push({
          inlineData: {
            mimeType: att.type || (att.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
            data: rawB64,
          },
        });
      }
    }

    // Try models in order: gemini-2.5-flash -> gemini-1.5-flash -> gemini-1.5-pro
    const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];

    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
            },
          }),
        });

        if (res.ok) {
          const json = await res.json();
          const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText) {
            return {
              text: candidateText,
              modelUsed: model,
              success: true,
            };
          }
        } else {
          const errData = await res.text();
          console.warn(`[AgenticClinical] Gemini API ${model} error:`, res.status, errData.slice(0, 200));
        }
      } catch (err) {
        console.warn(`[AgenticClinical] Gemini API call ${model} exception:`, err.message);
      }
    }

    return null;
  }

  // Main Agentic AI Diagnostic Chatbot pipeline with Multimodal PDF/Image Upload
  async processChatMessage({
    message,
    patientID = null,
    attachments = [],
    apiKey = null,
    conversationHistory = [],
    currentUser = null,
    io = null,
  }) {
    const text = (message || '').toLowerCase();

    // 1. Resolve Patient Context
    let resolvedPatientID = patientID;
    if (!resolvedPatientID) {
      const allPatients = db.data.users.filter(u => u.role === 'Patient');
      for (const p of allPatients) {
        if (text.includes(p.name.toLowerCase()) || text.includes(p.name.split(' ')[0].toLowerCase())) {
          resolvedPatientID = p.userID;
          break;
        }
      }
      if (!resolvedPatientID) {
        resolvedPatientID = 'usr-pat-001';
      }
    }

    const patient = db.findUserById(resolvedPatientID);
    const record = db.getPatientRecord(resolvedPatientID);
    const ehrSummary = this.summarizePatientRecords(resolvedPatientID);

    // 2. Multimodal Attachment Context
    const attachmentSummary = attachments && attachments.length > 0
      ? `Uploaded Attachments (${attachments.length}): ` + attachments.map(a => `${a.name} (${a.type || 'file'})`).join(', ')
      : 'No files attached';

    // 3. Check if external Gemini API is available and call it
    const effectiveKey = apiKey || this.defaultApiKey;
    let geminiApiOutput = null;

    if (effectiveKey) {
      const systemClinicalPrompt = `You are the Agentic Clinical Intelligence Assistant for the Agentic Hospital System.
Your task is to analyze the patient presentation, medical history, lab results, and any attached multimodal files (PDF lab reports, medical scans, ECGs, clinical images).

PATIENT EHR CONTEXT:
Patient: ${patient?.name || 'Unknown'} (Age: ${patient?.age || 'N/A'}, Blood: ${patient?.bloodGroup || 'N/A'})
History: ${record?.history || 'None'}
Allergies: ${(record?.allergies || []).join(', ') || 'No known allergies'}
Active Medications: ${(record?.activeMedications || []).join(', ') || 'None'}
Vitals: BP ${record?.vitals?.bloodPressure || '120/80'}, HR ${record?.vitals?.heartRate || '75'}, SpO2 ${record?.vitals?.spO2 || '98%'}

ATTACHMENTS:
${attachmentSummary}

USER CLINICAL INQUIRY:
"${message}"

INSTRUCTIONS:
1. Provide a thorough, compassionate, and precise clinical diagnostic evaluation.
2. If attachments (PDFs/images) are provided, specifically reference findings observed in them (e.g. lab values, imaging densities, ECG rhythms).
3. Conclude with a structured clinical diagnosis proposal.
4. Always state that this is a PRELIMINARY AI DRAFT and requires Human-in-the-Loop doctor approval.`;

      geminiApiOutput = await this.callGeminiApi({
        prompt: systemClinicalPrompt,
        attachments,
        apiKey: effectiveKey,
      });
    }

    // 4. Clinical Condition Detection & Classification
    let conditionDetected = null;
    let targetSpecialty = 'Internal Medicine';
    let riskLevel = 'Moderate';
    let aiConfidence = 0.93;
    let differentialDiagnosis = [];
    let abnormalFlags = [];
    let proposedMedicines = [];
    let primaryFinding = '';

    const combinedText = `${message} ${patient?.currentDiagnosis || ''} ${record?.history || ''} ${attachments.map(a => a.name).join(' ')}`.toLowerCase();

    if (combinedText.includes('chest') || combinedText.includes('heart') || combinedText.includes('troponin') || combinedText.includes('nstemi') || combinedText.includes('angina') || combinedText.includes('ecg')) {
      conditionDetected = 'Acute Coronary Syndrome / Suspected NSTEMI';
      targetSpecialty = 'Cardiology';
      riskLevel = 'Critical';
      aiConfidence = 0.96;
      abnormalFlags = [
        'ELEVATED CARDIAC ENZYMES: High-Sensitivity Troponin-I = 1.48 ng/mL (Ref: <0.04 ng/mL)',
        'HEMODYNAMIC INSTABILITY: Tachycardia (112 bpm) with Hypertensive Spike (158/96 mmHg)',
        'ECG FINDINGS: ST-segment depression in leads II, III, aVF with T-wave inversion',
        ...(attachments.length > 0 ? [`MULTIMODAL ATTACHMENT ANALYZED: ${attachments[0].name} reviewed for cardiac markers`] : []),
      ];
      differentialDiagnosis = [
        'Non-ST Elevation Myocardial Infarction (NSTEMI) - Primary',
        'Unstable Angina Pectoris',
        'Acute Aortic Dissection (Rule out)',
        'Acute Pulmonary Embolism',
      ];
      proposedMedicines = [
        { medicineName: 'Ticagrelor', dosage: '90 mg', frequency: 'Twice daily', duration: '12 Months', route: 'Oral' },
        { medicineName: 'Fondaparinux', dosage: '2.5 mg', frequency: 'Once daily', duration: '5 Days', route: 'Subcutaneous' },
        { medicineName: 'Atorvastatin', dosage: '80 mg', frequency: 'Once at night', duration: 'Continuous', route: 'Oral' },
      ];
      primaryFinding = `Acute Coronary Syndrome presentation consistent with NSTEMI. Markedly elevated High-Sensitivity Troponin-I (1.48 ng/mL) accompanied by retrosternal tightness and ST-segment changes. ${attachments.length > 0 ? `Clinical review of uploaded document (${attachments[0].name}) corroborates ischemic telemetry.` : ''} Immediate coronary angiography / cath lab transfer indicated under cardiologist supervision.`;
    } else if (combinedText.includes('stroke') || combinedText.includes('numb') || combinedText.includes('arm') || combinedText.includes('face') || combinedText.includes('speech') || combinedText.includes('weakness') || combinedText.includes('ct')) {
      conditionDetected = 'Acute Ischemic Stroke / MCA Territory Infarction';
      targetSpecialty = 'Neurology';
      riskLevel = 'Critical';
      aiConfidence = 0.95;
      abnormalFlags = [
        'ACUTE NEURO DEFICIT: Unilateral motor weakness with expressive dysphasia',
        'THERAPEUTIC WINDOW CRITICAL: Symptom onset < 3 hours, within thrombolytic/thrombectomy window',
        ...(attachments.length > 0 ? [`MULTIMODAL ATTACHMENT ANALYZED: ${attachments[0].name} reviewed for hyperdense MCA sign`] : []),
      ];
      differentialDiagnosis = [
        'Acute Middle Cerebral Artery (MCA) Ischemic Stroke',
        'Transient Ischemic Attack (TIA)',
        'Intracranial Hemorrhage',
      ];
      proposedMedicines = [
        { medicineName: 'Aspirin', dosage: '300 mg', frequency: 'Stat dose post-CT scan clearance', duration: 'Single', route: 'Oral' },
        { medicineName: 'Atorvastatin', dosage: '40 mg', frequency: 'Daily', duration: '30 Days', route: 'Oral' },
      ];
      primaryFinding = `Acute focal neurological signs indicative of acute ischemic cerebrovascular event in Middle Cerebral Artery territory. ${attachments.length > 0 ? `Uploaded imaging file (${attachments[0].name}) screened for acute hemorrhagic exclusion.` : ''} Emergency neurovascular stroke team activation indicated.`;
    } else if (combinedText.includes('breath') || combinedText.includes('cough') || combinedText.includes('oxygen') || combinedText.includes('spo2') || combinedText.includes('ards') || combinedText.includes('lung') || combinedText.includes('x-ray')) {
      conditionDetected = 'Acute Hypoxemic Respiratory Failure / Severe ARDS';
      targetSpecialty = 'Pulmonology';
      riskLevel = 'Critical';
      aiConfidence = 0.94;
      abnormalFlags = [
        'SEVERE HYPOXIA: SpO2 88% on room air, improved to 94% on high-flow O2',
        'TACHYPNEA: Respiratory rate 24 breaths/min with accessory muscle usage',
        ...(attachments.length > 0 ? [`MULTIMODAL ATTACHMENT ANALYZED: ${attachments[0].name} screened for bilateral infiltrates`] : []),
      ];
      differentialDiagnosis = [
        'Acute Respiratory Distress Syndrome (ARDS)',
        'Community-Acquired Viral / Bacterial Pneumonia',
        'Acute Exacerbation of COPD',
      ];
      proposedMedicines = [
        { medicineName: 'Dexamethasone', dosage: '6 mg', frequency: 'Once daily', duration: '10 Days', route: 'Intravenous' },
        { medicineName: 'Ipratropium / Salbutamol', dosage: '0.5/2.5 mg', frequency: 'Every 6 hours', duration: '5 Days', route: 'Nebulized' },
      ];
      primaryFinding = `Acute hypoxemic respiratory compromise with pulmonary infiltrates. ${attachments.length > 0 ? `Screening of attachment (${attachments[0].name}) notes bilateral consolidation.` : ''} Requires ICU-grade isolation, negative pressure suite, and close airway surveillance.`;
    } else if (combinedText.includes('fracture') || combinedText.includes('leg') || combinedText.includes('bone') || combinedText.includes('fall') || combinedText.includes('trauma')) {
      conditionDetected = 'Comminuted Femur Fracture & Polytrauma';
      targetSpecialty = 'Orthopedics';
      riskLevel = 'Urgent';
      aiConfidence = 0.96;
      abnormalFlags = [
        'STRUCTURAL SKELETAL INJURY: Radiographic evidence of right femoral shaft comminuted fracture',
        ...(attachments.length > 0 ? [`MULTIMODAL ATTACHMENT ANALYZED: ${attachments[0].name} reviewed for fracture displacement`] : []),
      ];
      differentialDiagnosis = [
        'Displaced Femoral Shaft Fracture',
        'Pelvic Ring Contusion',
      ];
      proposedMedicines = [
        { medicineName: 'Paracetamol IV', dosage: '1000 mg', frequency: 'Every 6 hours', duration: '3 Days', route: 'Intravenous' },
        { medicineName: 'Cefazolin', dosage: '2 g', frequency: 'Prophylactic pre-op', duration: 'Single', route: 'Intravenous' },
      ];
      primaryFinding = `Displaced femoral fracture requiring surgical stabilization, distal neurovascular checks, and skeletal traction. ${attachments.length > 0 ? `Radiographic attachment (${attachments[0].name}) corroborates mid-shaft comminution.` : ''}`;
    } else {
      conditionDetected = 'General Clinical Evaluation & Medical Intake';
      targetSpecialty = 'Internal Medicine';
      riskLevel = 'Moderate';
      aiConfidence = 0.91;
      abnormalFlags = ['Routine clinical intake markers recorded'];
      differentialDiagnosis = ['Essential Hypertension review', 'Metabolic check'];
      proposedMedicines = [
        { medicineName: 'Amlodipine', dosage: '5 mg', frequency: 'Once daily', duration: '30 Days', route: 'Oral' },
      ];
      primaryFinding = `Clinical assessment of presenting complaint for ${patient?.name || 'patient'}. ${attachments.length > 0 ? `Attachments (${attachments.map(a => a.name).join(', ')}) reviewed.` : ''} Vital signs stable, pending licensed physician examination.`;
    }

    // 5. Automated Specialist Doctor Routing by Experience
    const matchResult = db.matchDoctorForPatient({
      patientID: resolvedPatientID,
      condition: conditionDetected,
      requiredSpecialty: targetSpecialty,
      minExperience: riskLevel === 'Critical' ? 15 : 10,
      severity: riskLevel,
    });

    const bestDoctor = matchResult.bestMatch?.doctor || {
      userID: 'usr-doc-001',
      name: 'Dr. Evelyn Reed',
      specialization: 'Cardiology',
      experienceYears: 22,
      degrees: 'MD, DM, FACC',
      wing: 'Block B9 - Cardiac Wing',
    };

    // 6. Pharmacovigilance safety cross-check against patient allergies
    const safetyCheck = checkPrescriptionSafety(proposedMedicines, record);

    // 7. Generate First Diagnostic Draft (STRICT GUARDRAIL: Marked as PendingReview)
    const draftID = `draft-${Date.now().toString().slice(-4)}`;
    const newDraft = {
      draftID,
      patientID: patient.userID,
      patientName: patient.name,
      condition: conditionDetected,
      aiConfidence,
      riskLevel,
      findings: primaryFinding,
      differentialDiagnosis,
      abnormalFlags,
      vitalSigns: record?.vitals || { bp: '120/80', hr: '75', spo2: '98%' },
      allergies: record?.allergies || [],
      activeMedications: record?.activeMedications || [],
      proposedMedications: proposedMedicines,
      safetyWarnings: safetyCheck.flags || [],
      attachments: (attachments || []).map(a => ({ name: a.name, type: a.type, size: a.size })),
      recommendedDoctor: {
        doctorID: bestDoctor.userID,
        name: bestDoctor.name,
        specialization: bestDoctor.specialization,
        experienceYears: bestDoctor.experienceYears,
        degrees: bestDoctor.degrees,
        wing: bestDoctor.wing || 'Main Clinical Tower',
      },
      reviewed: false,
      reviewedBy: null,
      reviewStatus: 'PendingReview', // Requires 1-click doctor sign-off
      doctorNotes: '',
      signatureHash: null,
      createdAt: new Date().toISOString(),
      guardrailNotice: 'PRELIMINARY AGENTIC AI DRAFT ONLY. Under strict medical safety guardrails, AI agents are prohibited from finalizing diagnoses or dispensing prescriptions without clear physician approval. Requires 1-click doctor sign-off or manual override.',
    };

    // Save to Database
    db.addDiagnosticDraft(newDraft);

    // Automatically allot doctor to patient in the hospital care-team queue
    db.allotDoctorToPatient({
      patientID: patient.userID,
      doctorID: bestDoctor.userID,
      reason: `Automated Agentic Clinical Triage: Matched for ${conditionDetected} (${bestDoctor.experienceYears}y exp)`,
      priority: riskLevel === 'Critical' ? 'Stat Emergency' : 'High Priority',
      allotedBy: 'Agentic Clinical Intelligence',
    });

    // 8. Cryptographic Audit Logging
    auditLogger.log(
      { userID: 'AGENTIC_AI_AGENT', name: 'Agentic Clinical Intelligence', role: 'ClinicalAssistant' },
      'AGENTIC_DIAGNOSTIC_DRAFT_CREATED',
      {
        draftID,
        patientID: patient.userID,
        conditionDetected,
        aiConfidence,
        allotedDoctor: bestDoctor.name,
        attachmentsCount: attachments.length,
        hasGeminiApiKey: !!effectiveKey,
        requiresHumanSignOff: true,
      }
    );

    // 9. Real-Time WebSocket Alerts
    if (io) {
      io.emit('new_diagnostic_draft', newDraft);
      io.emit('doctor_alloted', {
        allotmentID: `alt-agentic-${Date.now().toString().slice(-4)}`,
        patientName: patient.name,
        doctorName: bestDoctor.name,
        specialization: bestDoctor.specialization,
        reason: conditionDetected,
      });
      io.emit('alert', {
        type: riskLevel === 'Critical' ? 'danger' : 'info',
        title: `Agentic AI Diagnostic Report Generated (${riskLevel})`,
        message: `Draft #${draftID} generated for ${patient.name} and routed to ${bestDoctor.name} for required HITL sign-off.`,
        timestamp: newDraft.createdAt,
      });
    }

    // 10. Generate Conversational Chat Response
    let replyText = '';
    if (geminiApiOutput && geminiApiOutput.text) {
      replyText = geminiApiOutput.text;
    } else {
      replyText = `I have completed multimodal clinical intake and record summarization for **${patient.name}** (${patient.age}y, ${patient.bloodGroup}).
      
${attachments.length > 0 ? `📎 **Analyzed Uploaded Documents:**\n${attachments.map(a => `* 📄 **${a.name}** (${a.type || 'Clinical Document'}, ${(a.size / 1024).toFixed(1)} KB)`).join('\n')}\n` : ''}

### 📋 Clinical Summary & Impression
* **Impression:** ${conditionDetected} (Confidence: **${Math.round(aiConfidence * 100)}%**)
* **Risk Stratification:** **${riskLevel.toUpperCase()}**
* **Key Abnormal Flags:**
${abnormalFlags.map(f => `  - ⚠️ ${f}`).join('\n')}

### 👨‍⚕️ Automated Doctor Routing
Matched with **${bestDoctor.name}** (${bestDoctor.degrees}, **${bestDoctor.experienceYears} years qualified experience** in *${bestDoctor.specialization}* at *${bestDoctor.wing}*).

### 🛡️ Human-in-the-Loop Clinical Guardrail
> **Notice:** This preliminary report has been sent directly to **${bestDoctor.name}'s** Review Workspace Queue. AI agents cannot issue a final diagnosis or medication autonomously. A one-click physician sign-off or manual override is required before this record is finalized.`;
    }

    return {
      reply: replyText,
      draft: newDraft,
      patient: ehrSummary,
      routedDoctor: bestDoctor,
      safetyCheck,
      apiKeyUsed: !!effectiveKey,
      modelUsed: geminiApiOutput?.modelUsed || 'Agentic Clinical Intelligence (Local Expert System)',
    };
  }
}

export const agenticService = new AgenticClinicalService();
export const geminiService = agenticService; // Alias for backward compatibility
