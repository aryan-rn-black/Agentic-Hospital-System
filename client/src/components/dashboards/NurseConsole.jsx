import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { api } from '../../services/api';
import {
  Bed,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Brush,
  Clock,
  UserCheck,
  Calendar,
  Send,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';

export default function NurseConsole() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [beds, setBeds] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [selectedFloorFilter, setSelectedFloorFilter] = useState('ALL');
  const [selectedBed, setSelectedBed] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  // Bed allocation recommendation state
  const [admittingPatientName, setAdmittingPatientName] = useState('');
  const [admittingAcuity, setAdmittingAcuity] = useState('4');
  const [recommendedBed, setRecommendedBed] = useState(null);

  // Leave submission state
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  useEffect(() => {
    loadBedsAndData();

    // Listen to real-time bed updates (<500ms)
    if (socket) {
      socket.on('bed_update', (updatedBed) => {
        setBeds((prev) => prev.map((b) => (b.bedID === updatedBed.bedID ? updatedBed : b)));
      });
    }

    return () => {
      if (socket) socket.off('bed_update');
    };
  }, [socket]);

  const loadBedsAndData = async () => {
    try {
      const bData = await api.getBeds();
      const fData = await api.getBedForecast();
      const aData = await api.getAttendance();

      setBeds(bData.beds || []);
      setForecast(fData.forecast);
      setAttendanceRecords(aData.attendance || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateBedStatus = async (bedID, newStatus) => {
    try {
      await api.updateBedStatus(bedID, { status: newStatus });
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRequestAcuityRecommendation = async (e) => {
    e.preventDefault();
    try {
      const res = await api.recommendBed(admittingPatientName || 'Incoming Emergency Patient', admittingAcuity);
      setRecommendedBed(res.recommendation);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleMarkAttendance = async () => {
    try {
      const res = await api.markAttendance();
      setAttendanceRecords((prev) => [res.attendance, ...prev]);
      alert(`Attendance recorded: On Duty at ${res.attendance.checkInTime}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    try {
      await api.submitLeave({
        startDate: leaveStartDate,
        endDate: leaveEndDate,
        type: 'Annual',
        reason: leaveReason,
      });
      alert('Leave application submitted to System Admin for approval.');
      setLeaveReason('');
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredBeds = selectedFloorFilter === 'ALL' ? beds : beds.filter((b) => b.floor === selectedFloorFilter);

  const statusColors = {
    Available: 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300',
    Occupied: 'bg-rose-950/80 border-rose-500/50 text-rose-300',
    Cleaning: 'bg-amber-950/90 border-amber-500/60 text-amber-300 animate-pulse',
    Maintenance: 'bg-slate-900 border-slate-700 text-slate-400',
    Reserved: 'bg-indigo-950/80 border-indigo-500/50 text-indigo-300',
  };

  return (
    <div className="space-y-6">
      {/* Top Stats & Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">Total Hospital Beds</span>
          <div className="text-xl font-bold text-white">{beds.length} Capacity</div>
          <span className="text-[10px] text-emerald-400 font-semibold">
            {beds.filter((b) => b.status === 'Available').length} Available Now
          </span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">Ward F2 ICU Occupancy</span>
          <div className="text-xl font-bold text-white">
            {beds.filter((b) => b.floor === 'F2' && b.status === 'Occupied').length} /{' '}
            {beds.filter((b) => b.floor === 'F2').length} Beds
          </div>
          <span className="text-[10px] text-amber-400 font-semibold">75% Capacity</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 bg-amber-950/20">
          <span className="text-xs text-amber-300 block mb-1">Housekeeping Disinfection</span>
          <div className="text-xl font-bold text-amber-200">
            {beds.filter((b) => b.status === 'Cleaning').length} Cleaning Required
          </div>
          <span className="text-[10px] text-amber-400">Automated Dispatch Active</span>
        </div>

        {/* Attendance Action */}
        <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block">Duty Status</span>
            <div className="text-sm font-bold text-white flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>On Duty (Day Shift)</span>
            </div>
          </div>
          <button
            onClick={handleMarkAttendance}
            className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md"
          >
            Check In
          </button>
        </div>
      </div>

      {/* Dynamic Ward & Bed Matrix Header & Filter */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bed className="w-5 h-5 text-sky-400" /> Dynamic Color-Coded Bed Management Matrix
            </h3>
            <p className="text-xs text-slate-400">
              Live WebSocket telemetry (&lt;500ms latency) • Acuity matching • Automated housekeeping alerts
            </p>
          </div>

          {/* Floor filter buttons */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'F2', 'F3', 'F4', 'F5'].map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFloorFilter(f)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  selectedFloorFilter === f ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {f === 'ALL' ? 'All Wards' : `Floor ${f}`}
              </button>
            ))}
          </div>
        </div>

        {/* Live Bed Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredBeds.map((bed) => {
            const colorClass = statusColors[bed.status] || statusColors.Available;

            return (
              <div
                key={bed.bedID}
                className={`p-4 rounded-2xl border transition-all relative flex flex-col justify-between ${colorClass}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold">{bed.bedID}</span>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-slate-950/60 font-bold">
                      {bed.type}
                    </span>
                  </div>

                  <div className="text-xs text-slate-300 font-semibold">{bed.wardNo}</div>
                  <div className="text-xs text-white font-bold mt-1">
                    {bed.patientName || (bed.status === 'Available' ? 'Ready for Admission' : 'Sanitization Required')}
                  </div>

                  {bed.notes && <p className="text-[10px] text-slate-300 mt-1 line-clamp-2">{bed.notes}</p>}
                </div>

                {/* Status Switcher Toolbar */}
                <div className="mt-3 pt-2.5 border-t border-slate-700/50 flex items-center justify-between gap-1 text-[10px]">
                  <span className="font-bold">{bed.status}</span>
                  <div className="flex gap-1">
                    {bed.status !== 'Cleaning' && (
                      <button
                        onClick={() => handleUpdateBedStatus(bed.bedID, 'Cleaning')}
                        className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold transition-colors flex items-center gap-1"
                        title="Dispatch Housekeeping for Cleaning"
                      >
                        <Brush className="w-3 h-3" />
                        <span>Clean</span>
                      </button>
                    )}

                    {bed.status !== 'Available' && (
                      <button
                        onClick={() => handleUpdateBedStatus(bed.bedID, 'Available')}
                        className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
                      >
                        Available
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row: BedAllocationAgent Assistant & 12h/24h/48h Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* BedAllocationAgent Acuity Recommender */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" /> BedAllocationAgent Acuity Recommender
            </h3>
            <span className="text-xs text-emerald-300 font-mono">Agent Active</span>
          </div>

          <form onSubmit={handleRequestAcuityRecommendation} className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Admitting Patient Name</label>
              <input
                type="text"
                placeholder="e.g. Johnathan Vance..."
                value={admittingPatientName}
                onChange={(e) => setAdmittingPatientName(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Patient Acuity Score (1: Low Convalescent to 5: Critical ICU)</label>
              <select
                value={admittingAcuity}
                onChange={(e) => setAdmittingAcuity(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
              >
                <option value="5">Acuity 5: Critical Emergency (Immediate ICU / Cath Lab)</option>
                <option value="4">Acuity 4: High Acuity (Continuous Telemetry & ICU Monitoring)</option>
                <option value="3">Acuity 3: Moderate (Step-Down Semi-Private)</option>
                <option value="2">Acuity 2: Stable (General Inpatient Ward)</option>
                <option value="1">Acuity 1: Ambulatory / Convalescent</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-500/20"
            >
              Recommend Optimal Bed Allocation
            </button>
          </form>

          {recommendedBed && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-emerald-300">
                <span>Recommended Bed: {recommendedBed.recommendedBedID || 'None available'}</span>
                <span className="font-mono">{recommendedBed.targetType}</span>
              </div>
              <p className="text-slate-200">{recommendedBed.rationale}</p>
              {recommendedBed.recommendedBedID && (
                <button
                  onClick={() => handleUpdateBedStatus(recommendedBed.recommendedBedID, 'Reserved')}
                  className="w-full py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                >
                  Reserve Bed #{recommendedBed.recommendedBedID}
                </button>
              )}
            </div>
          )}
        </div>

        {/* 12h/24h/48h Availability Forecaster */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-400" /> 12h / 24h / 48h Predictive Bed Forecast
            </h3>
            <span className="text-xs text-sky-300 font-mono">Statistical Horizon</span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold">12 Hours</span>
              <div className="text-lg font-bold text-white mt-1">+{forecast?.forecast12h?.expectedAvailable || 4} Beds</div>
              <span className="text-[10px] text-emerald-400">Low Surge Risk</span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold">24 Hours</span>
              <div className="text-lg font-bold text-white mt-1">+{forecast?.forecast24h?.expectedAvailable || 6} Beds</div>
              <span className="text-[10px] text-amber-400">Moderate Surge</span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold">48 Hours</span>
              <div className="text-lg font-bold text-white mt-1">+{forecast?.forecast48h?.expectedAvailable || 8} Beds</div>
              <span className="text-[10px] text-emerald-400">Balanced Capacity</span>
            </div>
          </div>

          {/* Leave Application Request Form */}
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <span className="text-xs font-bold text-slate-300 block">Submit Shift Leave Request</span>
            <form onSubmit={handleSubmitLeave} className="flex gap-2">
              <input
                type="text"
                placeholder="Reason (e.g. CME Conference)..."
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                className="flex-1 p-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold"
              >
                Submit
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
