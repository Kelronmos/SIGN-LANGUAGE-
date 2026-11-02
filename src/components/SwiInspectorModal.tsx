import React from 'react';
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import { TranslationState } from '../types/swi';

interface SwiInspectorModalProps {
  currentState: TranslationState;
  onClose: () => void;
}

export const SwiInspectorModal: React.FC<SwiInspectorModalProps> = ({
  currentState,
  onClose,
}) => {
  const states: { id: TranslationState; label: string; desc: string }[] = [
    {
      id: 'CAPTURED',
      label: 'CAPTURED',
      desc: 'Raw camera frame sampled in volatile memory. No semantics or meaning inferred yet.',
    },
    {
      id: 'PROCESSING',
      label: 'PROCESSING',
      desc: 'Computer vision pipeline extracting hand coordinates, trajectory, facial expression, and spatial anchors.',
    },
    {
      id: 'CANDIDATE_GENERATED',
      label: 'CANDIDATE_GENERATED',
      desc: 'AI model has proposed an interpretation. This is a hypothesis, NOT evidence of intent.',
    },
    {
      id: 'VALIDATED',
      label: 'VALIDATED',
      desc: 'Candidate has passed technical schema, dialect, and negation sanity checks.',
    },
    {
      id: 'USER_CONFIRMED',
      label: 'USER_CONFIRMED',
      desc: 'Citizen has explicitly reviewed and affirmed the proposed text through accessible interaction.',
    },
  ];

  const sideStates: { id: TranslationState; label: string; desc: string; color: string }[] = [
    {
      id: 'DISPUTED',
      label: 'DISPUTED',
      desc: 'Citizen rejected the proposed translation as incorrect or misrepresentative.',
      color: 'border-rose-500 text-rose-300 bg-rose-950/40',
    },
    {
      id: 'UNRESOLVED',
      label: 'UNRESOLVED',
      desc: 'System cannot safely decipher sign gesture (poor lighting, blur, dialect divergence). System NEVER guesses.',
      color: 'border-amber-500 text-amber-300 bg-amber-950/40',
    },
    {
      id: 'CANCELLED',
      label: 'CANCELLED',
      desc: 'Session aborted or superseded by citizen or public servant.',
      color: 'border-slate-600 text-slate-400 bg-slate-900',
    },
  ];

  const principles = [
    {
      rule: 'DATA ≠ EVIDENCE',
      meaning:
        'A camera recording or AI tensor output is not automatically reliable evidence of what a citizen intended to communicate.',
    },
    {
      rule: 'OBSERVATION ≠ AUTHORITY',
      meaning:
        'Detecting a sign does not authorise a public servant to make a legal or administrative decision on that basis.',
    },
    {
      rule: 'MATCH ≠ PERMIT ≠ EXECUTE',
      meaning:
        'Recognising a lexical gesture does not permit an administrative transaction or automatically execute an application.',
    },
    {
      rule: 'UNKNOWN ≠ FALSE',
      meaning:
        'If the system cannot decipher a sign, it must never silently convert uncertainty into a "No" or denial.',
    },
    {
      rule: 'CAPABILITY ≠ PERMISSION',
      meaning:
        'The Gemini model may be technically capable of generating words without having legal permission to bind the citizen.',
    },
    {
      rule: 'HUMAN_AUTHORITY_BOUND',
      meaning:
        'Public servants remain legally accountable for official actions; citizens retain sovereignty over their own communication.',
    },
    {
      rule: 'E_SUFFICIENT',
      meaning:
        'The system must verify that evidence is complete, uncorrupted, and confirmed before proceeding to consequential steps.',
    },
    {
      rule: 'REPLAY_VALID',
      meaning:
        'Stale or previously confirmed statements from old sessions cannot be replayed or reused without fresh consent.',
    },
  ];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-6 max-w-5xl mx-auto shadow-2xl">
      {/* Title */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-cyan-400" />
            Structured Workflow Intelligence (SWI) Governance Inspector
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Visualizing the mathematical and administrative integrity boundaries separating raw AI models from official public service decisions.
          </p>
        </div>
        <button
          onClick={onClose}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs cursor-pointer font-medium"
        >
          Back to Live Bridge
        </button>
      </div>

      {/* State Machine Visualization */}
      <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Formal Translation State Machine
          </span>
          <span className="text-xs font-mono text-cyan-400">
            Active System State: <strong className="underline">{currentState}</strong>
          </span>
        </div>

        {/* Main Linear Flow */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
          {states.map((st, i) => {
            const isActive = currentState === st.id;
            return (
              <div
                key={st.id}
                className={`p-3 rounded-lg border flex flex-col justify-between transition-all relative ${
                  isActive
                    ? 'bg-cyan-950/60 border-cyan-400 ring-2 ring-cyan-500/30 shadow-lg shadow-cyan-950'
                    : 'bg-slate-900/80 border-slate-850 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-500">
                      STEP 0{i + 1}
                    </span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                    )}
                  </div>
                  <h4
                    className={`text-xs font-bold mt-1 ${
                      isActive ? 'text-cyan-300' : 'text-slate-300'
                    }`}
                  >
                    {st.label}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {st.desc}
                  </p>
                </div>
                {i < states.length - 1 && (
                  <div className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-slate-600">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Branch / Failure States */}
        <div className="pt-2">
          <span className="text-[11px] font-medium text-slate-400 block mb-2">
            Terminal / Dispute Branches:
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {sideStates.map((st) => {
              const isActive = currentState === st.id;
              return (
                <div
                  key={st.id}
                  className={`p-3 rounded-lg border ${st.color} ${
                    isActive ? 'ring-2 ring-amber-400' : ''
                  }`}
                >
                  <h5 className="text-xs font-bold">{st.label}</h5>
                  <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                    {st.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SWI Core Principles Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          The 8 Fundamental SWI Boundary Principles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {principles.map((p, idx) => (
            <div
              key={idx}
              className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1 hover:border-slate-700 transition-colors"
            >
              <div className="text-xs font-bold text-cyan-400 font-mono flex items-center gap-2">
                <span>{p.rule}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {p.meaning}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
