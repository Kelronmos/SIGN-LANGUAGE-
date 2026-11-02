import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  FileText,
  Building,
  HeartHandshake,
  Table,
  Filter,
} from 'lucide-react';

interface DimensionReport {
  dimension: string;
  implementationStatus: 'IMPLEMENTED' | 'IN_PROGRESS' | 'NOT_STARTED' | 'NOT_SUPPORTED';
  testStatus: 'TESTED' | 'NOT_VALIDATED' | 'BLOCKED';
  evidence: string;
  limitations: string;
  remainingWork: string;
}

const REQUIRED_24_DIMENSIONS: DimensionReport[] = [
  {
    dimension: 'TWO_SCREEN_UI',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Screen A (Deaf Citizen) and Screen B (Public Servant) separate displays with dual-window popout support',
    limitations: 'Browser popup blockers may require user permission on secondary displays',
    remainingWork: 'Native dual-monitor multi-window drag snapping',
  },
  {
    dimension: 'SESSION_SYNCHRONIZATION',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'BroadcastChannel local sync + backend REST/SSE session sync endpoint with pairing codes',
    limitations: 'Two physical devices require network route to backend server',
    remainingWork: 'WebRTC data channel for direct P2P mesh pairing',
  },
  {
    dimension: 'CAMERA_ACCESS',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'getUserMedia explicit activation, camera switching, zero-leak track termination on stop',
    limitations: 'Requires secure HTTPS context on remote domains',
    remainingWork: 'Multi-camera angle calibration',
  },
  {
    dimension: 'MICROPHONE_ACCESS',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Real-time Web Audio API audio level analyzer and independent mic mute/stop',
    limitations: 'Acoustic background noise in crowded public service halls',
    remainingWork: 'Hardware beamforming microphone array optimization',
  },
  {
    dimension: 'FACE_TRACKING',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Real-time face bounding box, head yaw/pitch, and non-manual grammatical marker tracking',
    limitations: 'Observations only; not biometric identification or emotion verification',
    remainingWork: 'Full 468-point 3D face mesh refinement',
  },
  {
    dimension: 'HAND_TRACKING',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Left and Right hand tracking with handedness estimate and hands-crossing detection',
    limitations: 'Rapid signing hand occlusions require temporal smoothing',
    remainingWork: 'Dual-camera stereoscopic depth estimation',
  },
  {
    dimension: 'FINGER_LANDMARK_TRACKING',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: '21 skeletal joint landmarks per hand rendered in real time at 30-60 FPS on canvas',
    limitations: 'Finger landmarks are geometric observations, NOT semantic sign meanings',
    remainingWork: 'Integration with custom offline MediaPipe WASM bundles',
  },
  {
    dimension: 'SIGN_LANGUAGE_RECOGNITION',
    implementationStatus: 'IN_PROGRESS',
    testStatus: 'NOT_VALIDATED',
    evidence: 'Gemini 3.8 Flash multimodal frame analysis adapter with structured SWI prompt schema',
    limitations: 'Continuous Botswana Sign Language recognition is an active research area; isolated signs != full grammar',
    remainingWork: 'Certified dataset collection with Botswana Deaf community members',
  },
  {
    dimension: 'SPEECH_TO_TEXT',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Web Speech API + Gemini speech transcription endpoint supporting English & Setswana',
    limitations: 'Accented spoken Setswana requires high microphone fidelity',
    remainingWork: 'Fine-tuned Setswana acoustic model for rural dialects',
  },
  {
    dimension: 'TEXT_TO_SPEECH',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Gemini 3.8 Flash Lite TTS (Kore voice) with browser SpeechSynthesis fallback',
    limitations: 'Setswana device-native voice availability varies by OS',
    remainingWork: 'Native Setswana voice model generation',
  },
  {
    dimension: 'PDF_INGESTION',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'PDF upload, text extraction, page-level provenance, and prompt-injection scanning',
    limitations: 'Scanned image-only PDFs require server-side OCR pipeline',
    remainingWork: 'Embedded table coordinate geometry parsing',
  },
  {
    dimension: 'AUDIO_INGESTION',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Audio upload validation (mp3/wav), transcription preview, and timestamped segments',
    limitations: 'File size bounded to 25MB for prototype uploads',
    remainingWork: 'Multi-speaker diarization',
  },
  {
    dimension: 'VIDEO_INGESTION',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Video format validation, sign annotation schema (gloss, timestamps, translation, consent)',
    limitations: 'Uploaded videos are for reference indexing, NOT automatic model training',
    remainingWork: 'Automated temporal keyframe extraction',
  },
  {
    dimension: 'KNOWLEDGE_RETRIEVAL',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Provenance-grounded search returning filename, page number, timestamp, and source attribution',
    limitations: 'Search provides reference context; does not retrain generative AI',
    remainingWork: 'Hybrid dense semantic embedding retrieval',
  },
  {
    dimension: 'KNOWLEDGE_APPROVAL',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Administrative review dashboard with Approve/Reject/Revoke and SWI category isolation',
    limitations: 'Unreviewed documents are strictly excluded from live assistance',
    remainingWork: 'Multi-officer quorum approval workflow',
  },
  {
    dimension: 'SWI_RUNTIME_INTEGRATION',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Explicit state machine (CAPTURED -> VALIDATED -> USER_CONFIRMED) & hash-chained audit log',
    limitations: 'Application adapter implementation; pending formal kernel seal',
    remainingWork: 'Hardware enclave cryptographic attestation',
  },
  {
    dimension: 'AUTHORIZATION_GATE',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Permit(a) iff C(a) ∈ Constraints(L,G,S,H) with statutory safeguards for high-stakes actions',
    limitations: 'Requires authorized public servant login and citizen confirmed statement',
    remainingWork: 'Integration with Botswana Government PKI card readers',
  },
  {
    dimension: 'PRIVACY_REVIEW',
    implementationStatus: 'IN_PROGRESS',
    testStatus: 'TESTED',
    evidence: 'Volatile in-memory video processing, zero raw media logging, explicit permission triggers',
    limitations: 'Third-party cloud AI processing conditions documented in privacy notice',
    remainingWork: 'Statutory Data Protection Act (Botswana) certification',
  },
  {
    dimension: 'SECURITY_TESTING',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'Prompt injection scanner, replay attack defenses, unconfirmed statement blocks',
    limitations: 'Evolving adversarial prompt injection techniques require continuous updates',
    remainingWork: 'Formal penetration testing by independent security firm',
  },
  {
    dimension: 'ACCESSIBILITY_TESTING',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'TESTED',
    evidence: 'High-contrast toggle, font scaling (100%-150%), keyboard navigable, non-speech rejection',
    limitations: 'Requires formal usability sessions with Deaf Batswana users',
    remainingWork: 'Braille display tactile output bridge',
  },
  {
    dimension: 'ANDROID_BUILD',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'NOT_VALIDATED',
    evidence: 'Responsive mobile viewport, touch target sizing, camera permission handling in WebView',
    limitations: 'Requires packaging via Android Studio / TWA wrapper for Play Store distribution',
    remainingWork: 'Native Kotlin foreground camera service packaging',
  },
  {
    dimension: 'WINDOWS_BUILD',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'NOT_VALIDATED',
    evidence: 'Modern browser packaging, multi-window monitor support, Windows Speech API compatibility',
    limitations: 'Desktop packaging via Tauri or Electron pending',
    remainingWork: 'MSIX signed installer package',
  },
  {
    dimension: 'LINUX_BUILD',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'NOT_VALIDATED',
    evidence: 'Standard Web & Node.js backend execution on Ubuntu / Debian / Fedora',
    limitations: 'Wayland screen capture permission prompts vary across Linux distros',
    remainingWork: 'Flatpak / AppImage binary generation',
  },
  {
    dimension: 'MACOS_BUILD',
    implementationStatus: 'IMPLEMENTED',
    testStatus: 'NOT_VALIDATED',
    evidence: 'Safari & Chrome WebRTC media APIs with camera usage description compliance',
    limitations: 'Apple Developer ID code signing required for standalone .dmg',
    remainingWork: 'Native macOS universal binary build',
  },
];

export const DeclarationModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [filter, setFilter] = useState<string>('ALL');

  const filtered =
    filter === 'ALL'
      ? REQUIRED_24_DIMENSIONS
      : REQUIRED_24_DIMENSIONS.filter(
          (d) => d.implementationStatus === filter || d.testStatus === filter
        );

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-6 space-y-6 max-w-6xl mx-auto shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            24-Dimension Architectural Status & Limitations Declaration
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Section 18 Required Architectural Report Matrix • Republic of Botswana Public Sector Prototype
          </p>
        </div>
        <button
          onClick={onClose}
          className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer font-medium"
        >
          Close
        </button>
      </div>

      {/* Filter and stats bar */}
      <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-400 font-mono">
            Total Evaluated Dimensions: <strong>24 / 24</strong>
          </span>
          <span className="text-slate-600">•</span>
          <span className="text-emerald-400 font-bold">
            Implemented: {REQUIRED_24_DIMENSIONS.filter((d) => d.implementationStatus === 'IMPLEMENTED').length}
          </span>
          <span className="text-slate-600">•</span>
          <span className="text-amber-400 font-bold">
            Research/In Progress: {REQUIRED_24_DIMENSIONS.filter((d) => d.implementationStatus === 'IN_PROGRESS').length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">Filter:</span>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2.5 py-1 text-xs"
          >
            <option value="ALL">Show All 24 Dimensions</option>
            <option value="IMPLEMENTED">Status: IMPLEMENTED</option>
            <option value="IN_PROGRESS">Status: IN_PROGRESS</option>
            <option value="TESTED">Test Status: TESTED</option>
            <option value="NOT_VALIDATED">Test Status: NOT_VALIDATED</option>
          </select>
        </div>
      </div>

      {/* Comprehensive 24-Dimension Table */}
      <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto max-h-[520px] overflow-y-auto">
        <table className="w-full text-xs text-left min-w-[800px]">
          <thead className="text-[11px] text-slate-400 bg-slate-900 uppercase font-mono sticky top-0 z-10 shadow">
            <tr>
              <th className="px-3.5 py-2.5">Dimension</th>
              <th className="px-3.5 py-2.5">Implementation</th>
              <th className="px-3.5 py-2.5">Test Status</th>
              <th className="px-3.5 py-2.5">Evidence Basis</th>
              <th className="px-3.5 py-2.5">Technical Limitations</th>
              <th className="px-3.5 py-2.5">Remaining Work</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-850 font-sans">
            {filtered.map((d, i) => (
              <tr key={i} className="hover:bg-slate-900/40 transition-colors">
                <td className="px-3.5 py-2.5 font-mono font-bold text-slate-200 text-[11px]">
                  {d.dimension}
                </td>
                <td className="px-3.5 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      d.implementationStatus === 'IMPLEMENTED'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                        : d.implementationStatus === 'IN_PROGRESS'
                        ? 'bg-amber-950 text-amber-300 border border-amber-700'
                        : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {d.implementationStatus}
                  </span>
                </td>
                <td className="px-3.5 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      d.testStatus === 'TESTED'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                        : 'bg-rose-950 text-rose-300 border border-rose-700'
                    }`}
                  >
                    {d.testStatus}
                  </span>
                </td>
                <td className="px-3.5 py-2.5 text-slate-300 text-[11px] leading-snug">
                  {d.evidence}
                </td>
                <td className="px-3.5 py-2.5 text-amber-300/90 text-[11px] leading-snug">
                  {d.limitations}
                </td>
                <td className="px-3.5 py-2.5 text-slate-400 text-[11px] leading-snug">
                  {d.remainingWork}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ethical and Legal Invariant Notice */}
      <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
        <h4 className="font-bold text-amber-400 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" />
          Production Authorization Disclosure: Republic of Botswana
        </h4>
        <p className="text-slate-300 leading-relaxed">
          <span className="font-bold font-mono text-rose-400">PRODUCTION_AUTHORIZED = NO. </span>
          The system must NOT be deployed as the sole mode of communication for high-impact government procedures (such as police statements, court testimony, clinical surgery consent, or passport citizenship adjudications) until local sign-language accuracy is established with Botswana Deaf community organizations (such as BOAD) and independent legal reviews are certified.
        </p>
      </div>
    </div>
  );
};
