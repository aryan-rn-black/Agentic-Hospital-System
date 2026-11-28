// HL7 FHIR inspired JSON Schema converter and validator
export function convertPatientToFHIR(patient, record) {
  return {
    resourceType: 'Patient',
    id: patient.userID,
    identifier: [
      {
        use: 'official',
        system: 'urn:oid:ahs.hospital.mrn',
        value: `MRN-${patient.userID.toUpperCase()}`,
      },
    ],
    active: true,
    name: [
      {
        use: 'official',
        text: patient.name,
      },
    ],
    telecom: [
      {
        system: 'phone',
        value: patient.phone,
        use: 'mobile',
      },
      {
        system: 'email',
        value: patient.email,
      },
    ],
    extension: [
      {
        url: 'http://hl7.org/fhir/StructureDefinition/patient-bloodGroup',
        valueString: patient.bloodGroup || 'Unknown',
      },
      {
        url: 'http://ahs.med/fhir/StructureDefinition/patient-allergies',
        valueString: (record?.allergies || []).join('; '),
      },
    ],
  };
}

export function convertDiagnosticDraftToFHIR(draft) {
  return {
    resourceType: 'DiagnosticReport',
    id: draft.draftID,
    status: draft.reviewed ? 'final' : 'preliminary',
    category: [
      {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/v2-0074',
            code: 'AI_CLINICAL_SUMMARY',
            display: 'AI Clinical Assessment & EHR Summarization',
          },
        ],
      },
    ],
    code: {
      text: draft.findings.slice(0, 80) + '...',
    },
    subject: {
      reference: `Patient/${draft.patientID}`,
      display: draft.patientName,
    },
    effectiveDateTime: draft.createdAt,
    conclusion: draft.findings,
    extension: [
      {
        url: 'http://ahs.med/fhir/ai-confidence',
        valueDecimal: draft.aiConfidence,
      },
      {
        url: 'http://ahs.med/fhir/risk-level',
        valueString: draft.riskLevel,
      },
    ],
  };
}

export function convertPrescriptionToFHIR(prescription) {
  return {
    resourceType: 'MedicationRequest',
    id: prescription.prescriptionID,
    status: prescription.status === 'DoctorSigned' ? 'active' : 'draft',
    intent: 'order',
    subject: {
      reference: `Patient/${prescription.patientID}`,
      display: prescription.patientName,
    },
    requester: {
      reference: `Practitioner/${prescription.doctorID}`,
      display: prescription.doctorName,
    },
    authoredOn: prescription.issuedDate,
    dosageInstruction: (prescription.medicines || []).map(m => ({
      text: `${m.medicineName} ${m.dosage} - ${m.frequency} (${m.duration}) via ${m.route || 'Oral'}`,
      timing: {
        code: { text: m.frequency },
      },
      route: { text: m.route || 'Oral' },
    })),
  };
}
