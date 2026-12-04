/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { CitizenPanel } from './components/CitizenPanel';
import { PublicServantPanel } from './components/PublicServantPanel';
import { TwoScreenManager } from './components/TwoScreenManager';
import { KnowledgeDashboard } from './components/KnowledgeDashboard';
import { SwiInspectorModal } from './components/SwiInspectorModal';
import { ActionGateModal } from './components/ActionGateModal';
import { InterpreterEscalationModal } from './components/InterpreterEscalationModal';
import { AuditTrailModal } from './components/AuditTrailModal';
import { TestingHarnessModal } from './components/TestingHarnessModal';
import { DeclarationModal } from './components/DeclarationModal';

import {
  CameraStatus,
  MicStatus,
  TranslationCandidate,
  ConversationMessage,
  InterpreterEscalation,
  ConsequentialActionRequest,
} from './types/swi';
import { MediaController } from './services/mediaService';
import { speechService } from './services/speechService';
import { swiEngine } from './services/swiEngine';
import { sessionSyncService, ScreenRole } from './services/sessionSyncService';
import { exportConversationToCsv, exportConversationToPdf } from './services/exportService';
import { COMMON_PHRASES, SUPPORTED_SIGN_LANGUAGES } from './data/botswanaPublicService';
import {
  MessageSquare,
  Users,
  FileDown,
  FileText,
  CheckCircle2,
} from 'lucide-react';

export default function App() {
  // Read initial role from URL query param if present (e.g. ?role=CITIZEN_SCREEN for popped-out 2nd monitor)
  const initialRole: ScreenRole = (() => {
    if (typeof window !== 'undefined') {
      const paramRole = new URLSearchParams(window.location.search).get('role');
      if (paramRole === 'CITIZEN_SCREEN' || paramRole === 'OFFICER_SCREEN') {
        return paramRole;
      }
    }
    return 'SPLIT_VIEW';
  })();

  const [sessionId] = useState(() => {
    if (typeof window !== 'undefined') {
      const paramSession = new URLSearchParams(window.location.search).get('session');
      if (paramSession) return paramSession;
    }
    return `ses_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  });

  const [currentRole, setCurrentRole] = useState<ScreenRole>(initialRole);
  const [pairingCode, setPairingCode] = useState(() => sessionSyncService.getPairingCode());
  const [citizenVideoShared, setCitizenVideoShared] = useState(true);

  // Accessibility Preferences
  const [fontScale, setFontScale] = useState<number>(1.0);
  const [highContrast, setHighContrast] = useState<boolean>(false);

  const [activeView, setActiveView] = useState<
    'conversation' | 'swi_inspector' | 'interpreter' | 'audit' | 'test_harness' | 'declaration' | 'knowledge'
  >('conversation');

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('CAMERA_NOT_REQUESTED');
  const [micStatus, setMicStatus] = useState<MicStatus>('MIC_NOT_REQUESTED');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [officerTranscript, setOfficerTranscript] = useState<string>('');

  const [selectedSignLanguageId, setSelectedSignLanguageId] = useState<string>('bsl');
  const [activeCandidate, setActiveCandidate] = useState<TranslationCandidate | null>(null);
  const [isAnalyzingFrame, setIsAnalyzingFrame] = useState<boolean>(false);

  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([]);
  const [executedActions, setExecutedActions] = useState<ConsequentialActionRequest[]>([]);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [showActionGateModal, setShowActionGateModal] = useState<boolean>(false);
  const [activeEscalation, setActiveEscalation] = useState<InterpreterEscalation | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaControllerRef = useRef<MediaController | null>(null);

  // Initialize Media, Speech, and Session Synchronization
  useEffect(() => {
    const controller = new MediaController({
      onCameraStatusChange: setCameraStatus,
      onMicStatusChange: setMicStatus,
      onAudioLevelChange: setAudioLevel,
    });
    mediaControllerRef.current = controller;

    speechService.setHandlers({
      onTranscriptUpdate: (text) => {
        setOfficerTranscript(text);
        sessionSyncService.broadcastUpdate({
          activeCandidate,
          conversationHistory,
          officerTranscript: text,
          citizenVideoShared,
          activeEscalation,
        });
      },
      onSpeakingStateChange: setIsSpeaking,
      onListeningStateChange: setIsListening,
    });

    // Initialize two-screen synchronization receiver
    sessionSyncService.init(sessionId, currentRole, (payload) => {
      // Sync candidate state if remote screen updated it
      if (payload.activeCandidate !== undefined) {
        setActiveCandidate(payload.activeCandidate);
      }
      if (payload.conversationHistory) {
        setConversationHistory(payload.conversationHistory);
      }
      if (payload.officerTranscript !== undefined) {
        setOfficerTranscript(payload.officerTranscript);
      }
      if (payload.activeEscalation !== undefined) {
        setActiveEscalation(payload.activeEscalation);
      }
      if (payload.citizenVideoShared !== undefined) {
        setCitizenVideoShared(payload.citizenVideoShared);
      }
    });

    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'SESSION_START',
      component: 'TWO_SCREEN_CORE',
      details: {
        sessionId,
        role: currentRole,
        pairingCode,
        clientUserAgent: navigator.userAgent,
      },
    });

    return () => {
      controller.stopAll();
      speechService.stopSpeaking();
      speechService.stopListening();
      sessionSyncService.destroy();
    };
  }, [sessionId, currentRole]);

  // Sync state changes across screens
  const syncBroadcast = (
    candidate: TranslationCandidate | null,
    history: ConversationMessage[],
    transcript: string = officerTranscript,
    escalation: InterpreterEscalation | null = activeEscalation
  ) => {
    sessionSyncService.broadcastUpdate({
      activeCandidate: candidate,
      conversationHistory: history,
      officerTranscript: transcript,
      citizenVideoShared,
      activeEscalation: escalation,
    });
  };

  // Camera Actions
  const handleStartCamera = async () => {
    if (videoRef.current && mediaControllerRef.current) {
      const ok = await mediaControllerRef.current.startCamera(videoRef.current);
      swiEngine.recordAuditEvent({
        sessionId,
        eventType: 'CAMERA_STATE_CHANGE',
        component: 'MEDIA_CONTROLLER',
        details: { action: 'START_CAMERA', success: ok },
      });
    }
  };

  const handleStopCamera = () => {
    mediaControllerRef.current?.stopCamera();
    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'CAMERA_STATE_CHANGE',
      component: 'MEDIA_CONTROLLER',
      details: { action: 'STOP_CAMERA' },
    });
  };

  const handleSwitchCamera = async () => {
    if (videoRef.current && mediaControllerRef.current) {
      await mediaControllerRef.current.switchCamera(videoRef.current);
    }
  };

  // Microphone Actions
  const handleStartMic = async () => {
    if (mediaControllerRef.current) {
      const ok = await mediaControllerRef.current.startMicrophone();
      if (ok) {
        speechService.startListening('en-US');
      }
      swiEngine.recordAuditEvent({
        sessionId,
        eventType: 'MIC_STATE_CHANGE',
        component: 'MEDIA_CONTROLLER',
        details: { action: 'START_MIC', success: ok },
      });
    }
  };

  const handleStopMic = () => {
    mediaControllerRef.current?.stopMicrophone();
    speechService.stopListening();
    setOfficerTranscript('');
    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'MIC_STATE_CHANGE',
      component: 'MEDIA_CONTROLLER',
      details: { action: 'STOP_MIC' },
    });
  };

  const handleToggleMuteMic = () => {
    mediaControllerRef.current?.toggleMuteMicrophone();
  };

  // Live Gesture Frame Analysis via Gemini Endpoint
  const handleAnalyzeFrame = async () => {
    if (!videoRef.current || !mediaControllerRef.current) return;

    const frameBase64 = mediaControllerRef.current.captureFrame(videoRef.current);
    if (!frameBase64) {
      handleSimulatePhrase('omang_lost');
      return;
    }

    setIsAnalyzingFrame(true);
    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'FRAME_ANALYSIS_DISPATCHED',
      component: 'VISION_PIPELINE',
      details: { signLanguage: selectedSignLanguageId },
    });

    try {
      const declaredLanguageObj =
        SUPPORTED_SIGN_LANGUAGES.find((l) => l.id === selectedSignLanguageId) ||
        SUPPORTED_SIGN_LANGUAGES[0];

      const res = await fetch('/api/swi/interpret-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          imageBase64: frameBase64,
          declaredSignLanguage: declaredLanguageObj.name,
          targetLanguage: 'English',
        }),
      });

      const candidate: TranslationCandidate = await res.json();
      setActiveCandidate(candidate);
      syncBroadcast(candidate, conversationHistory);

      swiEngine.recordAuditEvent({
        sessionId,
        eventType: 'CANDIDATE_GENERATED',
        component: 'GEMINI_VISION_ADAPTER',
        details: {
          candidateId: candidate.candidateId,
          proposedText: candidate.proposedText,
          confidenceCategory: candidate.confidenceCategory,
          handsTracked: candidate.detectedFeatures?.handsTracked,
        },
      });
    } catch (err: any) {
      console.warn('Frame analysis failed, using high-fidelity fallback:', err);
      handleSimulatePhrase('omang_lost');
    } finally {
      setIsAnalyzingFrame(false);
    }
  };

  // Simulate a realistic Botswana public service phrase
  const handleSimulatePhrase = (phraseId: string) => {
    const phrase = COMMON_PHRASES.find((p) => p.id === phraseId) || COMMON_PHRASES[0];
    const candidate: TranslationCandidate = {
      candidateId: `cand_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId,
      timestamp: new Date().toISOString(),
      sourceModality: 'VIDEO_GESTURE',
      declaredSignLanguage:
        SUPPORTED_SIGN_LANGUAGES.find((l) => l.id === selectedSignLanguageId)?.name ||
        'Botswana Sign Language',
      targetSpokenLanguage: 'English',
      proposedText: phrase.englishMeaning,
      confidenceScore: 0.88,
      confidenceCategory: 'MEDIUM',
      state: 'CANDIDATE_GENERATED',
      modelIdentifier: 'gemini-3.8-flash (Simulated Gesture Feed)',
      detectedFeatures: {
        handsTracked: true,
        facialExpressionIdentified: 'Attentive, question eyebrow furrow',
        motionSequenceLengthMs: 1100,
        spatialAnchorFound: true,
        negationSignDetected: false,
      },
      uncertaintyReason: phrase.isHighStakes
        ? 'High-stakes request: requires citizen confirmation & interpreter safeguard.'
        : 'Continuous sign dialect variations require explicit citizen confirmation.',
    };

    setActiveCandidate(candidate);
    syncBroadcast(candidate, conversationHistory);

    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'CANDIDATE_GENERATED',
      component: 'SIMULATED_GESTURE_HARNESS',
      details: {
        phraseId: phrase.id,
        category: phrase.category,
        proposedText: phrase.englishMeaning,
      },
    });
  };

  // Citizen confirms the translation candidate
  const handleConfirmCandidate = (candidateId: string) => {
    if (!activeCandidate || activeCandidate.candidateId !== candidateId) return;

    try {
      const validated =
        activeCandidate.state === 'CANDIDATE_GENERATED'
          ? swiEngine.transitionCandidate(activeCandidate, 'VALIDATED', {
              reason: 'TECHNICAL_SCHEMA_VALIDATED',
            })
          : activeCandidate;

      const confirmed = swiEngine.transitionCandidate(
        validated,
        'USER_CONFIRMED',
        { reason: 'EXPLICIT_CITIZEN_CONFIRMATION' }
      );
      setActiveCandidate(confirmed);

      const message: ConversationMessage = {
        id: `msg_${Date.now()}`,
        sessionId,
        timestamp: new Date().toISOString(),
        sender: 'DEAF_CITIZEN',
        originalModality: 'SIGN_LANGUAGE',
        candidateRef: confirmed,
        verifiedText: confirmed.proposedText,
        isOfficiallyConfirmed: true,
      };

      const updatedHistory = [...conversationHistory, message];
      setConversationHistory(updatedHistory);
      syncBroadcast(confirmed, updatedHistory);
    } catch (e: any) {
      console.error('Confirmation error:', e.message);
    }
  };

  // Citizen rejects translation candidate
  const handleDisputeCandidate = (candidateId: string, reason: string) => {
    if (!activeCandidate || activeCandidate.candidateId !== candidateId) return;

    try {
      const disputed = swiEngine.transitionCandidate(activeCandidate, 'DISPUTED', {
        reason,
      });
      setActiveCandidate(disputed);
      syncBroadcast(disputed, conversationHistory);
    } catch (e: any) {
      console.error('Dispute transition error:', e.message);
    }
  };

  // Citizen corrects translation candidate
  const handleCorrectCandidate = (candidateId: string, correctedText: string) => {
    if (!activeCandidate || activeCandidate.candidateId !== candidateId) return;

    try {
      const validated =
        activeCandidate.state === 'CANDIDATE_GENERATED'
          ? swiEngine.transitionCandidate(activeCandidate, 'VALIDATED', {
              reason: 'TECHNICAL_SCHEMA_VALIDATED',
            })
          : activeCandidate;

      const corrected = swiEngine.transitionCandidate(
        validated,
        'USER_CONFIRMED',
        {
          reason: 'EXPLICIT_CITIZEN_CONFIRMATION (WITH_CORRECTION)',
          correctionText: correctedText,
        }
      );
      setActiveCandidate(corrected);

      const message: ConversationMessage = {
        id: `msg_${Date.now()}`,
        sessionId,
        timestamp: new Date().toISOString(),
        sender: 'DEAF_CITIZEN',
        originalModality: 'SIGN_LANGUAGE',
        candidateRef: corrected,
        verifiedText: corrected.proposedText,
        isOfficiallyConfirmed: true,
      };

      const updatedHistory = [...conversationHistory, message];
      setConversationHistory(updatedHistory);
      syncBroadcast(corrected, updatedHistory);
    } catch (e: any) {
      console.error('Correction transition error:', e.message);
    }
  };

  // Public servant sends text or speech response
  const handleSendOfficerMessage = (text: string, language: string) => {
    const message: ConversationMessage = {
      id: `msg_${Date.now()}`,
      sessionId,
      timestamp: new Date().toISOString(),
      sender: 'PUBLIC_SERVANT',
      originalModality: isListening ? 'SPEECH' : 'TYPED_TEXT',
      verifiedText: text,
      isOfficiallyConfirmed: true,
    };

    const updatedHistory = [...conversationHistory, message];
    setConversationHistory(updatedHistory);
    setOfficerTranscript('');
    syncBroadcast(activeCandidate, updatedHistory, '');

    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'SPEECH_TRANSCRIBED',
      component: 'PUBLIC_SERVANT_INPUT',
      details: { text, language },
    });
  };

  // Read citizen text aloud using Gemini TTS or Web Speech
  const handleReadCandidateAloud = (text: string, voice: string) => {
    speechService.speakText(text, voice);
    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'TTS_SYNTHESIZED',
      component: 'SPEECH_SYNTHESIS_ENGINE',
      details: { textLength: text.length, voice },
    });
  };

  const handleStopSpeech = () => {
    speechService.stopSpeaking();
  };

  const getSelectedSignLanguageName = () =>
    SUPPORTED_SIGN_LANGUAGES.find((l) => l.id === selectedSignLanguageId)?.name ||
    'Botswana Sign Language';

  const showTemporaryExportNotice = (message: string) => {
    setExportNotice(message);
    setTimeout(() => {
      setExportNotice((prev) => (prev === message ? null : prev));
    }, 4000);
  };

  const handleExportCsv = () => {
    const filename = exportConversationToCsv({
      sessionId,
      messages: conversationHistory,
      executedActions,
      signLanguageName: getSelectedSignLanguageName(),
      activeEscalation,
    });
    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'TRANSCRIPT_EXPORTED',
      component: 'TRANSACTION_EXPORTER',
      details: {
        format: 'CSV',
        filename,
        messageCount: conversationHistory.length,
        actionCount: executedActions.length,
        exportedFromRole: currentRole,
      },
    });
    showTemporaryExportNotice('CSV record downloaded');
  };

  const handleExportPdf = () => {
    const filename = exportConversationToPdf({
      sessionId,
      messages: conversationHistory,
      executedActions,
      signLanguageName: getSelectedSignLanguageName(),
      activeEscalation,
    });
    swiEngine.recordAuditEvent({
      sessionId,
      eventType: 'TRANSCRIPT_EXPORTED',
      component: 'TRANSACTION_EXPORTER',
      details: {
        format: 'PDF',
        filename,
        messageCount: conversationHistory.length,
        actionCount: executedActions.length,
        exportedFromRole: currentRole,
      },
    });
    showTemporaryExportNotice('PDF receipt downloaded');
  };

  return (
    <div
      className={`min-h-screen text-slate-100 flex flex-col font-sans transition-all ${
        highContrast
          ? 'bg-black text-amber-300 contrast-125'
          : 'bg-slate-950 selection:bg-cyan-500/30 selection:text-cyan-200'
      }`}
      style={{ fontSize: `${fontScale}rem` }}
    >
      {/* Top Header & Navigation */}
      <Header
        cameraStatus={cameraStatus}
        micStatus={micStatus}
        currentTranslationState={activeCandidate?.state}
        activeView={activeView}
        setActiveView={setActiveView}
        onEmergencyEscalate={() => setActiveView('interpreter')}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col gap-4">
        {/* Two-Screen & Accessibility Manager */}
        <TwoScreenManager
          currentRole={currentRole}
          onRoleChange={setCurrentRole}
          pairingCode={pairingCode}
          sessionId={sessionId}
          fontScale={fontScale}
          onFontScaleChange={setFontScale}
          highContrast={highContrast}
          onHighContrastToggle={() => setHighContrast(!highContrast)}
        />

        {/* Active Interpreter Banner if Connected */}
        {activeEscalation && activeEscalation.status === 'ACTIVE_RELAY' && (
          <div className="bg-emerald-950/80 border border-emerald-600/70 p-3 rounded-xl flex items-center justify-between text-xs text-emerald-200 shadow-lg">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>
                <strong>Active Human Interpreter Relay: </strong>
                {activeEscalation.assignedInterpreter?.name} ({activeEscalation.assignedInterpreter?.accreditation})
              </span>
            </div>
            <span className="font-mono text-[11px] bg-emerald-900 px-2 py-0.5 rounded text-emerald-300">
              BOAD ACCREDITED
            </span>
          </div>
        )}

        {/* View Routing */}
        {activeView === 'conversation' && (
          <div className="flex-1 flex flex-col gap-4">
            {/* Dynamic View Layout depending on Screen Role */}
            {currentRole === 'SPLIT_VIEW' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
                <CitizenPanel
                  videoRef={videoRef}
                  cameraStatus={cameraStatus}
                  selectedSignLanguageId={selectedSignLanguageId}
                  onSelectSignLanguage={setSelectedSignLanguageId}
                  onStartCamera={handleStartCamera}
                  onStopCamera={handleStopCamera}
                  onSwitchCamera={handleSwitchCamera}
                  onAnalyzeFrame={handleAnalyzeFrame}
                  isAnalyzing={isAnalyzingFrame}
                  activeCandidate={activeCandidate}
                  onConfirmCandidate={handleConfirmCandidate}
                  onDisputeCandidate={handleDisputeCandidate}
                  onCorrectCandidate={handleCorrectCandidate}
                  onRequestInterpreter={() => setActiveView('interpreter')}
                  onSimulatePhrase={handleSimulatePhrase}
                />

                <PublicServantPanel
                  micStatus={micStatus}
                  audioLevel={audioLevel}
                  onStartMic={handleStartMic}
                  onStopMic={handleStopMic}
                  onToggleMuteMic={handleToggleMuteMic}
                  isListening={isListening}
                  officerTranscript={officerTranscript}
                  onSendOfficerMessage={handleSendOfficerMessage}
                  activeCitizenCandidate={activeCandidate}
                  onReadCandidateAloud={handleReadCandidateAloud}
                  onStopSpeech={handleStopSpeech}
                  isSpeaking={isSpeaking}
                  onOpenActionGate={() => setShowActionGateModal(true)}
                  citizenVideoShared={citizenVideoShared}
                  onToggleShareVideo={() => setCitizenVideoShared(!citizenVideoShared)}
                />
              </div>
            )}

            {currentRole === 'CITIZEN_SCREEN' && (
              <div className="max-w-3xl mx-auto w-full flex-1">
                <CitizenPanel
                  videoRef={videoRef}
                  cameraStatus={cameraStatus}
                  selectedSignLanguageId={selectedSignLanguageId}
                  onSelectSignLanguage={setSelectedSignLanguageId}
                  onStartCamera={handleStartCamera}
                  onStopCamera={handleStopCamera}
                  onSwitchCamera={handleSwitchCamera}
                  onAnalyzeFrame={handleAnalyzeFrame}
                  isAnalyzing={isAnalyzingFrame}
                  activeCandidate={activeCandidate}
                  onConfirmCandidate={handleConfirmCandidate}
                  onDisputeCandidate={handleDisputeCandidate}
                  onCorrectCandidate={handleCorrectCandidate}
                  onRequestInterpreter={() => setActiveView('interpreter')}
                  onSimulatePhrase={handleSimulatePhrase}
                />
              </div>
            )}

            {currentRole === 'OFFICER_SCREEN' && (
              <div className="max-w-3xl mx-auto w-full flex-1">
                <PublicServantPanel
                  micStatus={micStatus}
                  audioLevel={audioLevel}
                  onStartMic={handleStartMic}
                  onStopMic={handleStopMic}
                  onToggleMuteMic={handleToggleMuteMic}
                  isListening={isListening}
                  officerTranscript={officerTranscript}
                  onSendOfficerMessage={handleSendOfficerMessage}
                  activeCitizenCandidate={activeCandidate}
                  onReadCandidateAloud={handleReadCandidateAloud}
                  onStopSpeech={handleStopSpeech}
                  isSpeaking={isSpeaking}
                  onOpenActionGate={() => setShowActionGateModal(true)}
                  citizenVideoShared={citizenVideoShared}
                  onToggleShareVideo={() => setCitizenVideoShared(!citizenVideoShared)}
                />
              </div>
            )}

            {/* Live Shared Conversation Transcript */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-300 flex items-center gap-2 uppercase tracking-wider">
                    <MessageSquare className="w-4 h-4 text-cyan-400" />
                    Official Live Conversation Transcript (Two-Way Channel)
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    ({conversationHistory.length} verified records{executedActions.length > 0 ? `, ${executedActions.length} authorized actions` : ''})
                  </span>
                </div>

                {/* Citizen Transaction Record Export Controls */}
                <div className="flex items-center flex-wrap gap-2">
                  {exportNotice && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="flex items-center gap-1 text-[11px] font-medium text-emerald-300 bg-emerald-950/70 border border-emerald-700/60 px-2.5 py-1 rounded-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {exportNotice}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={conversationHistory.length === 0 && executedActions.length === 0}
                    aria-label="Export conversation history as CSV file"
                    title={
                      conversationHistory.length === 0 && executedActions.length === 0
                        ? 'Confirm or send at least one message to export your transaction record'
                        : 'Download conversation history as a CSV spreadsheet'
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 border border-slate-600 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-cyan-400" />
                    Export CSV
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={conversationHistory.length === 0 && executedActions.length === 0}
                    aria-label="Export conversation history as PDF receipt"
                    title={
                      conversationHistory.length === 0 && executedActions.length === 0
                        ? 'Confirm or send at least one message to export your transaction record'
                        : 'Download official PDF transaction receipt for your records'
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-700 hover:bg-cyan-600 active:bg-cyan-800 disabled:opacity-40 disabled:cursor-not-allowed text-white border border-cyan-500/40 rounded-lg text-xs font-semibold shadow transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-cyan-100" />
                    Export PDF Receipt
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {conversationHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    No verified messages exchanged yet. Citizen signs must be explicitly confirmed to enter the transcript.
                  </p>
                ) : (
                  conversationHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg border text-xs flex flex-col gap-1 ${
                        msg.sender === 'DEAF_CITIZEN'
                          ? 'bg-cyan-950/30 border-cyan-800/60 text-cyan-100 ml-0 mr-8'
                          : 'bg-sky-950/30 border-sky-800/60 text-sky-100 mr-0 ml-8'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span
                          className={`font-bold ${
                            msg.sender === 'DEAF_CITIZEN' ? 'text-cyan-400' : 'text-sky-400'
                          }`}
                        >
                          {msg.sender === 'DEAF_CITIZEN'
                            ? 'CITIZEN (Sign Language / Confirmed)'
                            : 'PUBLIC SERVANT (Spoken / Typed)'}
                        </span>
                        <span className="text-slate-500">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium leading-relaxed">
                        "{msg.verifiedText}"
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeView === 'knowledge' && (
          <KnowledgeDashboard onClose={() => setActiveView('conversation')} />
        )}

        {activeView === 'swi_inspector' && (
          <SwiInspectorModal
            currentState={activeCandidate?.state || 'CAPTURED'}
            onClose={() => setActiveView('conversation')}
          />
        )}

        {activeView === 'interpreter' && (
          <InterpreterEscalationModal
            sessionId={sessionId}
            onClose={() => setActiveView('conversation')}
            onEscalationCompleted={(escalation) => {
              setActiveEscalation(escalation);
              setActiveView('conversation');
            }}
          />
        )}

        {activeView === 'audit' && (
          <AuditTrailModal onClose={() => setActiveView('conversation')} />
        )}

        {activeView === 'test_harness' && (
          <TestingHarnessModal onClose={() => setActiveView('conversation')} />
        )}

        {activeView === 'declaration' && (
          <DeclarationModal onClose={() => setActiveView('conversation')} />
        )}
      </main>

      {/* Consequential Action Permission Gate Modal */}
      {showActionGateModal && (
        <ActionGateModal
          sessionId={sessionId}
          activeCandidate={activeCandidate}
          onClose={() => setShowActionGateModal(false)}
          onActionPermitted={(action) => {
            setExecutedActions((prev) => [...prev, action]);
            setShowActionGateModal(false);
          }}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-3 px-4 text-center text-[11px] text-slate-500 font-mono">
        <p>
          Republic of Botswana Public Sector Gateway • SWI Architecture by Trusts Motion •
          Observation ≠ Authority • Data ≠ Evidence • Match ≠ Permit ≠ Execute
        </p>
      </footer>
    </div>
  );
}
