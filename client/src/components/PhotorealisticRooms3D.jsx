import React, { useState } from 'react';
import {
  Boxes,
  ExternalLink,
  ShieldCheck,
  Activity,
  Wind,
  Thermometer,
  Info,
  CheckCircle2,
  MapPin,
  RefreshCw,
  UserCheck
} from 'lucide-react';

export const SKETCHFAB_ROOMS = [
  {
    id: 'icu-covid',
    modelId: '70016ab7e4924fd499bd30bf9afef291',
    name: 'COVID-19 Intensive Care Unit (ICU Room)',
    shortName: 'COVID-19 ICU',
    category: 'Critical Care',
    floor: 'Floor 3 (ICU)',
    block: 'Block B2 - Acute Inpatient',
    roomNumber: 'ICU-301',
    leadDoctor: 'Dr. Priya Patel (16 yrs exp • Director of Pulmonary & Critical Care)',
    leadNurse: 'Sarah Jenkins, RN, CCRN (12 yrs exp)',
    telemetry: {
      temperature: '21.4 °C',
      pressure: '-12 Pa (Negative Pressure)',
      airChanges: '14 ACH (HEPA-14 Filtered)',
      spO2Monitoring: 'Continuous 12-Lead',
      ventilatorState: 'Dräger Evita V800 (Active)',
    },
    equipment: [
      'Hamilton / Dräger High-Acuity Mechanical Ventilator',
      'Mindray BeneVision N22 Multi-Parameter Patient Monitor',
      'BBraun Space Alaris 4-Channel Infusion Pumps',
      'Dedicated Negative-Pressure Antechamber & HEPA-14 Scrubber',
      'Medical Gas Wall Outlets (O2, Medical Air, Vacuum)',
    ],
    description: 'High-acuity isolation ICU suite with negative atmospheric pressure differential to prevent aerosolized pathogen escape. Engineered for severe ARDS, invasive mechanical ventilation, and continuous hemodynamic monitoring.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/covid-19-icu-room-70016ab7e4924fd499bd30bf9afef291',
    acuityLevel: 5,
  },
  {
    id: 'charite-or',
    modelId: '9ec46c4d615a4581a235eebfb162f574',
    name: 'Charité University Hospital Operating Room',
    shortName: 'Charité OR Suite',
    category: 'Surgical Theater',
    floor: 'Floor 2 (Surgical Suites)',
    block: 'Block B4 - Surgical Pavilions',
    roomNumber: 'OR-201',
    leadDoctor: 'Dr. Evelyn Reed (22 yrs exp • Chief of Interventional Cardiology & Surgery)',
    leadNurse: 'Mei-Ling Zhou, RN, MSN (11 yrs exp)',
    telemetry: {
      temperature: '19.2 °C',
      pressure: '+25 Pa (Positive Pressure)',
      airChanges: '22 ACH (Ultra-Clean Laminar)',
      sterilityRating: 'ISO Class 5 Sterile Field',
      anesthesiaState: 'Datex-Ohmeda Avance S5 (Calibrated)',
    },
    equipment: [
      'Twin Trumpf Medical LED Ceiling Scialytic Surgical Lights',
      'Datex-Ohmeda Advanced Inhalation Anesthesia Station',
      'Storz Laparoscopic 4K Surgical Imaging Tower',
      'Erbe VIO 300D Electrosurgical Generator & Argon Plasma',
      'Anti-Static Hermetic Automatic Sliding Air-Lock Doors',
    ],
    description: 'World-renowned Charité University clinical design. Positive pressure ultra-clean laminar airflow prevents particle ingress during open cardiac, thoracic, and major organ operations.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/charite-university-hospital-operating-room-9ec46c4d615a4581a235eebfb162f574',
    acuityLevel: 5,
  },
  {
    id: 'surgery-room',
    modelId: '59498454e296407c8267459a6a337e93',
    name: 'Advanced Robotic Surgery & Orthopedic OR',
    shortName: 'Robotic Surgery Suite',
    category: 'Smart Surgery Room',
    floor: 'Floor 2 (Surgical Suites)',
    block: 'Block B4 - Surgical Pavilions',
    roomNumber: 'OR-204',
    leadDoctor: 'Dr. Alexander Hayes (17 yrs exp • Chief of Orthopedic Trauma)',
    leadNurse: 'Daniel O’Connor, RN, CEN (9 yrs exp)',
    telemetry: {
      temperature: '18.8 °C',
      pressure: '+22 Pa (Positive Pressure)',
      airChanges: '20 ACH (Clean Flow)',
      sterilityRating: 'ISO Class 5 Laminar Zone',
      roboticArmState: 'Sterile Drape Verified • Ready',
    },
    equipment: [
      'Robotic Computer-Assisted Surgical Navigation Station',
      'Ziehm Vision RFD 3D Intraoperative C-Arm Fluoroscopy',
      'Radiolucent Carbon-Fiber Multi-Axis Operating Table',
      'High-Speed Stryker Orthopedic Bone Reamer & Saw Kit',
      'Dual Ceiling Boom Gas & Ultra-HD Surgical Monitors',
    ],
    description: 'Next-generation minimally invasive surgical room with robotic kinematic arm integration, real-time 3D fluoroscopy, and sub-millimeter anatomical navigation for orthopedic trauma and microsurgery.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/surgery-room-59498454e296407c8267459a6a337e93',
    acuityLevel: 4,
  },
  {
    id: 'radiology-xray',
    modelId: '2d39763734824e999850b12376fa6bbf',
    name: 'Radiology Digital X-Ray Diagnostic Suite',
    shortName: 'Digital X-Ray Suite',
    category: 'Diagnostic Imaging',
    floor: 'Floor 1 (Radiology)',
    block: 'Block B5 - Diagnostic & Imaging',
    roomNumber: 'RAD-102',
    leadDoctor: 'Dr. Alistair Sterling (20 yrs exp • Director of Radiology)',
    leadNurse: 'Marcus Chen (Lead PACS Coordinator)',
    telemetry: {
      temperature: '22.0 °C',
      pressure: 'Neutral',
      airChanges: '10 ACH',
      radiationShielding: '2.5 mm Lead Equivalent Glass & Walls',
      detectorState: 'Wireless DR Cesium Iodide Flat Panel (Online)',
    },
    equipment: [
      'Ceiling-Suspended High-Frequency Digital X-Ray Tube',
      'Automated Tracking Vertical Wall Bucky Detector',
      'Lead-Lined Control Console Booth with Shielded Window',
      'Barco Coronis 5MP High-Luminance Diagnostic PACS Displays',
      'DICOM 3.0 Real-time Modality Worklist Gateway',
    ],
    description: 'High-throughput digital radiography room engineered with 2.5mm lead radiation shielding, automated ceiling telescoping tube, and instant wireless panel transmission to PACS archive.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/medical-spaces-radiology-xray-room-2d39763734824e999850b12376fa6bbf',
    acuityLevel: 2,
  },
  {
    id: 'radiology-ct',
    modelId: '985b36f26c624a9f911cd1e215e38dcf',
    name: 'Dual-Source 64-Slice CT Scan Room',
    shortName: '64-Slice CT Suite',
    category: 'Computed Tomography',
    floor: 'Floor 1 (Radiology)',
    block: 'Block B5 - Diagnostic & Imaging',
    roomNumber: 'RAD-105',
    leadDoctor: 'Dr. Alistair Sterling (20 yrs exp • Director of Radiology)',
    leadNurse: 'Marcus Chen (Lead PACS Coordinator)',
    telemetry: {
      temperature: '20.5 °C',
      pressure: 'Regulated HVAC',
      airChanges: '12 ACH',
      radiationShielding: '3.0 mm Lead Shielded Perimeter',
      gantryStatus: 'Siemens SOMATOM Dual-Source 64-Slice Ready',
    },
    equipment: [
      'Siemens SOMATOM Dual-Source Ultra-Fast CT Gantry',
      'Medrad Stellant Dual-Piston Contrast Medium Power Injector',
      'Rapid Patient Positioning Couch with Laser Alignment',
      'Shielded Lead-Glass Control Station with Audio Intercom',
      'AI-Assisted Automated Stroke & Pulmonary Embolism Detection Pipeline',
    ],
    description: 'Advanced helical CT scanner capable of sub-second volumetric full-body scans. Configured for emergency stroke perfusion, trauma polytrauma whole-body clearance, and coronary CT angiography.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/medical-spaces-radiology-ct-scan-room-3d-model-985b36f26c624a9f911cd1e215e38dcf',
    acuityLevel: 4,
  },
  {
    id: 'vip-family-suite',
    modelId: 'd46d7952fc654ab5895d7b133b8d1322',
    name: 'Executive Family Deluxe Suite (City View)',
    shortName: 'VIP Deluxe Suite',
    category: 'Inpatient VIP Suite',
    floor: 'Floor 4 (Executive Inpatient)',
    block: 'Block B2 - Acute Inpatient',
    roomNumber: 'STE-402',
    leadDoctor: 'Dr. Kenneth Vance (24 yrs exp • Senior Attending)',
    leadNurse: 'Sarah Jenkins, RN, BSN (12 yrs exp)',
    telemetry: {
      temperature: '22.5 °C (Thermostat Controlled)',
      pressure: 'Neutral Comfort Flow',
      airChanges: '8 ACH (Acoustic Silenced)',
      noiseLevel: '< 32 dB (Ultra Quiet)',
      bedState: 'Hill-Rom Centrella Smart Bed (Occupied)',
    },
    equipment: [
      'Hill-Rom Centrella Smart Bed with Integrated Scale & Exit Alarm',
      'Ergonomic Attendant Convertible Sleeper Sofa & Coffee Lounge',
      'En-Suite Private Bathroom with Walk-In Wheelchair Shower',
      'Panoramic Double-Glazed Soundproof City-View Windows',
      'Smart TV with Integrated Patient Portal & Video Consultations',
    ],
    description: 'Premium inpatient recovery suite combining five-star hospitality aesthetics with continuous medical monitoring. Equipped with en-suite amenities, smart beds, and family lodging accommodations.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/family-suite-suite-deluxe-city-view-dbl-d46d7952fc654ab5895d7b133b8d1322',
    acuityLevel: 2,
  },
  {
    id: 'inpatient-ward',
    modelId: 'fd58a2f8e93447c18e52a5cb1c1e77dd',
    name: 'Hospital Inpatient Acute Care Ward Room',
    shortName: 'Inpatient Med-Surg Ward',
    category: 'General Inpatient',
    floor: 'Floor 4 (Inpatient)',
    block: 'Block B2 - Acute Inpatient',
    roomNumber: 'WRD-412',
    leadDoctor: 'Dr. Kenneth Vance (24 yrs exp • Internal Medicine)',
    leadNurse: 'Sarah Jenkins, RN, BSN (12 yrs exp)',
    telemetry: {
      temperature: '22.0 °C',
      pressure: 'Balanced Standard',
      airChanges: '8 ACH',
      lightingLevel: 'Circadian Tunable LED',
      nurseCallState: 'Active / Normal',
    },
    equipment: [
      'Dual Stryker Medical Adjustable Hospital Beds',
      'Wall-Mounted Sphygmomanometer & Diagnostic Otoscope/Ophthalmoscope',
      'Antimicrobial Flame-Retardant Privacy Partition Curtains',
      'Emergency Nurse Call Pull-Cord Station & Overbed Light',
      'Lockable Patient Bedside Lockers & Overbed Meal Tables',
    ],
    description: 'Standard multi-bed acute med-surg inpatient room. Designed for post-operative recovery, medical observation, IV antibiotic administration, and physical therapy transition.',
    sketchfabUrl: 'https://sketchfab.com/3d-models/hospital-room-hospital-ward-fd58a2f8e93447c18e52a5cb1c1e77dd',
    acuityLevel: 2,
  },
];

export default function PhotorealisticRooms3D({ onSelectRoom, initialRoomId = 'icu-covid' }) {
  const [activeRoomId, setActiveRoomId] = useState(initialRoomId);
  const [iframeLoading, setIframeLoading] = useState(true);

  const activeRoom = SKETCHFAB_ROOMS.find(r => r.id === activeRoomId) || SKETCHFAB_ROOMS[0];

  const handleRoomChange = (id) => {
    setIframeLoading(true);
    setActiveRoomId(id);
    if (onSelectRoom) onSelectRoom(id);
  };

  return (
    <div className="space-y-4">
      {/* Top Header Card */}
      <div className="glass-panel p-4 md:p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-100 text-sky-700">
              <Boxes className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Photorealistic 3D Clinical Space Twins
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              7 High-Fidelity Models
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Interactive, photorealistic 3D digital twins of our specialized clinical units, surgical theaters, and diagnostic suites. Explore equipment layouts, infection control airflows, and live telemetry.
          </p>
        </div>

        {/* Live Badge */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
            <Activity className="w-3.5 h-3.5 text-sky-600 animate-pulse" />
            <span>Interactive 360° Orbit & Zoom Enabled</span>
          </div>
          <a
            href={activeRoom.sketchfabUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 hover:text-sky-600 shadow-sm transition-all"
            title="View original 3D asset on Sketchfab"
          >
            <span>Sketchfab Source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Room Category Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {SKETCHFAB_ROOMS.map((room) => {
          const isActive = room.id === activeRoomId;
          return (
            <button
              key={room.id}
              onClick={() => handleRoomChange(room.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 border shadow-sm ${
                isActive
                  ? 'bg-sky-600 border-sky-600 text-white shadow-sky-200'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
            >
              <span>{room.shortName}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                  isActive ? 'bg-sky-700/80 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {room.roomNumber}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main 3D Viewer & Real-time Clinical Room Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Sketchfab 3D Embed Canvas (7 cols) */}
        <div className="lg:col-span-8 flex flex-col space-y-3">
          <div className="relative w-full aspect-[16/10] bg-slate-950 rounded-2xl overflow-hidden border border-slate-300 shadow-md">
            {/* Loading Indicator */}
            {iframeLoading && (
              <div className="absolute inset-0 z-10 bg-slate-900/90 flex flex-col items-center justify-center text-white space-y-2">
                <RefreshCw className="w-7 h-7 text-sky-400 animate-spin" />
                <p className="text-xs font-semibold tracking-wide">Loading 3D Photorealistic Twin...</p>
                <p className="text-[10px] text-slate-400 font-mono">{activeRoom.name}</p>
              </div>
            )}

            {/* Official Sketchfab Embed Iframe */}
            <iframe
              key={activeRoom.modelId}
              title={activeRoom.name}
              className="w-full h-full border-0"
              src={`https://sketchfab.com/models/${activeRoom.modelId}/embed?autostart=1&internal=1&tracking=0&ui_infos=0&ui_watermark=0&ui_controls=1&ui_theme=dark`}
              allow="autoplay; fullscreen; xr-spatial-tracking"
              allowFullScreen
              onLoad={() => setIframeLoading(false)}
            />

            {/* Floating Overlay Badge on 3D Canvas */}
            <div className="absolute top-3 left-3 pointer-events-none z-20 flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-bold border border-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-sky-400" />
                {activeRoom.floor} • {activeRoom.roomNumber}
              </span>
              <span className="px-2 py-1 rounded-lg bg-sky-900/80 backdrop-blur-md text-sky-200 text-[10px] font-mono border border-sky-600">
                Acuity Level: {activeRoom.acuityLevel}/5
              </span>
            </div>
          </div>

          {/* Description & Technical Summary */}
          <div className="glass-panel p-4 rounded-xl border border-slate-200 text-xs space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-sky-600" /> Clinical Architectural Specification
              </span>
              <span className="text-[11px] font-medium text-slate-500">{activeRoom.block}</span>
            </div>
            <p className="text-slate-600 leading-relaxed">{activeRoom.description}</p>
          </div>
        </div>

        {/* Right Column: Room Telemetry, Assigned Staff, Equipment Checklist (5 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Assigned Staff Card */}
          <div className="glass-panel p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-sky-600" /> Assigned Clinical Leads
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                On Duty
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-sky-50/70 border border-sky-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800 block mb-0.5">
                  Attending Doctor
                </span>
                <p className="font-bold text-slate-900 leading-tight">{activeRoom.leadDoctor}</p>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                  Assigned Charge Nurse
                </span>
                <p className="font-semibold text-slate-800 leading-tight">{activeRoom.leadNurse}</p>
              </div>
            </div>
          </div>

          {/* Environmental & Infection Control IoT Telemetry */}
          <div className="glass-panel p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-600" /> Environmental IoT Telemetry
              </span>
              <span className="text-[10px] font-mono text-slate-400">Live Sensors</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <Thermometer className="w-3 h-3 text-rose-500" /> Temperature
                </span>
                <span className="font-bold text-slate-800 font-mono mt-0.5 block">
                  {activeRoom.telemetry.temperature}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <Wind className="w-3 h-3 text-sky-500" /> Pressure Differential
                </span>
                <span className="font-bold text-slate-800 font-mono mt-0.5 block">
                  {activeRoom.telemetry.pressure}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 text-emerald-500" /> Air Turnover
                </span>
                <span className="font-semibold text-slate-800 font-mono mt-0.5 block truncate">
                  {activeRoom.telemetry.airChanges}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-indigo-500" /> Infection Barrier
                </span>
                <span className="font-semibold text-slate-800 font-mono mt-0.5 block truncate">
                  {activeRoom.telemetry.sterilityRating || activeRoom.telemetry.radiationShielding || 'HEPA Cleared'}
                </span>
              </div>
            </div>
          </div>

          {/* Biomedical Equipment Checklist */}
          <div className="glass-panel p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" /> Biomedical Equipment In Situ
              </span>
              <span className="text-[10px] font-bold text-slate-500">{activeRoom.equipment.length} Units</span>
            </div>

            <ul className="space-y-1.5 text-xs text-slate-600">
              {activeRoom.equipment.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-tight">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
