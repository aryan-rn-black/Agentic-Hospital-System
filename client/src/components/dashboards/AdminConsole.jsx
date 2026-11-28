import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  ShieldAlert,
  Users,
  Bot,
  FileCheck2,
  CheckCircle2,
  XCircle,
  Download,
  Search,
  Filter,
  Activity,
  Sparkles,
  Layers,
  Clock,
  Radio,
  Lock,
} from 'lucide-react';

export default function AdminConsole() {
  const { user } = useAuth();
  const [usersList, setUsersList] = useState([]);
  const [agentsList, setAgentsList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [verificationResult, setVerificationResult] = useState(null);
  const [filterAction, setFilterAction] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [uData, aData, logData, lData] = await Promise.all([
        api.getUsers(),
        api.getAgents(),
        api.getAuditLogs(100),
        api.getLeaves(),
      ]);

      setUsersList(uData.users || []);
      setAgentsList(aData.agents || []);
      setAuditLogs(logData.logs || []);
      setLeaves(lData.leaves || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyChain = async () => {
    try {
      const res = await api.verifyAuditChain();
      setVerificationResult(res.verification);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReviewLeave = async (leaveID, status) => {
    try {
      await api.reviewLeave(leaveID, status);
      alert(`Leave request #${leaveID} has been ${status}.`);
      const lData = await api.getLeaves();
      setLeaves(lData.leaves || []);
    } catch (err) {
      alert(err.message);
    }
  };

  const exportAuditLogs = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `AHS_Audit_Log_${new Date().toISOString()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const filteredLogs =
    filterAction === 'ALL'
      ? auditLogs
      : auditLogs.filter((l) => l.action.toLowerCase().includes(filterAction.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Admin Governance Banner */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded-full font-bold">
            Executive Hospital Informatics & Governance
          </span>
          <h2 className="text-xl font-bold text-white mt-1">System Administration & Multi-Agent Control</h2>
          <p className="text-xs text-slate-400">
            RBAC User Access Control • Autonomous Agent Supervision • Tamper-Proof Cryptographic Audit Ledger
          </p>
        </div>

        <button
          onClick={handleVerifyChain}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Verify Cryptographic Hash Chain</span>
        </button>
      </div>

      {/* Hash Chain Verification Result Box */}
      {verificationResult && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs ${
            verificationResult.valid
              ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
              : 'bg-rose-950/80 border-rose-500/60 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-3">
            {verificationResult.valid ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
            )}
            <div>
              <div className="font-bold text-white">
                {verificationResult.valid
                  ? 'SHA-256 Tamper-Proof Hash Chain Verified Intact'
                  : 'Tampering Detected in Audit Log!'}
              </div>
              <p className="text-[11px] mt-0.5">{verificationResult.message}</p>
              {verificationResult.latestHash && (
                <div className="text-[10px] font-mono text-emerald-300 mt-0.5">
                  Latest Block Hash: {verificationResult.latestHash}
                </div>
              )}
            </div>
          </div>
          <button
            onClick={() => setVerificationResult(null)}
            className="text-[10px] px-2.5 py-1 bg-slate-900 rounded-lg text-slate-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Autonomous Multi-Agent Live State Monitor */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-sky-400" /> Autonomous Multi-Agent State Monitor
          </h3>
          <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> 4 Active Microservices
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {agentsList.map((agent) => (
            <div key={agent.agentID} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-white">{agent.name}</h4>
                  <span className="text-[10px] text-sky-400 font-mono">{agent.agentID}</span>
                </div>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {agent.status}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Role:</span>
                <p className="text-slate-300 text-[11px] leading-tight">{agent.role}</p>
              </div>

              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1">
                <span className="text-[9px] text-slate-400 block font-bold uppercase">Perception:</span>
                <p className="text-[10px] text-slate-300 line-clamp-2">{agent.lastPerceived}</p>
              </div>

              <div className="flex items-center justify-between text-[10px] pt-1 text-slate-400">
                <span>Actions: {agent.actionCount}</span>
                <span className="text-emerald-400 font-mono">Uptime: {agent.uptime}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tamper-Proof Cryptographic Audit Log Table */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" /> Tamper-Proof Cryptographic Audit Ledger (SHA-256 Chained)
            </h3>
            <p className="text-xs text-slate-400">
              Immutable record of every AI suggestion, doctor review, prescription digital signature, and bed status transition.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            >
              <option value="ALL">All Actions</option>
              <option value="DIAGNOSIS">AI Diagnosis</option>
              <option value="DOCTOR">Doctor Sign-Off</option>
              <option value="PRESCRIPTION">Prescriptions</option>
              <option value="BED">Bed Allocation</option>
              <option value="REFILL">Refill Orders</option>
            </select>

            <button
              onClick={exportAuditLogs}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-[10px] uppercase font-mono text-slate-400 sticky top-0">
              <tr>
                <th className="p-2.5">Idx</th>
                <th className="p-2.5">Timestamp</th>
                <th className="p-2.5">Actor</th>
                <th className="p-2.5">Action</th>
                <th className="p-2.5">Details Summary</th>
                <th className="p-2.5">SHA-256 Current Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredLogs.map((log) => (
                <tr key={log.entryIndex} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-2.5 font-mono text-sky-400 font-bold">#{log.entryIndex}</td>
                  <td className="p-2.5 font-mono text-[10px] text-slate-400">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="p-2.5">
                    <span className="font-semibold text-white">{log.actor?.name}</span>
                    <div className="text-[10px] text-slate-400">{log.actor?.role}</div>
                  </td>
                  <td className="p-2.5 font-mono text-emerald-400 font-semibold">{log.action}</td>
                  <td className="p-2.5 text-slate-300 max-w-xs truncate">
                    {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                  </td>
                  <td className="p-2.5 font-mono text-[10px] text-slate-400">
                    {log.currentHash?.slice(0, 16)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row: RBAC Users Management & Leave Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RBAC Users Table */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" /> RBAC User Directory & Roles
            </h3>
            <span className="text-xs text-slate-400 font-mono">{usersList.length} Accounts</span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {usersList.map((u) => (
              <div
                key={u.userID}
                className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>{u.name}</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-400">
                      {u.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">{u.email}</div>
                </div>
                <span className="text-[10px] font-mono text-slate-400">{u.userID}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Staff Leave Approvals */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-purple-400" /> Staff Leave Applications Review
            </h3>
            <span className="text-xs text-slate-400 font-mono">{leaves.length} Submissions</span>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {leaves.map((lv) => (
              <div
                key={lv.leaveID}
                className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    {lv.userName} ({lv.role})
                  </span>
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                      lv.status === 'Approved'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : lv.status === 'Rejected'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {lv.status}
                  </span>
                </div>

                <p className="text-slate-300 text-[11px]">{lv.reason}</p>
                <div className="text-[10px] text-slate-400 font-mono">
                  {lv.startDate} to {lv.endDate} ({lv.type})
                </div>

                {lv.status === 'Pending' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleReviewLeave(lv.leaveID, 'Rejected')}
                      className="flex-1 py-1 bg-rose-600/30 text-rose-300 rounded-lg text-[10px] font-semibold"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleReviewLeave(lv.leaveID, 'Approved')}
                      className="flex-1 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
