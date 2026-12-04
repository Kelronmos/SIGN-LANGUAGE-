import React, { useState } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  ShieldCheck,
  Building,
  UserCheck,
  FileText,
  Clock,
} from 'lucide-react';
import {
  ConsequentialActionRequest,
  TranslationCandidate,
  SwiGovernanceState,
} from '../types/swi';
import { swiEngine } from '../services/swiEngine';
import { useAuth } from '../context/AuthContext';

interface ActionGateModalProps {
  sessionId: string;
  activeCandidate: TranslationCandidate | null;
  onClose: () => void;
  onActionPermitted: (action: ConsequentialActionRequest) => void;
}

export const ActionGateModal: React.FC<ActionGateModalProps> = ({
  sessionId,
  activeCandidate,
  onClose,
  onActionPermitted,
}) => {
  const [actionType, setActionType] = useState<ConsequentialActionRequest['actionType']>(
    'OMANG_ID_REPLACEMENT'
  );
  const [citizenName, setCitizenName] = useState('Kagiso Moloi (Citizen)');
  const [omangNumber, setOmangNumber] = useState('348219012');
  const { user, token } = useAuth();
  const [officerAuthorized, setOfficerAuthorized] = useState(true);
  const [officerPin, setOfficerPin] = useState('BW-GOV-9041');
  const [evaluationResult, setEvaluationResult] = useState<{
    permitted: boolean;
    governanceState: SwiGovernanceState;
    denialReasons: string[];
    swiRuleMatched: string;
    evidenceSufficiencyScore: number;
  } | null>(null);

  const handleEvaluateGate = async () => {
    const isHighStakes =
      actionType === 'POLICE_AFFIDAVIT_CERTIFICATION' ||
      actionType === 'COURT_TESTIMONY_RECORDING' ||
      actionType === 'CLINICAL_INFORMED_CONSENT';

    const request: ConsequentialActionRequest = {
      id: `act_${Date.now()}`,
      sessionId,
      actionType,
      citizenName,
      nationalIdNumber: omangNumber,
      description: `Official administrative submission: ${actionType}`,
      linkedCandidateId: activeCandidate?.candidateId,
      requiresHumanInterpreter: isHighStakes,
      requestedBy: 'PUBLIC_SERVANT',
      status: 'PENDING_EVALUATION',
    };

    const result = swiEngine.evaluateActionGate(
      request,
      activeCandidate || undefined,
      officerAuthorized
    );

    setEvaluationResult(result);

    if (result.permitted) {
      const permittedAction: ConsequentialActionRequest = {
        ...request,
        status: 'AUTHORIZED_AND_EXECUTED',
        governanceEvaluation: {
          permitted: true,
          denialReasons: [],
          evidenceSufficiencyScore: result.evidenceSufficiencyScore,
          swiRuleMatched: result.swiRuleMatched,
          evaluatedAt: new Date().toISOString(),
        },
      };

      // Persist to Cloud SQL via backend endpoint
      try {
        await fetch('/api/swi/consequential-actions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            id: permittedAction.id,
            sessionId: permittedAction.sessionId,
            actionType: permittedAction.actionType,
            targetEntity: permittedAction.nationalIdNumber,
            permitted: true,
            status: permittedAction.status,
            governanceState: permittedAction.governanceEvaluation,
            executedBy: user?.email || officerPin || 'PUBLIC_SERVANT',
          }),
        });
      } catch (err) {
        console.warn('Failed to persist consequential action to backend Cloud SQL:', err);
      }

      onActionPermitted(permittedAction);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                SWI Consequential Action Permission Gate
              </h2>
              <p className="text-[11px] text-slate-400">
                Formula: Permit(a) iff C(a) ∈ Constraints(L, G, S, H) ∧ E_SUFFICIENT
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Action Form */}
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Select Public Service Consequential Action:
            </label>
            <select
              value={actionType}
              onChange={(e) => {
                setActionType(e.target.value as ConsequentialActionRequest['actionType']);
                setEvaluationResult(null);
              }}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
            >
              <option value="OMANG_ID_REPLACEMENT">
                Omang National ID Replacement (Civil Registration)
              </option>
              <option value="POLICE_AFFIDAVIT_CERTIFICATION">
                Certified Sworn Police Affidavit (Botswana Police Service)
              </option>
              <option value="CLINICAL_INFORMED_CONSENT">
                Clinical Informed Consent (Health / Surgical Procedure)
              </option>
              <option value="SOCIAL_GRANT_DISBURSEMENT">
                Social Welfare / Disability Grant Application (Social Protection)
              </option>
              <option value="LAND_TRIBAL_ALLOCATION_APPLICATION">
                Tribal Land Board Allocation Claim
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Citizen Full Name:</label>
              <input
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg p-2"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Omang / ID Number:</label>
              <input
                type="text"
                value={omangNumber}
                onChange={(e) => setOmangNumber(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-lg p-2"
              />
            </div>
          </div>

          {/* Linked Citizen Statement Inspection */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
            <span className="text-slate-400 font-medium block">
              Underlying Citizen Evidence Statement:
            </span>
            {activeCandidate ? (
              <div className="flex items-start justify-between gap-3">
                <p className="text-slate-200 font-semibold italic">
                  "{activeCandidate.proposedText}"
                </p>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase shrink-0 ${
                    activeCandidate.state === 'USER_CONFIRMED'
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                      : 'bg-amber-950 text-amber-300 border border-amber-600'
                  }`}
                >
                  {activeCandidate.state}
                </span>
              </div>
            ) : (
              <p className="text-rose-400">
                No statement active in current session. Evidence cannot be verified.
              </p>
            )}
          </div>

          {/* Officer Authority Signing */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-slate-300 font-semibold flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-sky-400" />
                Presiding Public Servant Authorization:
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={officerAuthorized}
                  onChange={(e) => setOfficerAuthorized(e.target.checked)}
                  className="rounded text-sky-500 focus:ring-0"
                />
                <span className="text-slate-300">Public Servant Sign-off</span>
              </label>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
              <span>Station Credential ID:</span>
              <input
                type="text"
                value={officerPin}
                onChange={(e) => setOfficerPin(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-slate-200 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Evaluation Breakdown Result */}
        {evaluationResult && (
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              evaluationResult.permitted
                ? 'bg-emerald-950/40 border-emerald-500/60'
                : 'bg-rose-950/40 border-rose-500/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                {evaluationResult.permitted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400" />
                )}
                <span
                  className={
                    evaluationResult.permitted ? 'text-emerald-300' : 'text-rose-300'
                  }
                >
                  GATE DECISION: {evaluationResult.permitted ? 'PERMIT (AUTHORIZED)' : 'DENIED (BLOCKED)'}
                </span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Score: {evaluationResult.evidenceSufficiencyScore}/100
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-snug">
              {evaluationResult.swiRuleMatched}
            </p>

            {/* Condition Check Grid */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-1">
              <div className="flex items-center gap-1.5">
                {evaluationResult.governanceState.HUMAN_AUTHORITY_BOUND ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                )}
                <span>HUMAN_AUTHORITY_BOUND</span>
              </div>
              <div className="flex items-center gap-1.5">
                {evaluationResult.governanceState.E_SUFFICIENT ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                )}
                <span>E_SUFFICIENT</span>
              </div>
              <div className="flex items-center gap-1.5">
                {evaluationResult.governanceState.FLOW_BIND ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                )}
                <span>FLOW_BIND</span>
              </div>
              <div className="flex items-center gap-1.5">
                {evaluationResult.governanceState.REPLAY_VALID ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                )}
                <span>REPLAY_VALID</span>
              </div>
            </div>

            {/* Denial Reasons List */}
            {evaluationResult.denialReasons.length > 0 && (
              <div className="pt-2 border-t border-rose-800/40 space-y-1">
                <span className="text-[11px] font-semibold text-rose-300 block">
                  Enforced Boundary Violations:
                </span>
                {evaluationResult.denialReasons.map((reason, idx) => (
                  <p key={idx} className="text-[11px] text-rose-200/90 leading-tight">
                    • {reason}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handleEvaluateGate}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold tracking-wide shadow-lg shadow-blue-950/50 cursor-pointer"
          >
            Evaluate Permission Gate
          </button>
        </div>
      </div>
    </div>
  );
};
