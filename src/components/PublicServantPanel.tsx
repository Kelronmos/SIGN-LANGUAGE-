import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Building2,
  UserCheck,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle,
  HelpCircle,
  Languages,
  Sliders,
} from 'lucide-react';
import { MicStatus, TranslationCandidate, TranslationState } from '../types/swi';
import { SUPPORTED_SPOKEN_LANGUAGES } from '../data/botswanaPublicService';

interface PublicServantPanelProps {
  micStatus: MicStatus;
  audioLevel: number;
  onStartMic: () => void;
  onStopMic: () => void;
  onToggleMuteMic: () => void;
  isListening: boolean;
  officerTranscript: string;
  onSendOfficerMessage: (text: string, language: string) => void;
  activeCitizenCandidate: TranslationCandidate | null;
  onReadCandidateAloud: (text: string, voice: string) => void;
  onStopSpeech: () => void;
  isSpeaking: boolean;
  onOpenActionGate: () => void;
  citizenVideoShared?: boolean;
  onToggleShareVideo?: () => void;
}

export const PublicServantPanel: React.FC<PublicServantPanelProps> = ({
  micStatus,
  audioLevel,
  onStartMic,
  onStopMic,
  onToggleMuteMic,
  isListening,
  officerTranscript,
  onSendOfficerMessage,
  activeCitizenCandidate,
  onReadCandidateAloud,
  onStopSpeech,
  isSpeaking,
  onOpenActionGate,
  citizenVideoShared = true,
  onToggleShareVideo,
}) => {
  const [typedMessage, setTypedMessage] = useState('');
  const [selectedLanguageCode, setSelectedLanguageCode] = useState('en');
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [departmentName, setDepartmentName] = useState(
    'Department of Civil & National Registration (Omang)'
  );
  const [officerName, setOfficerName] = useState('Senior Registry Officer (Gaborone Station)');

  const handleRequestClarification = () => {
    onSendOfficerMessage(
      'Could you please re-sign or clarify that statement? The translation was uncertain.',
      selectedLanguageCode
    );
  };

  const handleSend = () => {
    if (typedMessage.trim()) {
      onSendOfficerMessage(typedMessage.trim(), selectedLanguageCode);
      setTypedMessage('');
    }
  };

  const handleSendTranscript = () => {
    if (officerTranscript.trim()) {
      onSendOfficerMessage(officerTranscript.trim(), selectedLanguageCode);
    }
  };

  const isConfirmed = activeCitizenCandidate?.state === 'USER_CONFIRMED';

  const quickOfficerResponses = [
    {
      en: 'Dumelang. Please present your reference slip or old Omang card.',
      tn: 'Dumelang. Tsweetswee supa lokwalo lwa gago lwa sesupo kgotsa Omang wa kgale.',
    },
    {
      en: 'Your replacement request has been noted. We will now take your biometric photo.',
      tn: 'Kopo ya gago ya Omang e amogetswe. Re ya go go tsaya senepe le menwana.',
    },
    {
      en: 'Please review the statement on your screen and confirm if it is correct.',
      tn: 'Tsweetswee leba mafoko a a mo skrineng sa gago mme o netefatse fa a siame.',
    },
    {
      en: 'A certified Sign-Language interpreter has been summoned to assist with this legal procedure.',
      tn: 'Moranodi wa puo ya diatla yo o kanokilweng o biditswe go go thusa mo kgannyeng e.',
    },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
      {/* Panel Header */}
      <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-sky-400"></div>
          <h2 className="text-sm font-bold text-white tracking-wide">
            PUBLIC SERVANT PANEL (Hearing Officer)
          </h2>
        </div>
        <span className="text-[11px] font-mono text-sky-400 bg-sky-950/60 px-2 py-0.5 rounded border border-sky-800/50">
          DIRECTION B: Officer → Citizen
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
        {/* Officer Context / Department */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Building2 className="w-4 h-4 text-sky-400" />
              <span>Station Desk:</span>
            </div>
            <select
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded px-2 py-1 max-w-xs focus:outline-none"
            >
              <option value="Department of Civil & National Registration (Omang)">
                Civil & National Registration (Omang)
              </option>
              <option value="Botswana Police Service (Station Desk)">
                Botswana Police Service
              </option>
              <option value="Ministry of Health & Wellness (Clinic Triage)">
                Ministry of Health & Wellness
              </option>
              <option value="Department of Social Protection (Welfare)">
                Social Protection & Grants
              </option>
              <option value="Administration of Justice (Magistrates Court)">
                Administration of Justice / Court
              </option>
            </select>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
            <UserCheck className="w-3.5 h-3.5 text-slate-500" />
            <span>Presiding: {officerName}</span>
          </div>
        </div>

        {/* Incoming Citizen Sign Communication (Real-time display for officer) */}
        <div
          className={`p-4 rounded-xl border transition-all ${
            isConfirmed
              ? 'bg-emerald-950/20 border-emerald-500/50 shadow-md shadow-emerald-950/20'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>Citizen Communication Received</span>
              {isConfirmed ? (
                <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-700 font-bold">
                  CONFIRMED STATEMENT
                </span>
              ) : (
                <span className="text-[10px] bg-amber-950 text-amber-300 px-2 py-0.5 rounded border border-amber-700 font-semibold">
                  UNCONFIRMED AI CANDIDATE
                </span>
              )}
            </span>

            {/* Read Aloud TTS Controls */}
            {activeCitizenCandidate && (
              <div className="flex items-center gap-1.5">
                {isSpeaking ? (
                  <button
                    onClick={onStopSpeech}
                    className="px-2.5 py-1 bg-rose-900 hover:bg-rose-800 text-rose-200 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    Stop Voice
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      onReadCandidateAloud(
                        activeCitizenCandidate.proposedText,
                        selectedVoice
                      )
                    }
                    className="px-2.5 py-1 bg-sky-700 hover:bg-sky-600 text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer shadow"
                    title="Speak citizen statement using Gemini TTS or Web Speech"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Read Aloud
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Critical SWI Observation != Authority Warning */}
          {!isConfirmed && activeCitizenCandidate && (
            <div className="mb-3 p-2.5 bg-amber-950/40 border border-amber-800/60 rounded-lg text-xs text-amber-300/90 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">SWI Governance Notice (OBSERVATION ≠ AUTHORITY): </span>
                This translation candidate has not yet been confirmed by the Deaf citizen. You are legally required not to make consequential administrative decisions until the citizen confirms or a human interpreter verifies.
              </div>
            </div>
          )}

          {activeCitizenCandidate ? (
            <div className="space-y-2">
              <div className="text-base text-slate-100 font-medium bg-slate-900 p-3 rounded-lg border border-slate-800">
                "{activeCitizenCandidate.proposedText}"
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Modality: {activeCitizenCandidate.sourceModality}</span>
                <span>Dialect: {activeCitizenCandidate.declaredSignLanguage}</span>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center text-xs text-slate-500">
              Awaiting sign transmission from citizen camera...
            </div>
          )}
        </div>

        {/* Public Servant Speech-to-Text Controller */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Mic className="w-4 h-4 text-sky-400" />
              Speak to Citizen (Microphone Live Transcription)
            </span>
            <div className="flex items-center gap-2">
              <select
                value={selectedLanguageCode}
                onChange={(e) => setSelectedLanguageCode(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded px-2 py-1"
              >
                {SUPPORTED_SPOKEN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Microphone Activation & Audio Meter */}
          <div className="flex items-center gap-2">
            {micStatus === 'MIC_READY' ? (
              <button
                onClick={onStopMic}
                className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow"
              >
                <MicOff className="w-4 h-4" />
                Stop Microphone
              </button>
            ) : (
              <button
                onClick={onStartMic}
                className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow"
              >
                <Mic className="w-4 h-4" />
                Activate Microphone
              </button>
            )}

            {/* Live Audio Level Meter */}
            <div className="flex-1 bg-slate-900 h-8 rounded-lg border border-slate-800 px-3 flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-mono">Audio:</span>
              <div className="flex-1 bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="bg-sky-400 h-full transition-all duration-75"
                  style={{ width: `${Math.min(audioLevel * 1.5, 100)}%` }}
                ></div>
              </div>
              <span className="text-[10px] text-slate-400 font-mono w-6 text-right">
                {audioLevel}%
              </span>
            </div>
          </div>

          {/* Real-time transcribed speech box */}
          {officerTranscript && (
            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Transcribed Speech (Preview):</span>
                <button
                  onClick={handleSendTranscript}
                  className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer text-xs"
                >
                  Send to Citizen Screen →
                </button>
              </div>
              <p className="text-sm text-slate-100 font-medium italic">
                "{officerTranscript}"
              </p>
            </div>
          )}
        </div>

        {/* Typed Text Response (Universal fall-back for all public servants) */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <label className="text-xs font-semibold text-slate-300">
            Type Response to Citizen Screen:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={typedMessage}
              onChange={(e) => setTypedMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="e.g. Please provide your national ID number or reference..."
              className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 text-xs rounded-lg px-3 py-2.5 focus:outline-none focus:border-sky-500"
            />
            <button
              onClick={handleSend}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>

          {/* Quick Response Shortcuts */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-slate-400 font-medium">Quick Responses:</span>
            <div className="flex flex-wrap gap-1.5">
              {quickOfficerResponses.map((r, i) => (
                <button
                  key={i}
                  onClick={() =>
                    onSendOfficerMessage(
                      selectedLanguageCode === 'tn' ? r.tn : r.en,
                      selectedLanguageCode
                    )
                  }
                  className="text-left text-[11px] bg-slate-900 hover:bg-slate-800 text-slate-300 px-2.5 py-1.5 rounded border border-slate-800 hover:border-sky-500/40 cursor-pointer transition-colors truncate max-w-xs"
                  title={r.en}
                >
                  {selectedLanguageCode === 'tn' ? r.tn : r.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Consequential Action Button (SWI Permission Gate) */}
        <div className="mt-auto pt-2">
          <button
            onClick={onOpenActionGate}
            className="w-full py-3 bg-linear-to-r from-blue-700 via-indigo-700 to-sky-700 hover:from-blue-600 hover:to-sky-600 text-white rounded-xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-xl shadow-blue-950/60 border border-blue-400/30 cursor-pointer transition-all"
          >
            <FileSpreadsheet className="w-4 h-4 text-sky-200" />
            Initiate Official Administrative Action (SWI Gate)
          </button>
        </div>
      </div>
    </div>
  );
};
