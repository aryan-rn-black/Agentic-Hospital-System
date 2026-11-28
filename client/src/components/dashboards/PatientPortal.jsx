import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  Calendar,
  Clock,
  MapPin,
  Pill,
  Heart,
  Activity,
  AlertCircle,
  CheckCircle2,
  Compass,
  FileText,
  Plus,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import DigitalTwin3D from '../DigitalTwin3D';

export default function PatientPortal({ onNavigateTo3D }) {
  const { user } = useAuth();
  const [patientData, setPatientData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [activeRoute, setActiveRoute] = useState(null);
  const [loading, setLoading] = useState(true);

  // Booking modal
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookingDepartment, setBookingDepartment] = useState('Interventional Cardiology & Emergency ICU');
  const [bookingPurpose, setBookingPurpose] = useState('Follow-up Coronary Evaluation & Chest Discomfort');
  const [bookingUrgency, setBookingUrgency] = useState('Critical');

  useEffect(() => {
    loadPatientData();
  }, [user]);

  const loadPatientData = async () => {
    setLoading(true);
    try {
      const patientID = user?.userID || 'usr-pat-001';
      const pRes = await api.getPatient(patientID);
      const aRes = await api.getPatientAppointments(patientID);
      const rxRes = await api.getPrescriptions();

      setPatientData(pRes);
      setAppointments(aRes.appointments || []);
      setPrescriptions(rxRes.prescriptions || []);
    } catch (err) {
      console.error('Failed loading patient data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    try {
      await api.bookAppointment({
        patientID: user?.userID || 'usr-pat-001',
        department: bookingDepartment,
        purpose: bookingPurpose,
        urgency: bookingUrgency,
      });
      setBookModalOpen(false);
      await loadPatientData();
      alert('Appointment confirmed! Automated AI Clinical Triage has processed your check-in.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStartNavigationToAppointment = async (apt) => {
    try {
      const destKey = apt.floor === 'F1' ? 'NODE-F1-MRI' : apt.floor === 'F2' ? 'NODE-F2-ICU' : 'NODE-G-DESK';
      const res = await api.computeRoute('NODE-G-LOUNGE', destKey, true);
      setActiveRoute(res.route);
      if (onNavigateTo3D) onNavigateTo3D(res.route);
    } catch (err) {
      console.error(err);
    }
  };

  const record = patientData?.record;
  const vitals = record?.vitals || {};

  return (
    <div className="space-y-6">
      {/* Patient Header Banner */}
      <div className="glass-panel p-5 rounded-3xl border border-sky-500/20 bg-gradient-to-r from-sky-950/40 via-slate-900/60 to-slate-900/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-emerald-500/30">
            {user?.name?.[0] || 'J'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">{user?.name || 'Johnathan Vance'}</h2>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Blood Group: {user?.bloodGroup || 'O+'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-sky-400">
                MRN: {patientData?.fhirResource?.identifier?.[0]?.value || 'MRN-USR-PAT-001'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Age: {user?.age || 48} • Contact: {user?.phone || '+1 (555) 234-8901'} • Primary Physician: Dr. Evelyn Reed, MD
            </p>
          </div>
        </div>

        <button
          onClick={() => setBookModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-sky-500/30 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Book Clinical Check-In</span>
        </button>
      </div>

      {/* Grid: Vitals & Allergies Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Blood Pressure</span>
            <Heart className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-lg font-bold text-white">{vitals.bloodPressure || '158/96 mmHg'}</div>
          <span className="text-[10px] text-amber-400 font-semibold">{vitals.status || 'Hypertensive Warning'}</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Heart Rate</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-bold text-white">{vitals.heartRate || '112 bpm'}</div>
          <span className="text-[10px] text-rose-400 font-semibold">Tachycardic</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Oxygen Saturation</span>
            <Activity className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-lg font-bold text-white">{vitals.spO2 || '94%'}</div>
          <span className="text-[10px] text-slate-300">Room Air</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-rose-500/30 bg-rose-950/20">
          <div className="flex items-center justify-between text-xs text-rose-300 mb-1">
            <span>Known Allergies</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-xs font-semibold text-rose-200 truncate">
            {(record?.allergies || ['Penicillin', 'Sulfa', 'Aspirin']).join(', ')}
          </div>
          <span className="text-[10px] text-rose-400 font-mono">Pharmacovigilance Alert Active</span>
        </div>
      </div>

      {/* Main Row: Appointments & 3D Turn-by-Turn Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Upcoming Appointments */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-400" /> Upcoming Hospital Appointments
            </h3>
            <span className="text-xs font-mono text-slate-400">{appointments.length} Scheduled</span>
          </div>

          <div className="space-y-3">
            {appointments.map((apt) => (
              <div
                key={apt.appointmentID}
                className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-sky-500/40 transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                        apt.urgency === 'Critical'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {apt.urgency} Urgency
                    </span>
                    <h4 className="text-xs font-bold text-white mt-1">{apt.department}</h4>
                  </div>
                  <span className="text-xs font-mono text-slate-400">Floor {apt.floor}</span>
                </div>

                <div className="text-[11px] text-slate-300 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{new Date(apt.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span>•</span>
                  <span>{apt.roomNumber}</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-snug">{apt.purpose}</p>

                <button
                  onClick={() => handleStartNavigationToAppointment(apt)}
                  className="w-full py-1.5 rounded-xl bg-sky-600/30 hover:bg-sky-600 text-sky-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border border-sky-500/30"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Navigate in 3D (Accessible Route)</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Center / Right Column: 3D Campus Twin Viewer */}
        <div className="lg:col-span-2 glass-panel p-4 rounded-3xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-emerald-400" /> 3D Indoor Turn-by-Turn Wayfinding
              </h3>
              <p className="text-xs text-slate-400">
                RoutingAgent CatmullRom trajectory from your live BLE beacon position to appointment rooms.
              </p>
            </div>
          </div>

          <div className="h-[480px] rounded-2xl overflow-hidden border border-slate-800">
            <DigitalTwin3D activeRoute={activeRoute} defaultFloor={0} />
          </div>
        </div>
      </div>

      {/* Live Prescription Status Tracker */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Pill className="w-4 h-4 text-indigo-400" /> E-Prescription & Pharmacy Status Tracker
          </h3>
          <span className="text-xs text-slate-400 font-mono">{prescriptions.length} Prescriptions Recorded</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prescriptions.map((rx) => (
            <div key={rx.prescriptionID} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-400 font-bold">{rx.prescriptionID}</span>
                  <h4 className="text-xs font-bold text-white mt-0.5">Physician: {rx.doctorName}</h4>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" /> {rx.status}
                </span>
              </div>

              {/* Medicine items */}
              <div className="space-y-1.5 border-t border-slate-800 pt-2 text-xs">
                {rx.medicines?.map((m, idx) => (
                  <div key={idx} className="flex items-center justify-between text-slate-300">
                    <span className="font-semibold text-white">{m.medicineName}</span>
                    <span className="text-slate-400 font-mono">
                      {m.dosage} • {m.frequency}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/20 text-[11px] text-indigo-200 flex items-center justify-between">
                <span>{rx.pharmacyStatus || 'Ready for collection at Ground Floor Pharmacy'}</span>
                <span className="font-mono text-[9px] text-slate-400">{rx.signatureHash?.slice(0, 16)}...</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Appointment Booking Modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="w-full max-w-md glass-panel p-6 rounded-3xl border border-sky-500/30 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Book New Clinical Appointment</h3>
            <p className="text-xs text-slate-400">
              Upon booking, the Autonomous ClinicalAgent will automatically aggregate your vitals, lab markers, and PACS imaging to generate a preliminary diagnostic summary.
            </p>

            <form onSubmit={handleBookAppointment} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Target Department</label>
                <select
                  value={bookingDepartment}
                  onChange={(e) => setBookingDepartment(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                >
                  <option value="Interventional Cardiology & Emergency ICU">Interventional Cardiology & ICU (Floor 2)</option>
                  <option value="Upper Radiology & 3T MRI Suite">Upper Radiology & 3T MRI Diagnostics (Floor 1)</option>
                  <option value="Outpatient Consultation & Triage">Outpatient Consultation (Ground Reception)</option>
                  <option value="Physical Rehabilitation & Therapy">Rehabilitation & Therapy (Floor 5)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Presenting Symptoms / Purpose</label>
                <textarea
                  rows={3}
                  value={bookingPurpose}
                  onChange={(e) => setBookingPurpose(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  placeholder="Describe your symptoms or reason for visit..."
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Urgency Level</label>
                <select
                  value={bookingUrgency}
                  onChange={(e) => setBookingUrgency(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                >
                  <option value="Critical">Critical (Immediate Triage Review)</option>
                  <option value="Urgent">Urgent (Within 1 hour)</option>
                  <option value="Normal">Normal (Routine)</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold"
                >
                  Confirm & Check In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
