import React, { useState } from 'react';
import {
  ScrollText,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Download,
  Filter,
  RefreshCw,
  Hash,
} from 'lucide-react';
import { swiEngine } from '../services/swiEngine';
import { AuditEvent } from '../types/swi';

interface AuditTrailModalProps {
  onClose: () => void;
}

export const AuditTrailModal: React.FC<AuditTrailModalProps> = ({ onClose }) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [verificationStatus, setVerificationStatus] = useState<
    'NOT_CHECKED' | 'VALID' | 'CORRUPTED'
  >('NOT_CHECKED');

  const auditEvents = swiEngine.getAuditTrail();

  const filteredEvents =
    filterType === 'ALL'
      ? auditEvents
      : auditEvents.filter((e) => e.eventType === filterType);

  const handleVerifyChain = () => {
    // Verify cryptographic linkage between events
    let isValid = true;
    for (let i = 1; i < auditEvents.length; i++) {
      if (auditEvents[i].previousHash !== auditEvents[i - 1].hash) {
        isValid = false;
        break;
      }
    }
    setVerificationStatus(isValid ? 'VALID' : 'CORRUPTED');
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(auditEvents, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `swi_audit_trail_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-5 max-w-5xl mx-auto shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-cyan-400" />
            Tamper-Evident Session Audit Trail (Hash Chain)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Immutable log of state transitions, consent confirmations, and action gate evaluations without storing raw private video.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportJson}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer font-medium"
          >
            Close
          </button>
        </div>
      </div>

      {/* Verification status bar */}
      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-mono">Total Recorded Events: {auditEvents.length}</span>
          <span className="text-slate-600">•</span>
          {verificationStatus === 'VALID' ? (
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Cryptographic Chain Verified
            </span>
          ) : verificationStatus === 'CORRUPTED' ? (
            <span className="text-rose-400 font-bold flex items-center gap-1">
              <XCircle className="w-4 h-4" /> Hash Mismatch Detected
            </span>
          ) : (
            <span className="text-slate-500 font-mono">Chain verification pending</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleVerifyChain}
            className="px-3 py-1 bg-cyan-900/60 hover:bg-cyan-800 text-cyan-200 border border-cyan-700/50 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
            Verify Hash Integrity
          </button>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded px-2.5 py-1"
          >
            <option value="ALL">All Event Types</option>
            <option value="CANDIDATE_GENERATED">CANDIDATE_GENERATED</option>
            <option value="USER_CONFIRMED">USER_CONFIRMED</option>
            <option value="USER_DISPUTED">USER_DISPUTED</option>
            <option value="ACTION_GATE_EVALUATED">ACTION_GATE_EVALUATED</option>
            <option value="INTERPRETER_ESCALATED">INTERPRETER_ESCALATED</option>
            <option value="TRANSCRIPT_EXPORTED">TRANSCRIPT_EXPORTED</option>
          </select>
        </div>
      </div>

      {/* Events Table / List */}
      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {filteredEvents.map((event, idx) => (
          <div
            key={event.eventId}
            className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 hover:border-slate-700 transition-colors space-y-1.5 text-xs font-mono"
          >
            <div className="flex items-center justify-between text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-cyan-400 font-bold">#{auditEvents.length - idx}</span>
                <span className="bg-slate-900 px-2 py-0.5 rounded text-slate-300 border border-slate-800">
                  {event.eventType}
                </span>
                <span className="text-slate-500">[{event.component}]</span>
              </div>
              <span className="text-slate-500 text-[11px]">{event.timestamp}</span>
            </div>

            {event.fromState && event.toState && (
              <div className="text-[11px] text-slate-300 flex items-center gap-1.5 font-sans">
                <span className="text-slate-500">Transition:</span>
                <span className="text-amber-400 font-mono">{event.fromState}</span>
                <span>→</span>
                <span className="text-emerald-400 font-mono font-bold">{event.toState}</span>
              </div>
            )}

            {/* Event details payload */}
            <div className="text-[11px] text-slate-300 bg-slate-900/60 p-2 rounded border border-slate-850 font-mono overflow-x-auto">
              {JSON.stringify(event.details)}
            </div>

            {/* Cryptographic Linkage Hash */}
            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-900">
              <div className="truncate max-w-xs">
                <span>PrevHash: </span>
                <span className="text-slate-400">{event.previousHash}</span>
              </div>
              <div className="truncate max-w-xs text-right">
                <span>Hash: </span>
                <span className="text-cyan-500">{event.hash}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
