import React, { useState, useEffect } from 'react';
import {
  Activity,
  Heart,
  TrendingUp,
  BedDouble,
  Users,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Pill,
  Sparkles,
  Calendar,
  BarChart3,
  PieChart,
  Layers,
  Thermometer,
  Zap,
  CheckCircle2,
  ChevronDown,
  RefreshCw,
  Info,
  Sliders,
  Maximize2
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { api } from '../../services/api';

export default function ClinicalAnalyticsDashboard() {
  const { connected } = useSocket();
  const [timeRange, setTimeRange] = useState('24h'); // '6h' | '12h' | '24h' | '7d'
  const [selectedPatient, setSelectedPatient] = useState('Johnathan Vance');
  const [activeChartMetric, setActiveChartMetric] = useState('vitals'); // 'vitals' | 'bed-forecast' | 'triage' | 'safety'
  const [livePulse, setLivePulse] = useState(78);

  // Live pulse simulation for heart rate
  useEffect(() => {
    const interval = setInterval(() => {
      setLivePulse((prev) => 74 + Math.floor(Math.sin(Date.now() / 800) * 8 + Math.random() * 4));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  // 24-Hour Vitals Telemetry Dataset
  const vitalsTrendData = [
    { time: '00:00', hr: 72, bpSys: 138, bpDia: 88, spO2: 97, resp: 16 },
    { time: '02:00', hr: 68, bpSys: 132, bpDia: 84, spO2: 98, resp: 15 },
    { time: '04:00', hr: 70, bpSys: 135, bpDia: 85, spO2: 97, resp: 16 },
    { time: '06:00', hr: 84, bpSys: 145, bpDia: 92, spO2: 96, resp: 18 },
    { time: '08:00', hr: 108, bpSys: 156, bpDia: 96, spO2: 94, resp: 22 }, // Acute event onset
    { time: '10:00', hr: 114, bpSys: 162, bpDia: 98, spO2: 93, resp: 23 }, // Peak NSTEMI
    { time: '12:00', hr: 96, bpSys: 148, bpDia: 90, spO2: 95, resp: 20 }, // Post-stabilization
    { time: '14:00', hr: 88, bpSys: 140, bpDia: 88, spO2: 96, resp: 18 },
    { time: '16:00', hr: 82, bpSys: 136, bpDia: 85, spO2: 97, resp: 17 },
    { time: '18:00', hr: 80, bpSys: 134, bpDia: 84, spO2: 98, resp: 16 },
    { time: '20:00', hr: 78, bpSys: 130, bpDia: 82, spO2: 98, resp: 16 },
    { time: '22:00', hr: 76, bpSys: 128, bpDia: 80, spO2: 98, resp: 15 },
  ];

  // Bed Occupancy & 48h Predictive Forecast Dataset
  const wardCapacityData = [
    { ward: 'ICU (Fl 3)', total: 24, occupied: 21, available: 3, cleaning: 0, forecast12h: 23, forecast24h: 24, forecast48h: 22 },
    { ward: 'Cardiac (Fl 2)', total: 32, occupied: 28, available: 3, cleaning: 1, forecast12h: 30, forecast24h: 29, forecast48h: 27 },
    { ward: 'Neuro (Fl 2)', total: 20, occupied: 17, available: 2, cleaning: 1, forecast12h: 18, forecast24h: 19, forecast48h: 18 },
    { ward: 'Med-Surg (Fl 4)', total: 60, occupied: 49, available: 8, cleaning: 3, forecast12h: 53, forecast24h: 56, forecast48h: 52 },
    { ward: 'VIP Suite (Fl 4)', total: 16, occupied: 12, available: 4, cleaning: 0, forecast12h: 13, forecast24h: 14, forecast48h: 13 },
    { ward: 'Pediatric (Fl 4)', total: 28, occupied: 19, available: 7, cleaning: 2, forecast12h: 21, forecast24h: 22, forecast48h: 20 },
  ];

  // Emergency Triage Hourly Flow (Area Chart)
  const triageHourlyData = [
    { hour: '06:00', trauma: 3, urgent: 8, ambulatory: 12 },
    { hour: '08:00', trauma: 6, urgent: 14, ambulatory: 22 },
    { hour: '10:00', trauma: 9, urgent: 20, ambulatory: 34 },
    { hour: '12:00', trauma: 11, urgent: 24, ambulatory: 38 },
    { hour: '14:00', trauma: 8, urgent: 22, ambulatory: 30 },
    { hour: '16:00', trauma: 10, urgent: 26, ambulatory: 32 },
    { hour: '18:00', trauma: 12, urgent: 28, ambulatory: 25 },
    { hour: '20:00', trauma: 7, urgent: 19, ambulatory: 18 },
    { hour: '22:00', trauma: 5, urgent: 12, ambulatory: 10 },
  ];

  // AI Diagnostic Accuracy & Review Latency by Department
  const diagnosticAccuracyData = [
    { department: 'Cardiology', accuracy: 98.4, avgReviewMins: 3.8, draftsCount: 42 },
    { department: 'Neurosurgery', accuracy: 97.9, avgReviewMins: 4.5, draftsCount: 28 },
    { department: 'Pulmonology', accuracy: 96.8, avgReviewMins: 4.1, draftsCount: 36 },
    { department: 'Orthopedics', accuracy: 99.1, avgReviewMins: 3.2, draftsCount: 31 },
    { department: 'Radiology PACS', accuracy: 99.4, avgReviewMins: 2.9, draftsCount: 54 },
    { department: 'Emergency Triage', accuracy: 98.2, avgReviewMins: 2.4, draftsCount: 68 },
  ];

  // Pharmacovigilance Intercepts Breakdown
  const pharmacovigilanceData = [
    { type: 'Anaphylactic Drug Allergy Block (Penicillin/Sulfa)', count: 18, color: '#e11d48', percent: 45 },
    { type: 'Severe Drug-Drug Interaction (Nitrate + PDE5i)', count: 11, color: '#f59e0b', percent: 28 },
    { type: 'Renal Dose Adjustments (eGFR < 30 mL/min)', count: 7, color: '#6366f1', percent: 17 },
    { type: 'Duplicate Therapy Class Warning', count: 4, color: '#0ea5e9', percent: 10 },
  ];

  // Senior Physician Patient Loads
  const doctorWorkloads = [
    { name: 'Dr. Evelyn Reed', specialty: 'Cardiology', load: 3, capacity: 8, exp: 22, success: 99.2, status: 'Available' },
    { name: 'Dr. Marcus Thorne', specialty: 'Neurosurgery', load: 2, capacity: 6, exp: 19, success: 98.8, status: 'In Consultation' },
    { name: 'Dr. Priya Patel', specialty: 'Pulmonology', load: 5, capacity: 10, exp: 16, success: 98.9, status: 'Available' },
    { name: 'Dr. Alexander Hayes', specialty: 'Orthopedics', load: 4, capacity: 8, exp: 17, success: 99.4, status: 'Available' },
    { name: 'Dr. Sophia Bennett', specialty: 'Pediatrics', load: 3, capacity: 9, exp: 14, success: 99.6, status: 'Available' },
    { name: 'Dr. Kenneth Vance', specialty: 'Internal Med', load: 4, capacity: 10, exp: 24, success: 98.4, status: 'On Rounds' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Metric Cards Strip (Smooth White Shade with Soft Pastel Highlights) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Metric 1 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Bed Occupancy</span>
            <span className="p-1.5 rounded-lg bg-sky-50 text-sky-600">
              <BedDouble className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">84.2%</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-600 font-bold">
            <TrendingUp className="w-3 h-3" />
            <span>+3.1% vs target</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Critical Inpatients</span>
            <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <Heart className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">21 / 24 Beds</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-rose-600 font-bold">
            <span>Acuity 5 Isolation</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">AI Confidence</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">96.8% Mean</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-indigo-600 font-bold">
            <span>ClinicalAgent Active</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg Sign-Off Latency</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">3.4 Mins</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-600 font-bold">
            <span>&lt; 10m Escalation Cap</span>
          </div>
        </div>

        {/* Metric 5 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Safety Intercepts</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">40 Averted</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-amber-700 font-bold">
            <span>Zero Adverse Events</span>
          </div>
        </div>

        {/* Metric 6 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Doctors On Duty</span>
            <span className="p-1.5 rounded-lg bg-teal-50 text-teal-600">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">8 Attending</div>
          <div className="flex items-center gap-1 mt-1 text-[11px] text-teal-700 font-bold">
            <span>100% Specialist Roster</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CHART SECTION 1: LIVE MULTI-PARAMETER PATIENT VITALS & ECG WAVEFORM */}
      {/* ========================================================================= */}
      <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <Activity className="w-5 h-5 animate-pulse" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Continuous Patient Vitals & Hemodynamic Rhythm Monitoring
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  WSS Telemetry Live
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Monitoring: <strong className="text-slate-800">{selectedPatient}</strong> • MRN-PAT-001 • Acute Coronary / NSTEMI Care Pathway
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <select
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-bold focus:outline-none focus:border-sky-500"
            >
              <option value="Johnathan Vance">Johnathan Vance (48y • NSTEMI)</option>
              <option value="Maria Rodriguez">Maria Rodriguez (34y • ARDS)</option>
              <option value="Robert Chen">Robert Chen (62y • Stroke)</option>
              <option value="Eleanor Davies">Eleanor Davies (29y • Polytrauma)</option>
            </select>

            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 font-bold text-[11px]">
              {['6h', '12h', '24h'].map((t) => (
                <button
                  key={t}
                  onClick={() => setTimeRange(t)}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    timeRange === t ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Vector ECG Waveform Simulator */}
        <div className="p-3.5 rounded-2xl bg-slate-950 text-white relative overflow-hidden shadow-inner flex items-center justify-between">
          <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />
          
          <div className="relative z-10 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="font-mono text-xs font-bold text-emerald-400">LEAD II ECG:</span>
              <span className="font-mono text-xs text-slate-300">Sinus Tachycardia @ {livePulse} BPM</span>
            </div>
          </div>

          {/* SVG Animated Continuous ECG Path */}
          <div className="relative z-10 flex-1 max-w-xl mx-4 h-9">
            <svg viewBox="0 0 400 36" className="w-full h-full stroke-emerald-400 fill-none" strokeWidth="2">
              <path
                d="M 0 18 L 40 18 L 48 16 L 56 20 L 64 18 L 80 18 L 88 4 L 96 32 L 104 12 L 112 22 L 120 18 L 160 18 L 168 16 L 176 20 L 184 18 L 200 18 L 208 4 L 216 32 L 224 12 L 232 22 L 240 18 L 280 18 L 288 16 L 296 20 L 304 18 L 320 18 L 328 4 L 336 32 L 344 12 L 352 22 L 360 18 L 400 18"
              />
            </svg>
          </div>

          <div className="relative z-10 flex items-center gap-3 font-mono text-xs">
            <span className="text-sky-400 font-bold">SpO2: 96%</span>
            <span className="text-amber-400 font-bold">BP: 142/90</span>
          </div>
        </div>

        {/* 24-Hour Multi-Parameter Telemetry SVG Area & Trend Chart */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-bold text-slate-700">Hemodynamics Trend Graph (Last 24 Hours)</span>
            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-rose-600">
                <span className="w-3 h-1 bg-rose-500 rounded" /> Heart Rate (bpm)
              </span>
              <span className="flex items-center gap-1.5 text-sky-600">
                <span className="w-3 h-1 bg-sky-500 rounded" /> Blood Pressure (Systolic)
              </span>
              <span className="flex items-center gap-1.5 text-indigo-600">
                <span className="w-3 h-1 bg-indigo-500 rounded" /> SpO2 Saturation (%)
              </span>
            </div>
          </div>

          {/* Clean High-Resolution SVG Line / Area Graph */}
          <div className="relative w-full h-56 bg-slate-50/70 rounded-2xl border border-slate-200 p-2 overflow-hidden">
            <svg viewBox="0 0 600 200" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="hrGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="bpGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[40, 80, 120, 160].map((y, idx) => (
                <g key={idx}>
                  <line x1="0" y1={y} x2="600" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <text x="5" y={y - 4} fill="#94a3b8" fontSize="9" fontFamily="monospace">
                    {200 - idx * 40}
                  </text>
                </g>
              ))}

              {/* Systolic BP Line & Area (mapped: y = 200 - (bp / 200) * 180) */}
              <path
                d="M 20 75 L 70 81 L 120 78 L 170 69 L 220 59 L 270 54 L 320 66 L 370 74 L 420 77 L 470 79 L 520 83 L 570 85 L 570 190 L 20 190 Z"
                fill="url(#bpGradient)"
              />
              <path
                d="M 20 75 L 70 81 L 120 78 L 170 69 L 220 59 L 270 54 L 320 66 L 370 74 L 420 77 L 470 79 L 520 83 L 570 85"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Heart Rate Line & Area (mapped: y = 200 - (hr / 200) * 180) */}
              <path
                d="M 20 135 L 70 138 L 120 136 L 170 124 L 220 102 L 270 97 L 320 113 L 370 120 L 420 126 L 470 128 L 520 130 L 570 132 L 570 190 L 20 190 Z"
                fill="url(#hrGradient)"
              />
              <path
                d="M 20 135 L 70 138 L 120 136 L 170 124 L 220 102 L 270 97 L 320 113 L 370 120 L 420 126 L 470 128 L 520 130 L 570 132"
                fill="none"
                stroke="#e11d48"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Data Point Markers */}
              {vitalsTrendData.map((d, i) => {
                const x = 20 + i * 50;
                const yHr = 200 - (d.hr / 200) * 180;
                const yBp = 200 - (d.bpSys / 200) * 180;
                return (
                  <g key={i}>
                    <circle cx={x} cy={yBp} r="4" fill="#0284c7" className="cursor-pointer hover:r-6" />
                    <circle cx={x} cy={yHr} r="4" fill="#e11d48" className="cursor-pointer hover:r-6" />
                    <text x={x - 12} y="196" fill="#64748b" fontSize="8" fontFamily="monospace">
                      {d.time}
                    </text>
                  </g>
                );
              })}

              {/* Critical Alert Pin on Peak NSTEMI (10:00) */}
              <g transform="translate(270, 40)">
                <rect x="-35" y="-18" width="70" height="18" rx="6" fill="#e11d48" />
                <text x="0" y="-6" fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle">
                  Peak NSTEMI
                </text>
                <line x1="0" y1="0" x2="0" y2="14" stroke="#e11d48" strokeWidth="1.5" strokeDasharray="2 2" />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2-COLUMN SECTION: BED CAPACITY FORECAST & EMERGENCY TRIAGE FLOW */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Bed Allocation & 48h Predictive Forecast (7 cols) */}
        <div className="lg:col-span-7 bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
                <BarChart3 className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Dynamic Bed Occupancy & 48h AI Predictive Demand
                </h3>
                <p className="text-xs text-slate-500">Autonomous Acuity Matching & Housekeeping Turnaround</p>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
              170 Total Hospital Beds
            </span>
          </div>

          {/* Stacked Capacity Bars with Predictive Overlay */}
          <div className="space-y-3.5 pt-1">
            {wardCapacityData.map((item, idx) => {
              const occPct = (item.occupied / item.total) * 100;
              const isHigh = occPct >= 85;

              return (
                <div key={idx} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-800">{item.ward}</span>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-slate-600">
                        Occupied: <strong className="text-slate-900">{item.occupied}</strong> / {item.total}
                      </span>
                      <span className="font-bold text-emerald-600">{item.available} Available</span>
                      <span className="font-mono text-sky-700 font-bold bg-sky-50 px-1.5 py-0.5 rounded">
                        +24h: {item.forecast24h}
                      </span>
                    </div>
                  </div>

                  {/* Multi-segment Progress Bar */}
                  <div className="relative w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className={`h-full transition-all ${
                        isHigh ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-gradient-to-r from-sky-500 to-blue-600'
                      }`}
                      style={{ width: `${occPct}%` }}
                    />
                    {item.cleaning > 0 && (
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${(item.cleaning / item.total) * 100}%` }}
                        title={`${item.cleaning} in Disinfection`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600" /> Current Occupied
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Disinfection / Cleaning
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> Available Ready
            </span>
            <span className="text-sky-700 font-semibold font-mono">
              Next 24h Peak Risk: ICU (96% Cap)
            </span>
          </div>
        </div>

        {/* Right Column: Emergency Intake & Triage Flow Hourly Area Chart (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <TrendingUp className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Emergency Triage & Inpatient Inflow
                  </h3>
                  <p className="text-xs text-slate-500">Hourly Patient Intake by Acuity</p>
                </div>
              </div>
            </div>

            {/* SVG Area Chart of Admissions */}
            <div className="relative w-full h-44 mt-3">
              <svg viewBox="0 0 320 150" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="triageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Grid */}
                <line x1="0" y1="30" x2="320" y2="30" stroke="#f1f5f9" strokeDasharray="2 2" />
                <line x1="0" y1="75" x2="320" y2="75" stroke="#f1f5f9" strokeDasharray="2 2" />
                <line x1="0" y1="120" x2="320" y2="120" stroke="#f1f5f9" strokeDasharray="2 2" />

                {/* Area path */}
                <path
                  d="M 10 120 L 45 95 L 80 65 L 115 50 L 150 70 L 185 60 L 220 55 L 255 85 L 290 110 L 290 140 L 10 140 Z"
                  fill="url(#triageGrad)"
                />
                <path
                  d="M 10 120 L 45 95 L 80 65 L 115 50 L 150 70 L 185 60 L 220 55 L 255 85 L 290 110"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Data Points */}
                {triageHourlyData.map((d, i) => {
                  const x = 10 + i * 35;
                  const total = d.trauma + d.urgent + d.ambulatory;
                  const y = 140 - (total / 80) * 100;
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r="3.5" fill="#10b981" />
                      <text x={x - 10} y="148" fill="#94a3b8" fontSize="7" fontFamily="monospace">
                        {d.hour}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span>Peak Inflow Window:</span>
              <span className="text-emerald-700">11:00 - 13:00 (72 Pts/Hr)</span>
            </div>
            <p className="text-slate-500 text-[11px]">
              RoutingAgent dynamically redirects ambulatory walk-ins to Outpatient Wing B3 to maintain ER Trauma clearance.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3-COLUMN SECTION: DIAGNOSTIC ACCURACY, PHARMACOVIGILANCE & DOCTOR LOADS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card 1: AI Clinical Accuracy & Doctor Review Times */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-600" /> AI Diagnostic Accuracy by Wing
            </span>
            <span className="text-[10px] font-mono text-emerald-600 font-bold">98.1% Avg</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {diagnosticAccuracyData.map((dept, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{dept.department}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-sky-700 font-mono">{dept.accuracy}%</span>
                    <span className="text-[10px] text-slate-400 font-mono">({dept.avgReviewMins}m review)</span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-sky-600 h-1.5 rounded-full"
                    style={{ width: `${dept.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[10px] text-slate-400 pt-1">
            *All diagnoses undergo mandatory physician cryptographic sign-off before dispatch.
          </p>
        </div>

        {/* Card 2: Pharmacovigilance Intercepts Chart */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Pill className="w-4 h-4 text-amber-600" /> Drug Safety & Intercepts
            </span>
            <span className="text-[10px] font-mono text-amber-700 font-bold">40 Intercepts</span>
          </div>

          <div className="space-y-3 pt-1">
            {pharmacovigilanceData.map((item, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-700 truncate max-w-[210px]">
                    {item.type}
                  </span>
                  <span className="font-bold text-slate-900">{item.count}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-2 rounded-full"
                    style={{ width: `${item.percent * 2}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-[11px] text-amber-900 leading-snug">
            <strong>Active Safety Guardrail:</strong> 100% of e-prescriptions cross-referenced against patient EHR allergies & creatinine clearance before digital signature.
          </div>
        </div>

        {/* Card 3: Senior Doctor Workload Allocation */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" /> Doctor Workload Capacity
            </span>
            <span className="text-[10px] font-mono text-slate-500 font-bold">Live Allocations</span>
          </div>

          <div className="space-y-3 pt-1">
            {doctorWorkloads.map((doc, idx) => {
              const loadPct = (doc.load / doc.capacity) * 100;
              return (
                <div key={idx} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900">{doc.name}</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">({doc.exp}y exp)</span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-700 font-mono">
                      {doc.load} / {doc.capacity} Patients
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-1.5 rounded-full"
                      style={{ width: `${loadPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[10px] text-slate-500 pt-1 text-center">
            Automated Doctor Matching Engine balances patient acuity with specialist experience.
          </p>
        </div>
      </div>
    </div>
  );
}
