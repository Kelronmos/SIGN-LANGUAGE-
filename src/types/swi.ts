/**
 * SWI Accessibility Bridge - Structured Workflow Intelligence Contracts
 * Explicit translation state machines, SWI permission gate constraints,
 * audit trails, and accessibility parameters.
 */

export type TranslationState =
  | 'CAPTURED'
  | 'PROCESSING'
  | 'CANDIDATE_GENERATED'
  | 'VALIDATED'
  | 'USER_CONFIRMED'
  | 'DISPUTED'
  | 'UNRESOLVED'
  | 'CANCELLED'
  | 'FAILED';

export type CameraStatus =
  | 'CAMERA_NOT_REQUESTED'
  | 'CAMERA_PERMISSION_PENDING'
  | 'CAMERA_READY'
  | 'CAMERA_DENIED'
  | 'CAMERA_UNAVAILABLE'
  | 'CAMERA_ERROR'
  | 'CAMERA_STOPPED';

export type MicStatus =
  | 'MIC_NOT_REQUESTED'
  | 'MIC_PERMISSION_PENDING'
  | 'MIC_READY'
  | 'MIC_MUTED'
  | 'MIC_DENIED'
  | 'MIC_UNAVAILABLE'
  | 'MIC_ERROR'
  | 'MIC_STOPPED';

export interface SignLanguageDescriptor {
  id: string;
  name: string;
  regionalContext: string;
  validationStatus: 'EXPERIMENTAL_PROTOTYPE' | 'PARTIALLY_EVALUATED' | 'RESEARCH_BASELINE';
  accuracyNote: string;
  isPrimaryForRegion: boolean;
}

export interface SpokenLanguageDescriptor {
  code: string;
  name: string;
  nativeName: string;
  ttsSupported: boolean;
  sttSupported: boolean;
}

export interface TranslationCandidate {
  candidateId: string;
  sessionId: string;
  timestamp: string;
  sourceModality: 'VIDEO_GESTURE' | 'TEXT_INPUT' | 'SPEECH_AUDIO';
  declaredSignLanguage: string;
  targetSpokenLanguage: string;
  proposedText: string;
  confidenceScore?: number; // Only displayed if produced by a calibrated model
  confidenceCategory: 'HIGH' | 'MEDIUM' | 'LOW' | 'UNCERTAIN';
  state: TranslationState;
  modelIdentifier: string;
  detectedFeatures: {
    handsTracked: boolean;
    facialExpressionIdentified?: string;
    motionSequenceLengthMs?: number;
    spatialAnchorFound?: boolean;
    negationSignDetected?: boolean;
  };
  uncertaintyReason?: string;
  userCorrectionText?: string;
  disputeReason?: string;
  confirmedAt?: string;
  validatedAt?: string;
}

export interface ConversationMessage {
  id: string;
  sessionId: string;
  timestamp: string;
  sender: 'DEAF_CITIZEN' | 'PUBLIC_SERVANT' | 'SYSTEM_ESCALATION' | 'HUMAN_INTERPRETER';
  originalModality: 'SIGN_LANGUAGE' | 'SPEECH' | 'TYPED_TEXT';
  candidateRef?: TranslationCandidate;
  verifiedText: string;
  isOfficiallyConfirmed: boolean;
  audioPlaybackUrl?: string;
}

export interface SwiGovernanceState {
  HIVE_HEADER_VALID: boolean;
  SWI_N_VALID: boolean;
  FLOW_BIND: boolean;
  RUNTIME_MATCH: boolean;
  HUMAN_AUTHORITY_BOUND: boolean;
  AUTHORIZATION_VALID: boolean;
  E_SUFFICIENT: boolean;
  REPLAY_VALID: boolean;
}

export interface ConsequentialActionRequest {
  id: string;
  sessionId: string;
  actionType:
    | 'OMANG_ID_REPLACEMENT'
    | 'POLICE_AFFIDAVIT_CERTIFICATION'
    | 'CLINICAL_INFORMED_CONSENT'
    | 'SOCIAL_GRANT_DISBURSEMENT'
    | 'COURT_TESTIMONY_RECORDING'
    | 'LAND_TRIBAL_ALLOCATION_APPLICATION';
  citizenName: string;
  nationalIdNumber?: string;
  description: string;
  linkedCandidateId?: string;
  requiresHumanInterpreter: boolean;
  requestedBy: 'PUBLIC_SERVANT' | 'CITIZEN';
  status: 'PENDING_EVALUATION' | 'AUTHORIZED_AND_EXECUTED' | 'DENIED_INSUFFICIENT_EVIDENCE' | 'DENIED_UNCONFIRMED_STATEMENT' | 'ESCALATED_TO_INTERPRETER';
  governanceEvaluation?: {
    permitted: boolean;
    denialReasons: string[];
    evidenceSufficiencyScore: number;
    swiRuleMatched: string;
    evaluatedAt: string;
  };
}

export interface AuditEvent {
  eventId: string;
  sessionId: string;
  timestamp: string;
  eventType:
    | 'SESSION_START'
    | 'SESSION_END'
    | 'CAMERA_STATE_CHANGE'
    | 'MIC_STATE_CHANGE'
    | 'FRAME_ANALYSIS_DISPATCHED'
    | 'CANDIDATE_GENERATED'
    | 'CANDIDATE_VALIDATED'
    | 'USER_CONFIRMED'
    | 'USER_DISPUTED'
    | 'USER_CORRECTED'
    | 'SPEECH_TRANSCRIBED'
    | 'TTS_SYNTHESIZED'
    | 'ACTION_GATE_EVALUATED'
    | 'INTERPRETER_ESCALATED'
    | 'TRANSCRIPT_EXPORTED';
  component: string;
  modelVersion?: string;
  fromState?: string;
  toState?: string;
  details: Record<string, unknown>;
  previousHash: string;
  hash: string;
}

export interface InterpreterEscalation {
  id: string;
  sessionId: string;
  timestamp: string;
  reason: 'UNRESOLVED_TRANSLATION' | 'HIGH_STAKES_DECISION' | 'CITIZEN_PREFERENCE' | 'DIALECT_VARIETY_UNSUPPORTED';
  urgency: 'ROUTINE' | 'ELEVATED' | 'CRITICAL';
  status: 'DISPATCH_REQUESTED' | 'INTERPRETER_ASSIGNED' | 'ACTIVE_RELAY' | 'COMPLETED';
  assignedInterpreter?: {
    name: string;
    accreditation: string;
    organization: string;
    channel: 'VIDEO_RELAY' | 'ON_SITE';
  };
}

export interface SystemDeclaration {
  project: string;
  applicationImplemented: 'YES';
  signLanguageModelValidated: 'NO';
  translationAccuracyEstablished: 'NO';
  endToEndTested: 'YES_MOCK_HARNESS';
  privacyReviewCompleted: 'IN_PROGRESS';
  deafUserValidationCompleted: 'NO';
  prototypeSeal: 'NOT_ESTABLISHED';
  productionAuthorized: 'NO';
  jurisdiction: 'Botswana (Republic of Botswana)';
  governingFramework: 'Structured Workflow Intelligence (SWI)';
}
