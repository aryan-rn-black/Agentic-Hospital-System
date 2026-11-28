import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useSocket } from '../context/SocketContext';
import {
  UserCheck,
  Award,
  Stethoscope,
  Briefcase,
  Star,
  Users,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  Building,
  GraduationCap,
  Calendar,
  AlertCircle,
  TrendingUp,
  MapPin,
  ChevronRight,
  Phone,
  Mail,
  Zap,
} from 'lucide-react';

export default function StaffDirectory({ onSelectDoctorFor3D }) {
  const { connected } = useSocket();
  const [activeTab, setActiveTab] = useState('match-engine'); // 'match-engine' | 'doctors' | 'staff' | 'allotments'
  const [doctors, setDoctors] = useState([]);
  const [allStaff, setAllStaff] = useState([]);
  const [allotments, setAllotments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Matching Engine State
  const [selectedPatientId, setSelectedPatientId] = useState('usr-pat-001');
  const [symptomsInput, setSymptomsInput] = useState('Acute chest pressure, radiating to left arm, elevated Troponin-I');
  const [minExpYears, setMinExpYears] = useState('15');
  const [severityLevel, setSeverityLevel] = useState('Critical');
  const [matchResult, setMatchResult] = useState(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [allotSuccessMsg, setAllotSuccessMsg] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');

  // Pre-seeded patient options for quick testing
  const samplePatients = [
    {
      id: 'usr-pat-001',
      name: 'Johnathan Vance',
      age: 48,
      condition: 'Acute Coronary Syndrome / Suspected NSTEMI',
      defaultSymptoms: 'Severe retrosternal squeezing, diaphoresis, Troponin I: 1.48 ng/mL, ST-depression',
      severity: 'Critical',
      targetSpecialty: 'Cardiology',
    },
    {
      id: 'usr-pat-002',
      name: 'Maria Rodriguez',
      age: 34,
      condition: 'Acute Hypoxemic Respiratory Failure / Severe ARDS',
      defaultSymptoms: 'Tachypnea, SpO2 88% on room air, bilateral pulmonary infiltrates, dyspnea',
      severity: 'Critical',
      targetSpecialty: 'Pulmonology',
    },
    {
      id: 'usr-pat-003',
      name: 'Robert Chen',
      age: 62,
      condition: 'Acute Ischemic Stroke / MCA Territory Deficit',
      defaultSymptoms: 'Right-sided hemiplegia, facial droop, sudden expressive aphasia, onset < 90 mins',
      severity: 'Critical',
      targetSpecialty: 'Neurology',
    },
    {
      id: 'usr-pat-004',
      name: 'Eleanor Davies',
      age: 29,
      condition: 'High-Impact Polytrauma / Comminuted Femur Fracture',
      defaultSymptoms: 'Deformed right femur, acute hemorrhage stabilized, neurovascular intact',
      severity: 'Urgent',
      targetSpecialty: 'Orthopedics',
    },
  ];

  const fetchData = async () => {
    try {
      setLoading(true);
      const [docRes, staffRes, altRes] = await Promise.all([
        api.getDoctors(),
        api.getAllStaff(),
        api.getAllotments(),
      ]);
      setDoctors(docRes.doctors || []);
      setAllStaff(staffRes.allStaff || []);
      setAllotments(altRes.allotments || []);
    } catch (err) {
      console.error('Error fetching staff directory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Run doctor matching
  const handleRunMatch = async () => {
    try {
      setMatchingLoading(true);
      setAllotSuccessMsg(null);
      const result = await api.matchDoctor({
        patientID: selectedPatientId,
        symptoms: symptomsInput,
        minExperience: parseInt(minExpYears || '0'),
        severity: severityLevel,
      });
      setMatchResult(result);
    } catch (err) {
      console.error('Matching failed:', err);
    } finally {
      setMatchingLoading(false);
    }
  };

  // Run match initially once data loads
  useEffect(() => {
    if (doctors.length > 0 && !matchResult) {
      handleRunMatch();
    }
  }, [doctors]);

  // Handle Alloting doctor to patient
  const handleAllotDoctor = async (doctorId, doctorName, specialty, exp) => {
    try {
      const curPat = samplePatients.find(p => p.id === selectedPatientId);
      const res = await api.allotDoctor({
        patientID: selectedPatientId,
        doctorID: doctorId,
        reason: `Matched for ${curPat?.condition || symptomsInput} (${exp} yrs qualified experience)`,
        priority: severityLevel === 'Critical' ? 'Stat Emergency' : 'High Priority',
      });
      setAllotSuccessMsg(`Successfully alloted ${doctorName} to patient!`);
      fetchData(); // Refresh allotments & active loads
    } catch (err) {
      alert(err.message || 'Allotment failed');
    }
  };

  // Filtered doctors
  const filteredDoctors = doctors.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.degrees && doc.degrees.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesSpecialty =
      specialtyFilter === 'All' || doc.specialization.toLowerCase() === specialtyFilter.toLowerCase();

    let matchesExp = true;
    if (experienceFilter === '15+') matchesExp = (doc.experienceYears || 0) >= 15;
    if (experienceFilter === '20+') matchesExp = (doc.experienceYears || 0) >= 20;

    return matchesSearch && matchesSpecialty && matchesExp;
  });

  return (
    <div className="space-y-5">
      {/* Top Banner Header */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-sky-100 text-sky-700">
              <Stethoscope className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Staff & Qualified Doctor Allotment System
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Automated clinical matching engine: validates doctor certifications, years of qualified experience, and real-time workload before patient care-team allotment.
              </p>
            </div>
          </div>
        </div>

        {/* Global Summary Metrics */}
        <div className="flex items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] text-slate-400 block font-semibold">Senior Attending</span>
            <span className="font-bold text-slate-800">{doctors.length} Doctors</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] text-slate-400 block font-semibold">Clinical Staff</span>
            <span className="font-bold text-slate-800">{allStaff.length} Total</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-[10px] text-emerald-600 block font-semibold">Active Allotments</span>
            <span className="font-bold text-emerald-800">{allotments.length} Active</span>
          </div>
        </div>
      </div>

      {/* Main Tab Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('match-engine')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border shadow-sm ${
            activeTab === 'match-engine'
              ? 'bg-sky-600 text-white border-sky-600 shadow-sky-200'
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Doctor Allotment & Qualification Engine</span>
        </button>

        <button
          onClick={() => setActiveTab('doctors')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border shadow-sm ${
            activeTab === 'doctors'
              ? 'bg-sky-600 text-white border-sky-600 shadow-sky-200'
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Doctors & Specialists ({doctors.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('staff')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border shadow-sm ${
            activeTab === 'staff'
              ? 'bg-sky-600 text-white border-sky-600 shadow-sky-200'
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Nursing & Technical Staff</span>
        </button>

        <button
          onClick={() => setActiveTab('allotments')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border shadow-sm ${
            activeTab === 'allotments'
              ? 'bg-sky-600 text-white border-sky-600 shadow-sky-200'
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Active Allotments ({allotments.length})</span>
        </button>
      </div>

      {/* TAB 1: DOCTOR ALLOTMENT & QUALIFICATION ENGINE */}
      {activeTab === 'match-engine' && (
        <div className="space-y-5">
          {/* Success Banner */}
          {allotSuccessMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between font-semibold shadow-sm">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {allotSuccessMsg}
              </span>
              <button onClick={() => setAllotSuccessMsg(null)} className="text-emerald-700 text-xs hover:underline">
                Dismiss
              </button>
            </div>
          )}

          {/* Patient Scenario Selector & Criteria Inputs */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-600" />
                Step 1: Patient Triage & Clinical Qualification Requirements
              </span>
              <span className="text-[11px] text-slate-500 font-mono">Algorithm: Specialty + Experience + Capacity + Success</span>
            </div>

            {/* Quick Patient Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {samplePatients.map((pat) => {
                const isSelected = selectedPatientId === pat.id;
                return (
                  <div
                    key={pat.id}
                    onClick={() => {
                      setSelectedPatientId(pat.id);
                      setSymptomsInput(pat.defaultSymptoms);
                      setSeverityLevel(pat.severity);
                    }}
                    className={`p-3 rounded-xl cursor-pointer border transition-all text-xs ${
                      isSelected
                        ? 'bg-sky-50/80 border-sky-500 shadow-sm ring-1 ring-sky-500'
                        : 'bg-white hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>{pat.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{pat.age} yrs</span>
                    </div>
                    <p className="text-[11px] font-semibold text-sky-800 mt-1 line-clamp-1">{pat.condition}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                        {pat.severity}
                      </span>
                      <span className="text-[10px] text-slate-500">{pat.targetSpecialty}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
              <div className="md:col-span-6 space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Patient Symptoms & Clinical Presentation</label>
                <input
                  type="text"
                  value={symptomsInput}
                  onChange={(e) => setSymptomsInput(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-sky-500"
                  placeholder="e.g. Chest pain, Troponin high, ST elevation..."
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Min. Qualified Experience</label>
                <select
                  value={minExpYears}
                  onChange={(e) => setMinExpYears(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-sky-500"
                >
                  <option value="0">Any Qualified Doctor</option>
                  <option value="10">At least 10+ Years Experience</option>
                  <option value="15">At least 15+ Years (Senior Specialist)</option>
                  <option value="20">At least 20+ Years (Senior Fellow)</option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Acuity & Severity Level</label>
                <select
                  value={severityLevel}
                  onChange={(e) => setSeverityLevel(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-sky-500"
                >
                  <option value="Critical">Critical Acuity (Acuity 5)</option>
                  <option value="Urgent">Urgent Admission (Acuity 3-4)</option>
                  <option value="Standard">Standard Consult (Acuity 1-2)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                onClick={handleRunMatch}
                disabled={matchingLoading}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md shadow-sky-200 flex items-center gap-2 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>{matchingLoading ? 'Analyzing Clinical Qualifications...' : 'Run Doctor Qualification Check & Matching'}</span>
              </button>
            </div>
          </div>

          {/* Match Results Display */}
          {matchResult && (
            <div className="space-y-4">
              {/* Highlighted Best Match Recommendation Card */}
              {matchResult.bestMatch && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-50 via-white to-blue-50 border-2 border-sky-400 shadow-md space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm">
                        <Award className="w-3.5 h-3.5" /> TOP QUALIFIED DOCTOR MATCH
                      </span>
                      <span className="text-xs font-bold text-sky-900 font-mono">
                        Match Score: {matchResult.bestMatch.matchScore}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Acuity Target: <strong className="text-slate-900">{matchResult.targetSpecialty}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    {/* Doctor Details */}
                    <div className="lg:col-span-8 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white font-black text-lg flex items-center justify-center shrink-0 shadow-md">
                          {matchResult.bestMatch.doctor.name.split(' ')[1]?.[0] || 'D'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-extrabold text-slate-900">
                              {matchResult.bestMatch.doctor.name}
                            </h3>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {matchResult.bestMatch.doctor.experienceYears} Years Exp
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-sky-800 mt-0.5">
                            {matchResult.bestMatch.doctor.title} • {matchResult.bestMatch.doctor.degrees}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {matchResult.bestMatch.doctor.medicalSchool}
                          </p>
                        </div>
                      </div>

                      {/* Clinical Qualification Justifications */}
                      <div className="p-3 rounded-xl bg-white border border-sky-200/80 space-y-1.5 text-xs">
                        <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider text-sky-900">
                          Algorithmic Qualification & Safety Verification:
                        </span>
                        <ul className="space-y-1 text-slate-600 text-[11px]">
                          {matchResult.bestMatch.reasons.map((r, idx) => (
                            <li key={idx} className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Action & Capacity Card */}
                    <div className="lg:col-span-4 p-4 rounded-xl bg-white border border-sky-200 text-xs space-y-3 shadow-sm">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Current Patient Load:</span>
                        <span className="font-bold text-slate-900">
                          {matchResult.bestMatch.currentLoad} / {matchResult.bestMatch.maxCapacity} Active
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-sky-600 h-2 rounded-full"
                          style={{
                            width: `${(matchResult.bestMatch.currentLoad / matchResult.bestMatch.maxCapacity) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-slate-600 pt-1">
                        <span>Campus Location:</span>
                        <span className="font-bold text-slate-800 text-[11px] truncate max-w-[140px]">
                          {matchResult.bestMatch.doctor.wing}
                        </span>
                      </div>

                      <button
                        onClick={() =>
                          handleAllotDoctor(
                            matchResult.bestMatch.doctor.userID,
                            matchResult.bestMatch.doctor.name,
                            matchResult.bestMatch.doctor.specialization,
                            matchResult.bestMatch.doctor.experienceYears
                          )
                        }
                        className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs shadow-md shadow-sky-200 flex items-center justify-center gap-2 transition-all"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Confirm & Allot Doctor to Patient</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Other Ranked Candidate Doctors */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Alternative Qualified Specialists Ranked by Suitability ({matchResult.rankedDoctors.length - 1})
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {matchResult.rankedDoctors.slice(1).map((item, idx) => {
                    const doc = item.doctor;
                    return (
                      <div
                        key={doc.userID}
                        className="p-4 rounded-xl bg-white border border-slate-200 hover:border-sky-300 shadow-sm transition-all space-y-2.5 text-xs flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <div>
                              <h5 className="font-bold text-slate-900">{doc.name}</h5>
                              <p className="text-[11px] text-sky-700 font-semibold">{doc.specialization}</p>
                            </div>
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {item.matchScore}% Score
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                              {doc.experienceYears} Yrs Exp
                            </span>
                            <span className="text-[10px] text-slate-500">{doc.degrees}</span>
                          </div>

                          <p className="text-[10px] text-slate-500 mt-2 line-clamp-2">
                            {doc.bio || doc.medicalSchool}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[10px] text-slate-500">
                            Load: {item.currentLoad}/{item.maxCapacity}
                          </span>
                          <button
                            onClick={() =>
                              handleAllotDoctor(doc.userID, doc.name, doc.specialization, doc.experienceYears)
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-600 hover:text-white text-slate-700 font-bold text-[11px] transition-colors"
                          >
                            Allot Doctor
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DOCTORS & SPECIALISTS DIRECTORY */}
      {activeTab === 'doctors' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="glass-panel p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by doctor name, specialty, degree, department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
              >
                <option value="All">All Specialties</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Pulmonology">Pulmonology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Radiology">Radiology</option>
                <option value="Internal Medicine">Internal Medicine</option>
                <option value="Anesthesiology">Anesthesiology</option>
              </select>

              <select
                value={experienceFilter}
                onChange={(e) => setExperienceFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
              >
                <option value="All">All Experience Levels</option>
                <option value="15+">15+ Years Qualified Exp</option>
                <option value="20+">20+ Years Qualified Exp</option>
              </select>
            </div>
          </div>

          {/* Doctors Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.userID}
                className="glass-card p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3 text-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-xl bg-sky-600 text-white font-extrabold flex items-center justify-center shrink-0">
                        {doc.name.split(' ')[1]?.[0] || 'D'}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 leading-tight">{doc.name}</h4>
                        <p className="text-[11px] font-semibold text-sky-700">{doc.specialization}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        doc.status === 'Available'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.status === 'In Surgery'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                      {doc.experienceYears} Years Exp
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {doc.degrees}
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-1 text-[11px] text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{doc.medicalSchool}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{doc.wing} • {doc.floor}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>{doc.patientRating || 4.9} Rating • {doc.successRate || 99.2}% Success Rate</span>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    Active: <strong className="text-slate-800">{(doc.allotedPatientIds || []).length}</strong> / {doc.maxPatientCapacity || 8}
                  </span>
                  <button
                    onClick={() => {
                      setActiveTab('match-engine');
                      handleAllotDoctor(doc.userID, doc.name, doc.specialization, doc.experienceYears);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm transition-all"
                  >
                    Allot to Patient
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: NURSING & TECHNICAL CLINICAL STAFF */}
      {activeTab === 'staff' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {allStaff
            .filter((s) => s.role !== 'Doctor')
            .map((stf) => (
              <div
                key={stf.userID}
                className="glass-card p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-slate-900 leading-tight">{stf.name}</h4>
                    <p className="text-[11px] font-semibold text-slate-600">{stf.title || stf.role}</p>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    On Duty
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-600 pt-1">
                  <p><strong>Department:</strong> {stf.department || stf.wardAssigned || stf.sterileUnit || 'Central'}</p>
                  <p><strong>Qualifications:</strong> {stf.degrees || stf.certification || 'Certified Clinical Staff'}</p>
                  <p><strong>Experience:</strong> {stf.experienceYears || 10} Years Qualified</p>
                  <p><strong>Shift / Station:</strong> {stf.shift || stf.station || 'Active Campus Roster'}</p>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 4: ACTIVE ALLOTMENTS */}
      {activeTab === 'allotments' && (
        <div className="glass-panel p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Active Patient-Doctor Clinical Allotments Ledger
            </span>
            <span className="text-[11px] text-slate-500 font-mono">Real-Time Hospital Roster</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-[11px]">
                  <th className="py-2 px-3">Allotment ID</th>
                  <th className="py-2 px-3">Patient</th>
                  <th className="py-2 px-3">Alloted Doctor</th>
                  <th className="py-2 px-3">Doctor Experience</th>
                  <th className="py-2 px-3">Specialization</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allotments.map((alt) => (
                  <tr key={alt.allotmentID} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-mono text-slate-500 font-semibold">{alt.allotmentID}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{alt.patientName}</td>
                    <td className="py-2.5 px-3 font-bold text-sky-800">{alt.doctorName}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-bold text-[10px]">
                        {alt.doctorExperience} Yrs Exp
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{alt.doctorSpecialization}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                        {alt.priority || 'High'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        {alt.status || 'Active'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[10px] text-slate-400 font-mono">
                      {new Date(alt.allotedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
