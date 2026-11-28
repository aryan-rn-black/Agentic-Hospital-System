import React, { useState } from 'react';
import { Sparkles, Bot } from 'lucide-react';

export default function FloatingGeminiBot({ onOpenChatbotTab }) {
  const [minimized, setMinimized] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {!minimized ? (
        <button
          onClick={onOpenChatbotTab}
          className="group flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-2xl bg-white hover:bg-sky-50 text-slate-800 border-2 border-sky-400 shadow-xl shadow-sky-100 hover:shadow-2xl transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-300">
            <Sparkles className="w-4 h-4 animate-spin-slow" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-slate-900">Agentic AI Doctor Assistant</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <p className="text-[10px] text-slate-500 font-medium">Multimodal PDF/Scan Intake & Routing</p>
          </div>
        </button>
      ) : (
        <button
          onClick={() => setMinimized(false)}
          className="w-12 h-12 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center shadow-xl shadow-sky-300 transition-all hover:scale-105"
        >
          <Bot className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
