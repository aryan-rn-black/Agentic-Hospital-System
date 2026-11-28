import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Edit3,
  Pill,
  ShieldAlert,
  FileCheck2,
  Clock,
  Sparkles,
  ArrowRight,
  Send,
  Lock,
  Compass,
} from 'lucide-react';

export default function DoctorConsole({ onNavigateTo3D }) {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState([]);
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [patientRecord, setPatientRecord] = useState(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [modifiedFindings, setModifiedFindings] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  // E-Prescription Builder state
  const [rxMeds, setRxMeds] = useState([
    { medicineName: 'Ticagrelor', dosage: '90 mg', frequency: 'Twice daily', duration: '12 Months', route: 'Oral' },
    { medicineName: 'Fondaparinux', dosage: '2.5 mg', frequency: 'Subcutaneous once daily', duration: '5 Days', route: 'Subcutaneous' },
  ]);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDose, setNewMedDose] = useState('');
  const [newMedFreq, setNewMedFreq] = useState('');
  const [pvSafety, setPvSafety] = useState(null);
  const [prescribingPatientID, setPrescribingPatientID] = useState('usr-pat-001');

  useEffect(() => {
    loadDrafts();
  }, []);

  const loadDrafts = async () => {
    setLoading(true);
    try {
      const data = await api.getDiagnosticDrafts();
      setDrafts(data.drafts || []);
      if (data.drafts && data.drafts.length > 0) {
        selectDraft(data.drafts[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectDraft = async (draft) => {
    setSelectedDraft(draft);
    setDoctorNotes(draft.doctorNotes || '');
    setModifiedFindings(draft.findings || '');
    setIsEditing(false);

    try {
      const pData = await api.getPatient(draft.patientID);
      setPatientRecord(pData.record);
      setPrescribingPatientID(draft.patientID);
      // Run auto safety check
      checkSafetyForDraft(draft.patientID, rxMeds);
    } catch (err) {
      console.error(err);
    }
  };

  const checkSafetyForDraft = async (patientID, meds) => {
    try {
      const safety = await api.checkPrescriptionSafety(patientID, meds);
      setPvSafety(safety);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewDecision = async (decision) => {
    if (!selectedDraft) return;

    try {
      const res = await api.reviewDraft(selectedDraft.draftID, {
        decision,
        doctorNotes,
        modifiedFindings: isEditing ? modifiedFindings : undefined,
      });

      alert(`Clinical review recorded: ${decision}. Logged into immutable audit ledger.`);
      await loadDrafts();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddMedicine = () => {
    if (!newMedName.trim()) return;
    const updated = [
      ...rxMeds,
      {
        medicineName: newMedName.trim(),
        dosage: newMedDose || '10mg',
        frequency: newMedFreq || 'Once daily',
        duration: '30 Days',
        route: 'Oral',
      },
    ];
    setRxMeds(updated);
    setNewMedName('');
    setNewMedDose('');
    setNewMedFreq('');
    checkSafetyForDraft(prescribingPatientID, updated);
  };

  const handleRemoveMedicine = (idx) => {
    const updated = rxMeds.filter((_, i) => i !== idx);
    setRxMeds(updated);
    checkSafetyForDraft(prescribingPatientID, updated);
  };

  const handleSignPrescription = async () => {
    try {
      const res = await api.signPrescription({
        patientID: prescribingPatientID,
        medicines: rxMeds,
        notes: doctorNotes,
      });

      alert(`E-Prescription ${res.prescription.prescriptionID} signed digitally! SHA-256 Hash: ${res.prescription.signatureHash}`);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Strict Human-in-the-Loop Clinical Guardrail Banner */}
      <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 flex items-start justify-between gap-3 text-xs text-amber-200">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-white uppercase tracking-wider">
              Strict Human-in-the-Loop Clinical Guardrail Enforced:
            </span>
            <p className="mt-0.5 text-amber-300">
              Autonomous AI Agents are strictly prohibited from finalizing patient diagnoses or issuing pharmacological orders. Every preliminary draft requires explicit licensed physician review, clinical sign-off, and cryptographic digital signature.
            </p>
          </div>
        </div>
        <span className="font-mono text-[10px] bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-lg border border-amber-500/30 font-bold shrink-0">
          HL7 FHIR & HITL ACTIVE
        </span>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Triage & Patient Diagnostic Queue */}
        <div className="glass-panel p-4 rounded-3xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-sky-400" /> Patient Triage Queue
            </h3>
            <span className="text-xs font-mono text-slate-400">{drafts.length} Cases</span>
          </div>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {drafts.map((d) => {
              const isSelected = selectedDraft?.draftID === d.draftID;
              const isCritical = d.riskLevel === 'Critical';

              return (
                <div
                  key={d.draftID}
                  onClick={() => selectDraft(d)}
                  className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-sky-950/70 border-sky-400 shadow-lg shadow-sky-500/10'
                      : 'bg-slate-900/70 hover:bg-slate-800/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{d.patientName}</span>
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                        isCritical
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {d.riskLevel}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 truncate">{d.findings}</div>

                  <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                    <span className="font-mono text-sky-400">AI Conf: {(d.aiConfidence * 100).toFixed(0)}%</span>
                    <span className={`font-semibold ${d.reviewed ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {d.reviewed ? 'Reviewed & Signed' : 'Pending Doctor Review'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center 2 Columns: Side-by-Side Reviewer (Raw EHR vs AI Proposal) */}
        <div className="lg:col-span-3 space-y-5">
          {selectedDraft ? (
            <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-5">
              {/* Draft Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">Diagnostic Proposal #{selectedDraft.draftID}</h3>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 font-mono">
                      Patient: {selectedDraft.patientName}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Created: {new Date(selectedDraft.createdAt).toLocaleString()} • AI Model: ClinicalAgent DeepReason
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-300 bg-slate-800 px-2.5 py-1 rounded-xl">
                    Confidence: <strong className="text-sky-400">{(selectedDraft.aiConfidence * 100).toFixed(0)}%</strong>
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-xl font-mono ${
                      selectedDraft.reviewed
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                    }`}
                  >
                    Status: {selectedDraft.reviewStatus}
                  </span>
                </div>
              </div>

              {/* Side-by-Side View */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Panel: Raw Clinical EHR Data */}
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <span>1. Raw Patient EHR & Diagnostics</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Medical History:</span>
                    <p className="text-xs text-slate-200">{patientRecord?.history || 'Loading clinical history...'}</p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
                    <span className="text-[10px] text-rose-300 block font-bold">Documented Allergies:</span>
                    <p className="text-xs text-rose-200 font-semibold">
                      {(patientRecord?.allergies || []).join(', ') || 'No documented allergies.'}
                    </p>
                  </div>

                  {/* Vitals */}
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold mb-1">Current Vitals:</span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded-lg bg-slate-800">
                        <span className="text-[10px] text-slate-400">BP:</span>{' '}
                        <strong className="text-white">{selectedDraft.vitalSigns?.bp} mmHg</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-800">
                        <span className="text-[10px] text-slate-400">HR:</span>{' '}
                        <strong className="text-white">{selectedDraft.vitalSigns?.hr} bpm</strong>
                      </div>
                    </div>
                  </div>

                  {/* Imaging & Labs */}
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold mb-1">PACS 3T MRI & Imaging:</span>
                    <p className="text-xs text-slate-300 leading-snug">
                      {patientRecord?.imagingNotes || '3T Cardiac MRI shows focal delayed enhancement & hypokinesia (EF 46%).'}
                    </p>
                  </div>
                </div>

                {/* Right Panel: AI Diagnostic Draft & Recommendations */}
                <div className="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/30 space-y-3">
                  <div className="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> 2. AI Clinical Proposal
                    </span>
                    <button
                      onClick={() => setIsEditing(!isEditing)}
                      className="text-[10px] text-sky-300 hover:text-white flex items-center gap-1 font-normal"
                    >
                      <Edit3 className="w-3 h-3" /> {isEditing ? 'Cancel Edit' : 'Edit Text'}
                    </button>
                  </div>

                  {/* Findings */}
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Primary Clinical Impression:</span>
                    {isEditing ? (
                      <textarea
                        rows={4}
                        value={modifiedFindings}
                        onChange={(e) => setModifiedFindings(e.target.value)}
                        className="w-full mt-1 p-2 rounded-xl bg-slate-900 border border-sky-400 text-xs text-white"
                      />
                    ) : (
                      <p className="text-xs text-slate-100 leading-relaxed font-medium bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                        {modifiedFindings}
                      </p>
                    )}
                  </div>

                  {/* Abnormal Flags */}
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 block font-semibold">Flagged Abnormalities:</span>
                    {selectedDraft.abnormalFlags?.map((flag, idx) => (
                      <div key={idx} className="text-[11px] text-amber-300 bg-amber-950/40 p-1.5 rounded-lg border border-amber-500/20">
                        • {flag}
                      </div>
                    ))}
                  </div>

                  {/* Recommended Specialist */}
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Recommended Specialist:</span>
                    <span className="text-xs font-bold text-white">{selectedDraft.recommendedSpecialist}</span>
                  </div>
                </div>
              </div>

              {/* Doctor Review Actions & Notes */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-white block">Physician Sign-Off & Clinical Orders:</span>
                <textarea
                  rows={2}
                  placeholder="Enter physician clinical notes, modifications, or instructions..."
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    onClick={() => handleReviewDecision('Rejected')}
                    className="px-4 py-2 rounded-xl bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold flex items-center gap-1.5 border border-rose-500/40 transition-all"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject Draft</span>
                  </button>

                  <button
                    onClick={() => handleReviewDecision('Modified')}
                    className="px-4 py-2 rounded-xl bg-amber-600/30 hover:bg-amber-600 text-amber-300 hover:text-white text-xs font-bold flex items-center gap-1.5 border border-amber-500/40 transition-all"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Approve with Modifications</span>
                  </button>

                  <button
                    onClick={() => handleReviewDecision('Approved')}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/30 transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>1-Click Validate & Sign Off</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-12 rounded-3xl text-center text-slate-400 text-xs">
              Select a diagnostic case from the triage queue to review.
            </div>
          )}

          {/* Pharmacovigilance & E-Prescription Digital Builder */}
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Pill className="w-4 h-4 text-indigo-400" /> Pharmacovigilance Engine & E-Prescription Builder
              </h3>
              <span className="text-xs text-indigo-300 font-mono">Automated Cross-Check Active</span>
            </div>

            {/* Safety Warning Banner */}
            {pvSafety && (
              <div
                className={`p-3 rounded-2xl border text-xs ${
                  pvSafety.severity === 'CRITICAL_STOP'
                    ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                    : pvSafety.severity === 'WARNING_MONITOR'
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200'
                    : 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                }`}
              >
                <div className="font-bold mb-1 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Pharmacovigilance Result: {pvSafety.severity}</span>
                </div>
                {pvSafety.flags?.map((f, i) => (
                  <div key={i} className="text-[11px] leading-tight">
                    • {f}
                  </div>
                ))}
              </div>
            )}

            {/* Medicines List */}
            <div className="space-y-2">
              <span className="text-xs text-slate-400 block font-semibold">Active Prescription Items:</span>
              {rxMeds.map((med, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{med.medicineName}</span>
                    <span className="text-slate-400 ml-2">
                      {med.dosage} • {med.frequency} • {med.duration} ({med.route})
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveMedicine(idx)}
                    className="text-rose-400 hover:text-rose-300 text-xs px-2 py-0.5 rounded"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Add Medicine Inline Form */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-1">
              <input
                type="text"
                placeholder="Drug name (e.g. Ticagrelor)..."
                value={newMedName}
                onChange={(e) => setNewMedName(e.target.value)}
                className="p-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Dosage (e.g. 90 mg)..."
                value={newMedDose}
                onChange={(e) => setNewMedDose(e.target.value)}
                className="p-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Frequency (e.g. Twice daily)..."
                value={newMedFreq}
                onChange={(e) => setNewMedFreq(e.target.value)}
                className="p-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddMedicine}
                className="py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold"
              >
                + Add Medication
              </button>
            </div>

            {/* Digitally Sign Prescription */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={handleSignPrescription}
                disabled={pvSafety && !pvSafety.isSafe}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg transition-all ${
                  pvSafety && !pvSafety.isSafe
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white shadow-indigo-500/30'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>Digitally Sign Prescription (SHA-256 Signature)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
