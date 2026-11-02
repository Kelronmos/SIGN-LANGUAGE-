import React, { useState, useEffect, useRef } from 'react';
import {
  Video,
  VideoOff,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Edit3,
  AlertOctagon,
  Scan,
  ShieldCheck,
  Info,
  HelpCircle,
  Eye,
  HandMetal,
  Activity,
  Layers,
} from 'lucide-react';
import {
  CameraStatus,
  TranslationCandidate,
  TranslationState,
} from '../types/swi';
import { SUPPORTED_SIGN_LANGUAGES, COMMON_PHRASES } from '../data/botswanaPublicService';
import { landmarkTracker } from '../services/trackingService';
import { TrackingFrame } from '../types/tracking';

interface CitizenPanelProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraStatus: CameraStatus;
  selectedSignLanguageId: string;
  onSelectSignLanguage: (id: string) => void;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onSwitchCamera: () => void;
  onAnalyzeFrame: () => void;
  isAnalyzing: boolean;
  activeCandidate: TranslationCandidate | null;
  onConfirmCandidate: (candidateId: string) => void;
  onDisputeCandidate: (candidateId: string, reason: string) => void;
  onCorrectCandidate: (candidateId: string, correctedText: string) => void;
  onRequestInterpreter: () => void;
  onSimulatePhrase: (phraseId: string) => void;
}

export const CitizenPanel: React.FC<CitizenPanelProps> = ({
  videoRef,
  cameraStatus,
  selectedSignLanguageId,
  onSelectSignLanguage,
  onStartCamera,
  onStopCamera,
  onSwitchCamera,
  onAnalyzeFrame,
  isAnalyzing,
  activeCandidate,
  onConfirmCandidate,
  onDisputeCandidate,
  onCorrectCandidate,
  onRequestInterpreter,
  onSimulatePhrase,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [showQuickPhrases, setShowQuickPhrases] = useState(false);
  const [showLandmarkOverlay, setShowLandmarkOverlay] = useState(true);
  const [latestTrackingFrame, setLatestTrackingFrame] = useState<TrackingFrame | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Real-time Landmark Tracking & Overlay Loop
  useEffect(() => {
    let active = true;

    const runTrackingLoop = () => {
      if (!active) return;

      if (videoRef.current && canvasRef.current && cameraStatus === 'CAMERA_READY') {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (video.videoWidth > 0 && video.videoHeight > 0) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const frame = landmarkTracker.processFrame(video, performance.now());
            setLatestTrackingFrame(frame);

            if (showLandmarkOverlay) {
              landmarkTracker.renderOverlay(ctx, frame, canvas.width, canvas.height);
            }
          }
        }
      }

      animFrameIdRef.current = requestAnimationFrame(runTrackingLoop);
    };

    if (cameraStatus === 'CAMERA_READY') {
      runTrackingLoop();
    } else {
      setLatestTrackingFrame(null);
    }

    return () => {
      active = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [cameraStatus, showLandmarkOverlay, videoRef]);

  const selectedSignLanguage =
    SUPPORTED_SIGN_LANGUAGES.find((l) => l.id === selectedSignLanguageId) ||
    SUPPORTED_SIGN_LANGUAGES[0];

  const handleStartEdit = () => {
    if (activeCandidate) {
      setEditText(activeCandidate.proposedText);
      setIsEditing(true);
    }
  };

  const handleSaveEdit = () => {
    if (activeCandidate && editText.trim()) {
      onCorrectCandidate(activeCandidate.candidateId, editText.trim());
      setIsEditing(false);
    }
  };

  const getStateBadge = (state?: TranslationState) => {
    switch (state) {
      case 'USER_CONFIRMED':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950 text-emerald-300 border border-emerald-600/70 rounded-md text-xs font-bold tracking-wide">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            USER CONFIRMED (Authoritative)
          </span>
        );
      case 'VALIDATED':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-950 text-blue-300 border border-blue-600/70 rounded-md text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            VALIDATED (Awaiting Citizen Confirmation)
          </span>
        );
      case 'CANDIDATE_GENERATED':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950 text-amber-300 border border-amber-600/70 rounded-md text-xs font-semibold animate-pulse">
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            AI PROPOSED CANDIDATE
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-950 text-indigo-300 border border-indigo-600/70 rounded-md text-xs font-semibold animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
            PROCESSING GESTURE...
          </span>
        );
      case 'DISPUTED':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-950 text-rose-300 border border-rose-600/70 rounded-md text-xs font-semibold">
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
            DISPUTED BY CITIZEN
          </span>
        );
      case 'UNRESOLVED':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 text-slate-300 border border-slate-700 rounded-md text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
            UNRESOLVED / UNCLEAR SIGN
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 bg-slate-900 text-slate-400 border border-slate-800 rounded text-xs">
            READY FOR SIGNING
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
      {/* Panel Header */}
      <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400"></div>
          <h2 className="text-sm font-bold text-white tracking-wide">
            CITIZEN PANEL (Deaf / Hard-of-Hearing)
          </h2>
        </div>
        <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/50">
          DIRECTION A: Citizen → Officer
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
        {/* Language Selection & Notice */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <span>Sign Language Variety:</span>
            </label>
            <span className="text-[10px] text-amber-400 font-medium">
              Continuous BSL is Experimental
            </span>
          </div>
          <select
            value={selectedSignLanguageId}
            onChange={(e) => onSelectSignLanguage(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 text-slate-100 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
          >
            {SUPPORTED_SIGN_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.name} ({lang.regionalContext})
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400 leading-tight">
            {selectedSignLanguage.accuracyNote}
          </p>
        </div>

        {/* Live Camera Viewport */}
        <div className="relative aspect-4/3 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center shadow-inner group">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover transform scale-x-[-1] ${
              cameraStatus === 'CAMERA_READY' ? 'block' : 'hidden'
            }`}
          />

          {/* Real-time Face & Hand Landmark Overlay Canvas */}
          {cameraStatus === 'CAMERA_READY' && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none transform scale-x-[-1]"
            />
          )}

          {cameraStatus !== 'CAMERA_READY' && (
            <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-3">
              <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500">
                <VideoOff className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-300">
                  Camera is not active
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Under SWI privacy rules, your camera will only turn on after you explicitly press Start Camera.
                </p>
              </div>
              <button
                onClick={onStartCamera}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-cyan-950/50 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Video className="w-4 h-4" />
                Activate Camera
              </button>
            </div>
          )}

          {/* Camera overlay indicators */}
          {cameraStatus === 'CAMERA_READY' && (
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-black/70 backdrop-blur-md rounded-md text-[11px] font-mono text-emerald-400 border border-emerald-900/40">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                LIVE SIGN FEED + LANDMARKS
              </div>
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  onClick={() => setShowLandmarkOverlay(!showLandmarkOverlay)}
                  className={`px-2 py-1 rounded-md border text-xs font-mono cursor-pointer ${
                    showLandmarkOverlay
                      ? 'bg-cyan-950/80 text-cyan-300 border-cyan-700'
                      : 'bg-black/70 text-slate-400 border-slate-700'
                  }`}
                  title="Toggle 21-joint skeletal tracking overlay"
                >
                  <Layers className="w-3.5 h-3.5 inline mr-1" />
                  Skeletal {showLandmarkOverlay ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={onSwitchCamera}
                  className="p-1.5 bg-black/70 hover:bg-black/90 text-slate-200 rounded-md border border-slate-700 text-xs cursor-pointer"
                  title="Switch Front/Rear Camera"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onStopCamera}
                  className="px-2 py-1 bg-rose-900/80 hover:bg-rose-800 text-rose-200 rounded-md border border-rose-700/60 text-xs font-medium cursor-pointer"
                  title="Stop Camera Immediately"
                >
                  Stop
                </button>
              </div>
            </div>
          )}

          {/* Real-time Tracking Telemetry Footer Bar */}
          {cameraStatus === 'CAMERA_READY' && latestTrackingFrame && (
            <div className="absolute bottom-2 left-2.5 right-2.5 bg-black/75 backdrop-blur-md rounded-lg p-2 border border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-300 pointer-events-none">
              <div className="flex items-center gap-2">
                <span className="text-cyan-400 flex items-center gap-1">
                  <Activity className="w-3 h-3 text-cyan-400 animate-pulse" />
                  Hands: {latestTrackingFrame.rightHand ? 'R' : ''}
                  {latestTrackingFrame.leftHand ? '+L' : ''}
                  {!latestTrackingFrame.rightHand && !latestTrackingFrame.leftHand ? 'Searching' : ''}
                </span>
                <span className="text-slate-600">|</span>
                <span>
                  Face Yaw: {latestTrackingFrame.face ? Math.round(latestTrackingFrame.face.headOrientation.yaw) : 0}°
                </span>
              </div>

              {latestTrackingFrame.face?.nonManualMarkers.headShakeNegationDetected ? (
                <span className="text-rose-400 font-bold bg-rose-950/80 px-2 py-0.5 rounded border border-rose-700">
                  ⚠ NEGATION DETECTED
                </span>
              ) : (
                <span className="text-emerald-400">
                  Tracking: {latestTrackingFrame.trackingStatus}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Camera and Gesture Control Buttons */}
        <div className="flex items-center gap-2">
          {cameraStatus === 'CAMERA_READY' ? (
            <button
              onClick={onAnalyzeFrame}
              disabled={isAnalyzing}
              className="flex-1 py-2.5 bg-linear-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 active:from-cyan-700 active:to-blue-700 text-white rounded-lg text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/50 cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-200" />
                  Analyzing Sign Sequence...
                </>
              ) : (
                <>
                  <Scan className="w-4 h-4 text-cyan-200" />
                  Interpret Current Sign Gesture
                </>
              )}
            </button>
          ) : (
            <button
              onClick={onStartCamera}
              className="flex-1 py-2.5 bg-cyan-700 hover:bg-cyan-600 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Video className="w-4 h-4" />
              Turn On Camera
            </button>
          )}

          <button
            onClick={() => setShowQuickPhrases(!showQuickPhrases)}
            className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Simulate or pick standard public service inquiry signs"
          >
            <HandMetal className="w-4 h-4 text-amber-400" />
            Sample Signs
          </button>
        </div>

        {/* Quick Public Service Signs Dropdown/Grid */}
        {showQuickPhrases && (
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Common Botswana Public Service Inquiries:
              </span>
              <button
                onClick={() => setShowQuickPhrases(false)}
                className="text-slate-400 hover:text-slate-200 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto">
              {COMMON_PHRASES.map((phrase) => (
                <button
                  key={phrase.id}
                  onClick={() => {
                    onSimulatePhrase(phrase.id);
                    setShowQuickPhrases(false);
                  }}
                  className="text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-cyan-500/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-cyan-400 group-hover:text-cyan-300">
                      {phrase.department}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {phrase.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 mt-1 font-medium">
                    "{phrase.englishMeaning}"
                  </p>
                  <p className="text-[11px] text-slate-400 italic mt-0.5">
                    {phrase.setswanaMeaning}
                  </p>
                  <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                    <span className="text-amber-500/80">Sign:</span> {phrase.signDescription}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Translation Candidate Box */}
        <div className="border border-slate-700/80 bg-slate-950 rounded-xl p-4 space-y-3 shadow-lg">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Citizen Translation Candidate
            </span>
            {getStateBadge(activeCandidate?.state)}
          </div>

          {activeCandidate ? (
            <div className="space-y-3">
              {/* Proposed Text Area */}
              {isEditing ? (
                <div className="space-y-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-900 border border-cyan-500 text-slate-100 text-sm rounded-lg p-2.5 focus:outline-none"
                    placeholder="Type the exact message you intended to sign..."
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-semibold cursor-pointer"
                    >
                      Save Correction
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800">
                  <p className="text-base font-semibold text-white leading-relaxed">
                    "{activeCandidate.proposedText}"
                  </p>
                  {activeCandidate.userCorrectionText && (
                    <p className="text-xs text-cyan-400 mt-1.5 italic">
                      Corrected by citizen: "{activeCandidate.userCorrectionText}"
                    </p>
                  )}
                  {activeCandidate.uncertaintyReason && (
                    <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-400/90 bg-amber-950/40 p-2 rounded border border-amber-800/40">
                      <AlertOctagon className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                      <span>{activeCandidate.uncertaintyReason}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Detected Visual Features Telemetry */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 bg-slate-900/50 p-2.5 rounded-lg border border-slate-800/60 font-mono">
                <div>
                  <span className="text-slate-500">Hands Tracked: </span>
                  <span className={activeCandidate.detectedFeatures.handsTracked ? 'text-emerald-400' : 'text-rose-400'}>
                    {activeCandidate.detectedFeatures.handsTracked ? 'Detected' : 'Searching'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Negation: </span>
                  <span className={activeCandidate.detectedFeatures.negationSignDetected ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                    {activeCandidate.detectedFeatures.negationSignDetected ? 'NEGATION FOUND' : 'None'}
                  </span>
                </div>
                <div className="col-span-2 truncate">
                  <span className="text-slate-500">Expression: </span>
                  <span className="text-slate-300">
                    {activeCandidate.detectedFeatures.facialExpressionIdentified || 'Neutral'}
                  </span>
                </div>
              </div>

              {/* SWI Explicit Confirmation Controls */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onConfirmCandidate(activeCandidate.candidateId)}
                  disabled={activeCandidate.state === 'USER_CONFIRMED'}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer ${
                    activeCandidate.state === 'USER_CONFIRMED'
                      ? 'bg-emerald-800/50 text-emerald-300 border border-emerald-600/50 cursor-default'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/50'
                  }`}
                  title="Confirm that this text accurately represents what you signed"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {activeCandidate.state === 'USER_CONFIRMED'
                    ? 'Confirmed by You'
                    : 'Confirm My Words'}
                </button>

                <button
                  onClick={handleStartEdit}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                  title="Correct the text if AI interpreted incorrectly"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                  Correct
                </button>

                <button
                  onClick={() => setShowDisputeModal(true)}
                  className="py-2 px-3 bg-slate-800 hover:bg-rose-950/70 hover:text-rose-300 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                  title="Reject this translation candidate"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                  Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-slate-500 space-y-2">
              <Info className="w-6 h-6 mx-auto text-slate-600" />
              <p className="text-xs">No active sign language candidate captured yet.</p>
              <p className="text-[11px] text-slate-600">
                Sign in front of the camera and click "Interpret Current Sign Gesture", or select a sample inquiry.
              </p>
            </div>
          )}
        </div>

        {/* Interpreter Escalation Helper for Citizen */}
        <div className="mt-auto pt-2 flex items-center justify-between text-xs text-slate-400 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
          <span className="text-[11px] text-slate-400">
            Need an accredited human interpreter for complex matters?
          </span>
          <button
            onClick={onRequestInterpreter}
            className="text-cyan-400 hover:text-cyan-300 font-semibold underline text-xs cursor-pointer ml-2"
          >
            Escalate Now
          </button>
        </div>
      </div>

      {/* Reject/Dispute Reason Modal */}
      {showDisputeModal && activeCandidate && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              Reject Translation Candidate
            </h3>
            <p className="text-xs text-slate-300">
              Please state why this translation does not match your signs. Under SWI rules, this will be permanently logged in the audit trail.
            </p>
            <input
              type="text"
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="e.g. Missed my question marker, wrong department..."
              className="w-full bg-slate-950 border border-slate-700 text-slate-100 text-xs rounded-lg px-3 py-2.5 focus:outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowDisputeModal(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDisputeCandidate(
                    activeCandidate.candidateId,
                    disputeReason || 'Citizen rejected candidate interpretation'
                  );
                  setShowDisputeModal(false);
                  setDisputeReason('');
                }}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-xs font-semibold cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
