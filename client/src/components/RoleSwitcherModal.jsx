import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Stethoscope, HeartPulse, FlaskConical, PackageCheck, ShieldAlert, X, Check } from 'lucide-react';

export default function RoleSwitcherModal({ isOpen, onClose }) {
  const { user, demoLogin } = useAuth();

  if (!isOpen) return null;

  const roles = [
    {
      role: 'Doctor',
      name: 'Dr. Evelyn Reed, MD, FACC',
      email: 'doctor@ahs.med',
      badge: 'Interventional Cardiology & ICU',
      desc: 'Side-by-side AI Diagnostic Draft reviewer, pharmacovigilance e-prescribing, 1-click digital sign-offs.',
      icon: Stethoscope,
      color: 'from-sky-500 to-blue-600',
    },
    {
      role: 'Patient',
      name: 'Johnathan Vance (O+)',
      email: 'patient@ahs.med',
      badge: 'NSTEMI Inpatient Admission',
      desc: 'Interactive 3D navigation to appointments, live prescription tracker, personal vitals & HL7 FHIR records.',
      icon: User,
      color: 'from-emerald-500 to-teal-600',
    },
    {
      role: 'Nurse',
      name: 'Sarah Jenkins, RN, BSN',
      email: 'nurse@ahs.med',
      badge: 'Floor 2 ICU & Ward 3 Operations',
      desc: 'Live color-coded bed matrix (<500ms updates), housekeeping alert dispatcher, attendance marker.',
      icon: HeartPulse,
      color: 'from-rose-500 to-pink-600',
    },
    {
      role: 'CSSDManager',
      name: 'Elena Rostova, CBSPD',
      email: 'cssd@ahs.med',
      badge: 'Central Sterile Supply Dept',
      desc: 'Real-time surgical inventory & RFID trays, 1-click SupplyRefillOrder approval, autoclave scheduling.',
      icon: PackageCheck,
      color: 'from-amber-500 to-orange-600',
    },
    {
      role: 'ClinicalStaff',
      name: 'Marcus Chen',
      email: 'staff@ahs.med',
      badge: 'LIMS & PACS Diagnostics',
      desc: '3T MRI imaging notes, blood bank assays, lab telemetry pipeline feeder to ClinicalAgent.',
      icon: FlaskConical,
      color: 'from-purple-500 to-indigo-600',
    },
    {
      role: 'SystemAdmin',
      name: 'David Kross, CIO',
      email: 'admin@ahs.med',
      badge: 'SuperAdmin-Level-5 Governance',
      desc: 'RBAC user management, 4 Autonomous Agents live monitor, tamper-proof cryptographic audit log verification.',
      icon: ShieldAlert,
      color: 'from-slate-600 to-slate-800',
    },
  ];

  const handleSelectRole = async (targetRole) => {
    await demoLogin(targetRole);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl bg-white p-6 rounded-3xl border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <span className="text-[10px] font-mono uppercase bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full font-bold">
            Role-Based Access Control (RBAC)
          </span>
          <h3 className="text-xl font-extrabold text-slate-900 mt-1">Switch Active Medical Persona</h3>
          <p className="text-xs text-slate-500">
            Select any of the 6 pre-configured roles to immediately access their specialized console & clinical workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pr-1">
          {roles.map((item) => {
            const Icon = item.icon;
            const isCurrent = user?.role === item.role;

            return (
              <div
                key={item.role}
                onClick={() => handleSelectRole(item.role)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                  isCurrent
                    ? 'bg-sky-50/80 border-sky-500 shadow-md ring-1 ring-sky-500'
                    : 'bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{item.role}</span>
                          {isCurrent && (
                            <span className="text-[9px] bg-sky-600 text-white px-1.5 py-0.2 rounded font-mono font-bold flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" /> ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 font-medium">{item.name}</div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">{item.desc}</p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                  <span className="font-mono text-slate-400">{item.email}</span>
                  <span className="text-sky-700 font-bold">{item.badge}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
