import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  Send,
  User,
  Bot,
  Stethoscope,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  ArrowRight,
  RefreshCw,
  Award,
  Pill,
  HeartPulse,
  Edit3,
  XCircle,
  X,
  Lock,
  ChevronDown,
  Layers,
  Activity,
  Check,
  Paperclip,
  Key,
  Image as ImageIcon,
  File,
  Trash2,
} from 'lucide-react';

export default function GeminiClinicalChatbot({ onNavigateToDoctorConsole }) {
  const { user } = useAuth();
  const { connected } = useSocket();

  // Patient selector state
  const [selectedPatientId, setSelectedPatientId] = useState('usr-pat-001');
  const [patientEhr, setPatientEhr] = useState(null);
  const [ehrLoading, setEhrLoading] = useState(false);

  // Gemini API Key state
  const [geminiApiKey, setGeminiApiKey] = useState(() => localStorage.getItem('ahs_gemini_api_key') || '');
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(geminiApiKey);

  // File Upload State (PDFs, Images, Medical Scans)
  const [attachedFiles, setAttachedFiles] = useState([]);
  const fileInputRef = useRef(null);

  // Messages state
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      sender: 'agentic',
      text: `Hello! I am the **Agentic Clinical Intelligence Assistant** (powered by Gemini Multimodal API).
      
I assist with **AI-assisted diagnostic intake, medical PDF report analysis, image/scan interpretation, and specialist doctor routing**.

You can:
* 💬 Describe patient symptoms and clinical presentation
* 📎 **Attach medical PDFs, lab reports, ECG tracings, or X-rays/scans**
* 🔑 Connect your **Gemini API Key** for direct multimodal reasoning

> 🛡️ **Strict Human-in-the-Loop Clinical Guardrail:** As an AI agent, I cannot finalize medical diagnoses or issue prescriptions autonomously. Every diagnostic draft is routed to a qualified physician for mandatory one-click sign-off or manual override.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // HITL Doctor Review Modal state
  const [reviewModalDraft, setReviewModalDraft] = useState(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [overrideFindings, setOverrideFindings] = useState('');
  const [isOverrideMode, setIsOverrideMode] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  // Load patient EHR summary when patient selection changes
  useEffect(() => {
    loadPatientSummary(selectedPatientId);
  }, [selectedPatientId]);

  const loadPatientSummary = async (patId) => {
    try {
      setEhrLoading(true);
      const res = await api.getPatientEhrSummary(patId);
      setPatientEhr(res.summary);
    } catch (err) {
      console.warn('Could not load patient EHR summary:', err);
    } finally {
      setEhrLoading(false);
    }
  };

  // Handle saving Gemini API key
  const handleSaveApiKey = () => {
    const trimmed = tempApiKey.trim();
    setGeminiApiKey(trimmed);
    localStorage.setItem('ahs_gemini_api_key', trimmed);
    setKeyModalOpen(false);
  };

  // Handle file uploads (PDFs, Images)
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach((file) => {
      // Limit file size to 15MB
      if (file.size > 15 * 1024 * 1024) {
        alert(`File ${file.name} is too large. Maximum size is 15MB.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachedFiles((prev) => [
          ...prev,
          {
            name: file.name,
            type: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
            size: file.size,
            base64: event.target.result,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveAttachment = (idx) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // Quick prompt chips
  const quickChips = [
    {
      label: '🚨 Triage Acute Chest Pain (NSTEMI)',
      prompt: 'Patient presenting with severe crushing retrosternal chest pain radiating to left arm for 45 minutes, diaphoresis, and elevated Troponin-I. Please generate diagnostic draft plan and route to cardiologist.',
    },
    {
      label: '🧠 Stroke Symptoms (Weakness & Aphasia)',
      prompt: 'Acute triage: 62yo male with sudden right facial droop and right arm motor deficit since 40 minutes ago. Evaluate for acute ischemic stroke and alert neuro team.',
    },
    {
      label: '🫁 Severe Hypoxemic ARDS',
      prompt: 'Patient exhibiting respiratory distress, SpO2 88% on room air, bilateral crackles, tachypnea at 24 breaths/min. Provide preliminary assessment and ICU routing.',
    },
    {
      label: '📋 Summarize Current Patient EHR',
      prompt: 'Please provide a comprehensive summary of this patient\'s past medical history, known drug allergies, active medications, and recent lab results.',
    },
  ];

  const handleSendMessage = async (customText = null) => {
    const textToSend = customText || inputText;
    if ((!textToSend.trim() && attachedFiles.length === 0) || isProcessing) return;

    const currentFiles = [...attachedFiles];

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend || (currentFiles.length > 0 ? `Uploaded ${currentFiles.length} medical file(s) for clinical analysis:` : ''),
      attachments: currentFiles,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setAttachedFiles([]);
    setIsProcessing(true);

    try {
      const history = messages.map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

      const res = await api.sendChatMessage({
        message: textToSend,
        patientID: selectedPatientId,
        attachments: currentFiles,
        apiKey: geminiApiKey || null,
        conversationHistory: history,
      });

      const agenticMsg = {
        id: `agt-${Date.now()}`,
        sender: 'agentic',
        text: res.reply,
        draft: res.draft,
        routedDoctor: res.routedDoctor,
        patientSummary: res.patient,
        modelUsed: res.modelUsed,
        apiKeyUsed: res.apiKeyUsed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, agenticMsg]);
    } catch (err) {
      const errorMsg = {
        id: `err-${Date.now()}`,
        sender: 'agentic',
        text: `⚠️ I encountered an error communicating with the Agentic clinical service: ${err.message}. Please verify the patient record and try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsProcessing(false);
    }
  };

  // Open the Doctor Sign-off modal for a specific draft
  const handleOpenReviewModal = (draft) => {
    setReviewModalDraft(draft);
    setDoctorNotes('');
    setOverrideFindings(draft.findings || '');
    setIsOverrideMode(false);
  };

  // Doctor Action: 1-Click Sign-Off / Approval
  const handleDoctorSignOff = async (decision) => {
    if (!reviewModalDraft) return;
    try {
      setActionLoading(true);
      const res = await api.reviewDraft(reviewModalDraft.draftID, {
        decision,
        doctorNotes: doctorNotes || (decision === 'Approved' ? 'Reviewed and verified against clinical presentation. Approved for care pathway.' : 'Rejected upon clinical reassessment.'),
        modifiedFindings: isOverrideMode ? overrideFindings : reviewModalDraft.findings,
      });

      // Update message draft status locally
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.draft && msg.draft.draftID === reviewModalDraft.draftID) {
            return {
              ...msg,
              draft: {
                ...msg.draft,
                reviewed: true,
                reviewStatus: decision,
                reviewedBy: user?.name || 'Dr. Evelyn Reed',
                doctorNotes: res.draft.doctorNotes,
                findings: res.draft.findings,
              },
            };
          }
          return msg;
        })
      );

      setReviewModalDraft(null);
    } catch (err) {
      alert(`Error submitting sign-off: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Patient Context Header (Smooth Light White) */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-200">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
                Agentic Clinical Intelligence & Multimodal Diagnostics
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200">
                PDF & Image Multimodal AI
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Natural language intake • Upload medical PDFs & scans • Automated specialist doctor routing • Strict HITL safety
            </p>
          </div>
        </div>

        {/* Header Right Actions: Grounding Patient + Gemini API Key */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {/* Gemini API Key Settings Button */}
          <button
            onClick={() => {
              setTempApiKey(geminiApiKey);
              setKeyModalOpen(true);
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
              geminiApiKey
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>{geminiApiKey ? 'Gemini API Key Active' : 'Set Gemini API Key'}</span>
          </button>

          {/* Patient Context Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-slate-600 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-sky-600" /> Patient:
            </span>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-bold focus:outline-none focus:border-sky-500 shadow-xs"
            >
              <option value="usr-pat-001">Johnathan Vance (48y • NSTEMI Risk)</option>
              <option value="usr-pat-002">Maria Rodriguez (34y • Hypoxemic ARDS)</option>
              <option value="usr-pat-003">Robert Chen (62y • Acute Stroke MCA)</option>
              <option value="usr-pat-004">Eleanor Davies (29y • Polytrauma Femur)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid: Chatbot Left, Live Grounded EHR Summary Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chatbot Window (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-sm flex flex-col h-[670px] overflow-hidden">
          {/* Chat Window Sub-header */}
          <div className="p-3.5 px-5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span className="font-bold text-slate-800">Agentic Clinical Engine Online</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500 text-[11px]">Strict Physician Sign-Off Required</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              {geminiApiKey ? 'Model: Gemini 2.5 Flash Multimodal' : 'Model: Agentic Clinical Expert'}
            </span>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 p-4 md:p-5 overflow-y-auto space-y-4">
            {messages.map((msg) => {
              const isAgentic = msg.sender === 'agentic';
              return (
                <div key={msg.id} className={`flex items-start gap-3 ${isAgentic ? 'justify-start' : 'justify-end'}`}>
                  {isAgentic && (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-[85%] space-y-2.5 ${isAgentic ? 'text-slate-800' : 'text-white'}`}>
                    {/* User Uploaded Attachments Badge */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 justify-end">
                        {msg.attachments.map((file, i) => (
                          <div
                            key={i}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-semibold flex items-center gap-2 shadow-xs"
                          >
                            {file.type?.includes('pdf') || file.name.endsWith('.pdf') ? (
                              <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            ) : (
                              <ImageIcon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                            )}
                            <span className="truncate max-w-[180px]">{file.name}</span>
                            <span className="text-[9px] text-slate-400 font-mono">({(file.size / 1024).toFixed(0)} KB)</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div
                      className={`p-4 rounded-2xl text-xs leading-relaxed ${
                        isAgentic
                          ? 'bg-slate-50 border border-slate-200/80 shadow-xs'
                          : 'bg-gradient-to-r from-sky-600 to-blue-600 shadow-sm'
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.text}</div>
                      <div className={`text-[10px] mt-2 font-mono ${isAgentic ? 'text-slate-400' : 'text-sky-100 text-right'}`}>
                        {msg.timestamp}
                      </div>
                    </div>

                    {/* Rendered Diagnostic Proposal Card (when generated by Agentic) */}
                    {msg.draft && (
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50/90 via-white to-blue-50/90 border-2 border-sky-300 shadow-md space-y-3.5 text-xs text-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-sky-600 text-white font-extrabold text-[10px] flex items-center gap-1 shadow-xs">
                              <FileText className="w-3 h-3" /> FIRST DIAGNOSTIC DRAFT REPORT
                            </span>
                            <span className="font-mono text-sky-900 font-bold text-[11px]">
                              #{msg.draft.draftID}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {Math.round(msg.draft.aiConfidence * 100)}% Confidence
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                msg.draft.riskLevel === 'Critical'
                                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {msg.draft.riskLevel}
                            </span>
                          </div>
                        </div>

                        {/* Impression & Findings */}
                        <div>
                          <span className="text-[10px] uppercase font-extrabold text-sky-800 block mb-0.5">
                            Diagnostic Impression:
                          </span>
                          <h4 className="font-bold text-slate-900 text-sm">{msg.draft.condition}</h4>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">{msg.draft.findings}</p>
                        </div>

                        {/* Differential Diagnoses */}
                        {msg.draft.differentialDiagnosis && msg.draft.differentialDiagnosis.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase font-bold text-slate-500 block">
                              Differential Diagnosis Consideration:
                            </span>
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-1 text-[11px] text-slate-700">
                              {msg.draft.differentialDiagnosis.map((dd, idx) => (
                                <li key={idx} className="flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                                  <span>{dd}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Automated Specialist Routing Card */}
                        {msg.draft.recommendedDoctor && (
                          <div className="p-3 rounded-xl bg-white border border-sky-200 flex items-center justify-between gap-3 shadow-xs">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs shrink-0">
                                <Stethoscope className="w-4 h-4" />
                              </div>
                              <div>
                                <span className="text-[9px] uppercase font-bold text-slate-400 block leading-tight">
                                  Automated Specialist Doctor Routing
                                </span>
                                <h5 className="font-extrabold text-slate-950 text-xs">
                                  {msg.draft.recommendedDoctor.name}
                                </h5>
                                <p className="text-[10px] text-sky-800 font-semibold">
                                  {msg.draft.recommendedDoctor.degrees} • {msg.draft.recommendedDoctor.experienceYears}y qualified experience in {msg.draft.recommendedDoctor.specialization}
                                </p>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-100 text-slate-700 font-semibold shrink-0">
                              {msg.draft.recommendedDoctor.wing}
                            </span>
                          </div>
                        )}

                        {/* Strict Guardrail Notice */}
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div className="leading-snug">
                            <strong>Mandatory Human-in-the-Loop Safety Rule:</strong> AI agents must never finalize diagnoses or dispense prescriptions autonomously. A one-click physician sign-off or manual override is strictly required.
                          </div>
                        </div>

                        {/* Doctor Sign-Off Status / Action Bar */}
                        <div className="pt-2 border-t border-sky-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-500 font-semibold">Doctor Review Status:</span>
                            {msg.draft.reviewed ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-600" />
                                {msg.draft.reviewStatus} by {msg.draft.reviewedBy || 'Doctor'}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" />
                                Pending Doctor Sign-Off
                              </span>
                            )}
                          </div>

                          {/* Quick Sign-off Trigger Button */}
                          {!msg.draft.reviewed ? (
                            <button
                              onClick={() => handleOpenReviewModal(msg.draft)}
                              className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Open Doctor HITL Sign-Off</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-mono">
                              Digitally Locked & Logged to Audit Ledger
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {!isAgentic && (
                    <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {isProcessing && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 animate-pulse">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 text-sky-600 animate-spin" />
                  <span>Agentic is analyzing multimodal records, synthesizing diagnostic draft, and routing doctor...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="p-2.5 px-4 bg-slate-50/70 border-t border-slate-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
            {quickChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(chip.prompt)}
                disabled={isProcessing}
                className="px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-slate-700 hover:text-sky-800 text-[11px] font-semibold whitespace-nowrap shadow-xs transition-all"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Attached Files Preview Bar */}
          {attachedFiles.length > 0 && (
            <div className="p-2.5 px-4 bg-sky-50/80 border-t border-sky-100 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-sky-900 flex items-center gap-1">
                <Paperclip className="w-3.5 h-3.5" /> Attached ({attachedFiles.length}):
              </span>
              {attachedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-slate-800 text-xs font-medium flex items-center gap-1.5 shadow-xs"
                >
                  {file.type?.includes('pdf') || file.name.endsWith('.pdf') ? (
                    <FileText className="w-3.5 h-3.5 text-rose-500" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5 text-sky-500" />
                  )}
                  <span className="truncate max-w-[150px]">{file.name}</span>
                  <span className="text-[10px] text-slate-400">({(file.size / 1024).toFixed(0)} KB)</span>
                  <button
                    onClick={() => handleRemoveAttachment(idx)}
                    className="p-0.5 text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Chat Input Bar with File Upload Attachment Button */}
          <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              accept=".pdf,image/png,image/jpeg,image/webp"
              className="hidden"
            />

            {/* Attach File Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200 transition-all flex items-center gap-1.5 text-xs font-semibold shadow-xs"
              title="Attach PDF Medical Report, Lab Sheet, or X-Ray/Scan"
            >
              <Paperclip className="w-4 h-4 text-sky-600" />
              <span className="hidden sm:inline">Attach PDF / Scan</span>
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMessage();
              }}
              placeholder="Describe symptoms, ask questions, or attach PDF lab sheets / medical scans..."
              className="flex-1 text-xs px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-sky-500 transition-all shadow-inner"
            />

            {/* Send Button */}
            <button
              onClick={() => handleSendMessage()}
              disabled={isProcessing || (!inputText.trim() && attachedFiles.length === 0)}
              className="p-2.5 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-bold text-xs shadow-md shadow-sky-200 flex items-center gap-1.5 transition-all"
            >
              <span>Analyze</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column: Live Grounded Patient EHR Summary Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-4 md:p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="font-extrabold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-600" /> Grounded Patient EHR Record
              </span>
              <span className="text-[10px] font-mono text-slate-400">HL7 FHIR v4</span>
            </div>

            {patientEhr ? (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-sky-50/70 border border-sky-100">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-slate-900 text-sm">{patientEhr.patientName}</h4>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-sky-200 text-sky-900">
                      {patientEhr.bloodGroup}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Age: {patientEhr.age} • MRN: {patientEhr.patientID}
                  </p>
                </div>

                {/* Vitals Grid */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Current Vitals:</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Blood Pressure</span>
                      <strong className="text-slate-800">{patientEhr.vitals?.bloodPressure || '120/80'}</strong>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Heart Rate</span>
                      <strong className="text-rose-600">{patientEhr.vitals?.heartRate || '78 bpm'}</strong>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">SpO2 Oxygen</span>
                      <strong className="text-sky-600">{patientEhr.vitals?.spO2 || '98%'}</strong>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Temperature</span>
                      <strong className="text-slate-800">{patientEhr.vitals?.temperature || '37.0 °C'}</strong>
                    </div>
                  </div>
                </div>

                {/* Known Allergies */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-rose-600 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-rose-500" /> Allergies on Record:
                  </span>
                  <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200/70 text-[11px] text-rose-900 font-semibold">
                    {patientEhr.allergies && patientEhr.allergies.length > 0
                      ? patientEhr.allergies.join(', ')
                      : 'No known allergies'}
                  </div>
                </div>

                {/* Active Medications */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Active Medications:</span>
                  <ul className="space-y-1 text-[11px] text-slate-700">
                    {patientEhr.activeMedications && patientEhr.activeMedications.length > 0 ? (
                      patientEhr.activeMedications.map((m, i) => (
                        <li key={i} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                          <Pill className="w-3 h-3 text-sky-600 shrink-0" />
                          <span className="truncate">{m}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-400">None recorded</li>
                    )}
                  </ul>
                </div>

                {/* Medical History */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Clinical Background:</span>
                  <p className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                    {patientEhr.history}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs">Loading patient EHR record...</div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== GEMINI API KEY CONFIGURATION MODAL ==================== */}
      {keyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md bg-white p-6 rounded-3xl border border-slate-200 shadow-2xl space-y-4">
            <button
              onClick={() => setKeyModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Configure Gemini API Key</h3>
                <p className="text-xs text-slate-500">Enable real-time multimodal PDF and image diagnosis</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="font-bold text-slate-700 block">Google Gemini API Key:</label>
              <input
                type="password"
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-sky-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 leading-normal">
                Your key is stored locally in your browser session. When provided, the Agentic assistant sends multimodal queries directly to Gemini 2.5/1.5 Flash. If left empty, the built-in clinical expert model is used.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              {geminiApiKey && (
                <button
                  onClick={() => {
                    setGeminiApiKey('');
                    setTempApiKey('');
                    localStorage.removeItem('ahs_gemini_api_key');
                    setKeyModalOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  Clear Key
                </button>
              )}
              <button
                onClick={handleSaveApiKey}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs shadow-sm shadow-sky-200 transition-all"
              >
                Save API Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HITL DOCTOR REVIEW & 1-CLICK SIGN-OFF MODAL ==================== */}
      {reviewModalDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl bg-white p-6 rounded-3xl border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto space-y-4">
            <button
              onClick={() => setReviewModalDraft(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-sky-100 text-sky-700">
                  <Stethoscope className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Human-in-the-Loop Clinical Review: Draft #{reviewModalDraft.draftID}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Patient: <strong className="text-slate-800">{reviewModalDraft.patientName}</strong> • Attending: Dr. Evelyn Reed, MD
                  </p>
                </div>
              </div>
            </div>

            {/* AI Proposed Findings */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Agentic AI Diagnostic Assessment ({Math.round(reviewModalDraft.aiConfidence * 100)}% Confidence)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                  {reviewModalDraft.riskLevel}
                </span>
              </div>
              <p className="text-slate-800 font-medium leading-relaxed">{reviewModalDraft.findings}</p>
            </div>

            {/* Manual Override Editor */}
            {isOverrideMode ? (
              <div className="space-y-1.5 text-xs">
                <label className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Edit3 className="w-3.5 h-3.5 text-sky-600" /> Physician Manual Override Findings:
                </label>
                <textarea
                  rows="3"
                  value={overrideFindings}
                  onChange={(e) => setOverrideFindings(e.target.value)}
                  className="w-full text-xs p-3 rounded-2xl border border-sky-300 bg-sky-50/40 text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            ) : (
              <button
                onClick={() => setIsOverrideMode(true)}
                className="text-xs text-sky-700 hover:text-sky-900 font-bold flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" /> Enable Physician Manual Override / Edit Findings
              </button>
            )}

            {/* Doctor Clinical Notes Input */}
            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700">Physician Clinical Sign-Off Notes:</label>
              <input
                type="text"
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                placeholder="e.g. Findings corroborated with ECG and uploaded PDF report. Approved for cardiac cath lab intervention."
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Action Buttons: 1-Click Sign-Off / Reject */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => handleDoctorSignOff('Rejected')}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 font-bold text-xs border border-slate-200 transition-all flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4 text-rose-500" />
                <span>Reject AI Draft</span>
              </button>

              <div className="flex items-center gap-2">
                {isOverrideMode && (
                  <button
                    onClick={() => handleDoctorSignOff('Modified')}
                    disabled={actionLoading}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-md shadow-amber-200 flex items-center gap-1.5 transition-all"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Save Manual Override</span>
                  </button>
                )}

                <button
                  onClick={() => handleDoctorSignOff('Approved')}
                  disabled={actionLoading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-200 flex items-center gap-2 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>One-Click Doctor Sign-Off & Approve</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
