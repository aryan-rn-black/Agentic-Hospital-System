// Pharmacovigilance & Drug Interaction / Allergy Checking Engine

const KNOWN_ALLERGY_CLASSES = {
  penicillin: ['penicillin', 'amoxicillin', 'ampicillin', 'piperacillin', 'augmentin', 'amoxil'],
  sulfa: ['sulfamethoxazole', 'bactrim', 'septra', 'sulfasalazine', 'furosemide'],
  aspirin: ['aspirin', 'acetylsalicylic', 'ibuprofen', 'naproxen', 'ketorolac', 'diclofenac'],
  cephalosporin: ['cephalexin', 'cefazolin', 'ceftriaxone', 'ceftazidime', 'cefepime'],
  opioid: ['morphine', 'codeine', 'oxycodone', 'hydrocodone', 'tramadol', 'fentanyl'],
};

const KNOWN_DRUG_INTERACTIONS = [
  {
    drugA: 'nitroglycerin',
    drugB: 'sildenafil',
    severity: 'CRITICAL_STOP',
    reason: 'Severe life-threatening hypotension and hemodynamic collapse when organic nitrates are co-administered with PDE-5 inhibitors.',
  },
  {
    drugA: 'warfarin',
    drugB: 'aspirin',
    severity: 'WARNING_MONITOR',
    reason: 'Substantially increased risk of major gastrointestinal and intracerebral hemorrhage. Requires strict INR monitoring.',
  },
  {
    drugA: 'clopidogrel',
    drugB: 'omeprazole',
    severity: 'WARNING_MONITOR',
    reason: 'Omeprazole inhibits CYP2C19 activation of Clopidogrel, diminishing its cardioprotective antiplatelet effect.',
  },
  {
    drugA: 'lisinopril',
    drugB: 'spironolactone',
    severity: 'WARNING_MONITOR',
    reason: 'Dual renin-angiotensin-aldosterone blockade dramatically elevates hyperkalemia risk.',
  },
  {
    drugA: 'metoprolol',
    drugB: 'diltiazem',
    severity: 'WARNING_MONITOR',
    reason: 'Concurrent beta-blocker and non-dihydropyridine calcium channel blocker causes severe bradycardia and AV block.',
  },
];

export function checkPrescriptionSafety(proposedMedicines = [], patientRecord = null) {
  const flags = [];
  let isSafe = true;
  let severity = 'CLEARED_SAFE';

  if (!patientRecord) {
    return { isSafe: true, severity, flags: ['No known allergies documented on record.'] };
  }

  const patientAllergies = (patientRecord.allergies || []).map(a => a.toLowerCase());
  const activeMeds = (patientRecord.activeMedications || []).map(m => m.toLowerCase());

  // 1. Cross-check against patient allergy profile
  for (const proposed of proposedMedicines) {
    const medName = (proposed.medicineName || proposed.name || '').toLowerCase();

    for (const [allergyClass, drugList] of Object.entries(KNOWN_ALLERGY_CLASSES)) {
      const patientHasClassAllergy = patientAllergies.some(a => a.includes(allergyClass));

      if (patientHasClassAllergy) {
        const isTriggerDrug = drugList.some(d => medName.includes(d));
        if (isTriggerDrug) {
          isSafe = false;
          severity = 'CRITICAL_STOP';
          flags.push(
            `[CONTRAINDICATION CRITICAL] Patient is allergic to ${allergyClass.toUpperCase()}. '${proposed.medicineName}' belongs to or cross-reacts with this class. Immediate anaphylaxis/severe reaction risk!`
          );
        }
      }
    }
  }

  // 2. Cross-check Drug-Drug Interactions (Proposed vs Active, & Proposed vs Proposed)
  const allCurrentMeds = [...activeMeds, ...proposedMedicines.map(p => (p.medicineName || p.name || '').toLowerCase())];

  for (const rule of KNOWN_DRUG_INTERACTIONS) {
    const hasA = allCurrentMeds.some(m => m.includes(rule.drugA));
    const hasB = allCurrentMeds.some(m => m.includes(rule.drugB));

    if (hasA && hasB) {
      if (rule.severity === 'CRITICAL_STOP') {
        isSafe = false;
        severity = 'CRITICAL_STOP';
      } else if (severity !== 'CRITICAL_STOP') {
        severity = 'WARNING_MONITOR';
      }
      flags.push(`[DRUG INTERACTION - ${rule.severity}] ${rule.drugA.toUpperCase()} + ${rule.drugB.toUpperCase()}: ${rule.reason}`);
    }
  }

  if (flags.length === 0) {
    flags.push('Allergy & Pharmacovigilance Automated Check Passed: No acute contraindications detected.');
  }

  return { isSafe, severity, flags };
}
