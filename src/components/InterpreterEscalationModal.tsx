import React, { useState } from 'react';
import {
  Users,
  Video,
  Building,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  PhoneCall,
} from 'lucide-react';
import { InterpreterEscalation } from '../types/swi';
import { swiEngine } from '../services/swiEngine';

interface InterpreterEscalationModalProps {
  sessionId: string;
  onClose: () => void;
  onEscalationCompleted: (escalation: InterpreterEscalation) => void;
}

export const InterpreterEscalationModal: React.FC<InterpreterEscalationModalProps> = ({
  sessionId,
  onClose,
  onEscalationCompleted,
}) => {
  const [reason, setReason] = useState<InterpreterEscalation['reason']>('CITIZEN_PREFERENCE');
  const [urgency, setUrgency] = useState<InterpreterEscalation['urgency']>('ELEVATED');
  const [channel, setChannel] = useState<'VIDEO_RELAY' | 'ON_SITE'>('VIDEO_RELAY');
  const [status, setStatus] = useState<'IDLE' | 'DISPATCHING' | 'CONNECTED'>('IDLE');
  const [assignedInterpreter, setAssignedInterpreter] = useState<any>(null);

  const handleDispatch = () => {
    setStatus('DISPATCHING');

    setTimeout(() => {
      const interpreter = {
        name: 'Mpho Khama',
        accreditation: 'Botswana Association of the Deaf (BOAD) - Level 4 Certified',
        organization: 'National Disability Relay Service (Gaborone Central Registry)',
        channel,
      };

      const escalation: InterpreterEscalation = {
        id: `esc_${Date.now()}`,
        sessionId,
        timestamp: new Date().toISOString(),
        reason,
        urgency,
        status: 'ACTIVE_RELAY',
        assignedInterpreter: interpreter,
      };

      setAssignedInterpreter(interpreter);
      setStatus('CONNECTED');

      swiEngine.recordAuditEvent({
        sessionId,
        eventType: 'INTERPRETER_ESCALATED',
        component: 'HUMAN_RELAY_DISPATCH',
        details: {
          escalationId: escalation.id,
          reason,
          urgency,
          interpreterName: interpreter.name,
          accreditation: interpreter.accreditation,
        },
      });

      onEscalationCompleted(escalation);
    }, 1200);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-6 max-w-2xl mx-auto shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-wide">
              Certified Human Sign-Language Interpreter Escalation
            </h2>
            <p className="text-xs text-slate-400">
              Botswana Association of the Deaf (BOAD) & Ministry of State President Relay
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer"
        >
          Close
        </button>
      </div>

      {status === 'CONNECTED' ? (
        <div className="p-5 bg-emerald-950/40 border border-emerald-500/50 rounded-xl space-y-4">
          <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            Accredited Interpreter Connected via Video Relay!
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950 p-4 rounded-lg border border-slate-800">
            <div>
              <span className="text-slate-500 block">Interpreter Name:</span>
              <span className="text-slate-100 font-semibold">{assignedInterpreter.name}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Accreditation:</span>
              <span className="text-emerald-400 font-mono">{assignedInterpreter.accreditation}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500 block">Organization:</span>
              <span className="text-slate-200">{assignedInterpreter.organization}</span>
            </div>
          </div>

          <div className="p-3 bg-slate-900 rounded-lg text-xs text-slate-300 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Under SWI guidelines, official sworn statements, legal depositions, and medical consent may now proceed under the certified human interpreter’s legal attestation.
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold cursor-pointer"
          >
            Return to Active Conversation
          </button>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Escalation Reason:
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg p-2.5"
            >
              <option value="CITIZEN_PREFERENCE">
                Citizen preference for certified human interpreter
              </option>
              <option value="HIGH_STAKES_DECISION">
                High-stakes official action (Police sworn statement, medical consent, court)
              </option>
              <option value="UNRESOLVED_TRANSLATION">
                AI translation was disputed or marked unresolved
              </option>
              <option value="DIALECT_VARIETY_UNSUPPORTED">
                Local Botswana Sign Language variety not recognized by current model
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Priority Urgency:</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg p-2"
              >
                <option value="ROUTINE">Routine Service (10 min)</option>
                <option value="ELEVATED">Elevated Priority (Immediate dispatch)</option>
                <option value="CRITICAL">Emergency / Legal Rights (Urgent priority)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Relay Channel:</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg p-2"
              >
                <option value="VIDEO_RELAY">Encrypted Video Relay Service</option>
                <option value="ON_SITE">Dispatch On-Site Interpreter to Station</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-amber-950/30 border border-amber-800/40 rounded-xl text-amber-300/90 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>Statutory Protection:</strong> The Government of Botswana recognizes the right of Deaf persons to qualified sign-language interpretation in public institutions. Automated AI translation must never be forced upon a citizen.
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleDispatch}
              disabled={status === 'DISPATCHING'}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold shadow-lg shadow-rose-950/50 cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {status === 'DISPATCHING' ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  Dispatching Relay Interpreter...
                </>
              ) : (
                <>
                  <PhoneCall className="w-4 h-4" />
                  Dispatch Certified Interpreter
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
