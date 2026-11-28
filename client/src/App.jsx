import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import DigitalTwin3D from './components/DigitalTwin3D';
import PhotorealisticRooms3D from './components/PhotorealisticRooms3D';
import StaffDirectory from './components/StaffDirectory';
import ClinicalAnalyticsDashboard from './components/dashboards/ClinicalAnalyticsDashboard';
import GeminiClinicalChatbot from './components/GeminiClinicalChatbot';
import FloatingGeminiBot from './components/FloatingGeminiBot';
import PatientPortal from './components/dashboards/PatientPortal';
import DoctorConsole from './components/dashboards/DoctorConsole';
import NurseConsole from './components/dashboards/NurseConsole';
import CSSDConsole from './components/dashboards/CSSDConsole';
import AdminConsole from './components/dashboards/AdminConsole';

function MainApp() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('analytics');
  const [activeRoute, setActiveRoute] = useState(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-800">
        <div className="w-12 h-12 rounded-2xl bg-sky-600 animate-spin mb-4" />
        <h2 className="text-lg font-bold">Initializing Agentic Hospital System...</h2>
        <p className="text-xs text-sky-700 font-mono mt-1">Connecting 3D Digital Twin & Autonomous Multi-Agent Bus</p>
      </div>
    );
  }

  const renderDashboardByRole = () => {
    switch (user?.role) {
      case 'Patient':
        return (
          <PatientPortal
            onNavigateTo3D={(route) => {
              setActiveRoute(route);
              setActiveTab('digital-twin');
            }}
          />
        );
      case 'Doctor':
        return (
          <DoctorConsole
            onNavigateTo3D={(route) => {
              setActiveRoute(route);
              setActiveTab('digital-twin');
            }}
          />
        );
      case 'Nurse':
        return <NurseConsole />;
      case 'CSSDManager':
        return <CSSDConsole />;
      case 'ClinicalStaff':
        return (
          <DoctorConsole
            onNavigateTo3D={(route) => {
              setActiveRoute(route);
              setActiveTab('digital-twin');
            }}
          />
        );
      case 'SystemAdmin':
      default:
        return <AdminConsole />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col font-sans">
      {/* Top Navigation */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-5">
        {activeTab === 'gemini-chat' && (
          <GeminiClinicalChatbot
            onNavigateToDoctorConsole={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'analytics' && <ClinicalAnalyticsDashboard />}

        {activeTab === 'dashboard' && renderDashboardByRole()}

        {activeTab === 'digital-twin' && (
          <div className="space-y-4">
            <div className="glass-panel p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Interactive 3D Hospital Digital Twin & Campus</h2>
                <p className="text-xs text-slate-500">
                  Ground Reception Lounge (vertical oak slats & gang seating) • Upper Floor 1 3T MRI • Smart Elevator • 16-Block Campus
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('rooms-3d')}
                  className="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 text-xs font-bold transition-all"
                >
                  Switch to 3D Room Twins (Sketchfab) →
                </button>
                <div className="text-xs text-slate-600 font-mono bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                  WASD / Arrows to Walk • E to Call Lift
                </div>
              </div>
            </div>

            <DigitalTwin3D activeRoute={activeRoute} defaultFloor={0} />
          </div>
        )}

        {activeTab === 'rooms-3d' && (
          <PhotorealisticRooms3D />
        )}

        {activeTab === 'staff-directory' && (
          <StaffDirectory />
        )}

        {activeTab === 'audit-ledger' && (
          <div className="space-y-4">
            <AdminConsole />
          </div>
        )}

        {activeTab === 'agents-monitor' && (
          <div className="space-y-4">
            <AdminConsole />
          </div>
        )}
      </main>

      {/* Floating Gemini AI Quick-Launch Button */}
      {activeTab !== 'gemini-chat' && (
        <FloatingGeminiBot onOpenChatbotTab={() => setActiveTab('gemini-chat')} />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Agentic Hospital System (AHS) • Google DeepMind Agentic Healthcare Framework • HL7 FHIR Compliant
        <button>hello</button>
      </footer>
      
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <MainApp />
      </SocketProvider>
    </AuthProvider>
  );
}
