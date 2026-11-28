import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Hospital,
  UserCheck,
  Radio,
  ScanLine,
  Bell,
  AlertTriangle,
  Compass,
  FileCheck2,
  Bot,
  Activity,
  Boxes,
  Stethoscope,
  Sparkles,
} from 'lucide-react';
import RoleSwitcherModal from './RoleSwitcherModal';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user } = useAuth();
  const { connected, bleTelemetry, rfidTelemetry, escalationAlert, dismissEscalationAlert, recentAlerts } = useSocket();
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);

  const roleColorMap = {
    Patient: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Doctor: 'bg-sky-50 text-sky-700 border-sky-200',
    Nurse: 'bg-rose-50 text-rose-700 border-rose-200',
    ClinicalStaff: 'bg-purple-50 text-purple-700 border-purple-200',
    CSSDManager: 'bg-amber-50 text-amber-700 border-amber-200',
    SystemAdmin: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <>
      {/* Critical Escalation Alert Bar */}
      {escalationAlert && (
        <div className="bg-rose-600 text-white border-b border-rose-700 px-4 py-2 flex items-center justify-between text-xs animate-pulse shadow-md">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-white shrink-0" />
            <span className="font-extrabold uppercase tracking-wider">Critical Clinical Escalation:</span>
            <span className="font-medium">{escalationAlert.message}</span>
          </div>
          <button
            onClick={dismissEscalationAlert}
            className="px-2.5 py-0.5 bg-rose-800 hover:bg-rose-900 text-white rounded font-bold text-[10px] shadow-sm"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Main Clean Light Navbar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 py-2.5 sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-600 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-200">
            <Hospital className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm md:text-base text-slate-900 tracking-tight">AGENTIC HEALTH SYSTEM</span>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 border border-sky-200">
                AHS 2.0
              </span>
              <button>hello</button>
            </div>
            <p className="text-[10px] text-slate-500 flex items-center gap-1.5 font-medium">
              <span>3D Digital Twin</span> • <span>Multi-Agent Event Bus</span> • <span>HITL Safety</span>
            </p>
          </div>
        </div>

        {/* Center Navigation Tabs (Light Mode) */}
        <nav className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('gemini-chat')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'gemini-chat' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Agentic AI Diagnosis</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'analytics' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Analytics & Charts</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'dashboard' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Role Workspace</span>
          </button>

          <button
            onClick={() => setActiveTab('digital-twin')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'digital-twin' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>3D Campus Twin</span>
          </button>

          <button
            onClick={() => setActiveTab('rooms-3d')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'rooms-3d' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>3D Room Twins</span>
          </button>

          <button
            onClick={() => setActiveTab('staff-directory')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'staff-directory' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Doctors & Staff Allotment</span>
          </button>

          <button
            onClick={() => setActiveTab('audit-ledger')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'audit-ledger' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Audit Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('agents-monitor')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'agents-monitor' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Agents</span>
          </button>
        </nav>

        {/* Right Status Badges & Persona Switcher */}
        <div className="flex items-center gap-2.5">
          {/* Live BLE Beacon Telemetry Pill */}
          {bleTelemetry && (
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-700">
              <Radio className="w-3 h-3 text-emerald-600 animate-pulse" />
              <span className="font-mono text-slate-400">BLE:</span>
              <span className="font-semibold text-slate-900 truncate max-w-[120px]">{bleTelemetry.zone}</span>
            </div>
          )}

          {/* Live RFID Telemetry Scan Pill */}
          {rfidTelemetry && (
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-700">
              <ScanLine className="w-3 h-3 text-sky-600" />
              <span className="font-mono text-slate-400">RFID:</span>
              <span className="font-semibold text-slate-900 truncate max-w-[110px]">{rfidTelemetry.itemName}</span>
            </div>
          )}

          {/* WebSocket Status Indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[10px]">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="font-mono font-bold text-slate-600">{connected ? 'WSS LIVE' : 'DISCONNECTED'}</span>
          </div>

          {/* Alerts Bell */}
          <button
            onClick={() => setAlertsDrawerOpen(!alertsDrawerOpen)}
            className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
            title="Real-time Alerts Drawer"
          >
            <Bell className="w-4 h-4" />
            {recentAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                {recentAlerts.length}
              </span>
            )}
          </button>

          {/* User Persona & Role Switcher */}
          <div
            onClick={() => setRoleModalOpen(true)}
            className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 cursor-pointer transition-all shadow-xs"
            title="Click to Switch Role (6 Roles Available)"
          >
            <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs">
              <UserCheck className="w-3.5 h-3.5" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 leading-none">{user?.name || 'Dr. Evelyn Reed'}</span>
              </div>
              <span
                className={`inline-block mt-0.5 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                  roleColorMap[user?.role] || 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {user?.role || 'Doctor'} (Switch)
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Real-time Alerts Drawer */}
      {alertsDrawerOpen && (
        <div className="fixed top-14 right-4 z-50 w-80 glass-panel p-4 rounded-2xl shadow-xl border border-sky-200 bg-white">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-sky-600" /> Real-Time Telemetry & Alerts
            </span>
            <button onClick={() => setAlertsDrawerOpen(false)} className="text-slate-400 hover:text-slate-800 text-xs font-bold">
              ✕
            </button>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {recentAlerts.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No active alerts. All systems operational.</p>
            ) : (
              recentAlerts.map((alt, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                    <span className="font-bold text-sky-800">{alt.title}</span>
                    <span className="font-mono">{new Date(alt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-slate-700 text-[11px] leading-tight">{alt.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Role Switcher Modal */}
      <RoleSwitcherModal isOpen={roleModalOpen} onClose={() => setRoleModalOpen(false)} />
    </>
  );
}
