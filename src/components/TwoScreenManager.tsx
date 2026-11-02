import React, { useState } from 'react';
import {
  Monitor,
  MonitorCheck,
  ExternalLink,
  Layers,
  Copy,
  Check,
  Smartphone,
  Sparkles,
  Sliders,
  Type,
  SunMoon,
} from 'lucide-react';
import { ScreenRole, sessionSyncService } from '../services/sessionSyncService';

interface TwoScreenManagerProps {
  currentRole: ScreenRole;
  onRoleChange: (role: ScreenRole) => void;
  pairingCode: string;
  sessionId: string;
  fontScale: number;
  onFontScaleChange: (scale: number) => void;
  highContrast: boolean;
  onHighContrastToggle: () => void;
}

export const TwoScreenManager: React.FC<TwoScreenManagerProps> = ({
  currentRole,
  onRoleChange,
  pairingCode,
  sessionId,
  fontScale,
  onFontScaleChange,
  highContrast,
  onHighContrastToggle,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('pairing', pairingCode);
    url.searchParams.set('session', sessionId);
    navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePopOut = (role: 'CITIZEN_SCREEN' | 'OFFICER_SCREEN') => {
    sessionSyncService.openSecondScreenWindow(role);
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md">
      {/* Role Selection Tabs */}
      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
        <button
          onClick={() => onRoleChange('SPLIT_VIEW')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
            currentRole === 'SPLIT_VIEW'
              ? 'bg-cyan-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Single-screen development mode (Split layout)"
        >
          <Layers className="w-3.5 h-3.5" />
          Split Developer View
        </button>

        <button
          onClick={() => onRoleChange('CITIZEN_SCREEN')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
            currentRole === 'CITIZEN_SCREEN'
              ? 'bg-cyan-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Dedicated Screen A for Deaf Citizen"
        >
          <Monitor className="w-3.5 h-3.5 text-cyan-300" />
          Screen A (Citizen)
        </button>

        <button
          onClick={() => onRoleChange('OFFICER_SCREEN')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
            currentRole === 'OFFICER_SCREEN'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Dedicated Screen B for Hearing Public Servant"
        >
          <MonitorCheck className="w-3.5 h-3.5 text-sky-300" />
          Screen B (Officer)
        </button>
      </div>

      {/* Pop Out Secondary Monitors */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-slate-400 hidden sm:inline">
          Dual Physical Displays:
        </span>
        <button
          onClick={() => handlePopOut('CITIZEN_SCREEN')}
          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-md border border-slate-700 flex items-center gap-1 text-[11px] font-medium cursor-pointer"
          title="Open Screen A (Citizen) in a separate browser window for a secondary display"
        >
          <ExternalLink className="w-3 h-3 text-cyan-400" />
          Pop Out Screen A
        </button>

        <button
          onClick={() => handlePopOut('OFFICER_SCREEN')}
          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-md border border-slate-700 flex items-center gap-1 text-[11px] font-medium cursor-pointer"
          title="Open Screen B (Officer) in a separate browser window for a secondary display"
        >
          <ExternalLink className="w-3 h-3 text-sky-400" />
          Pop Out Screen B
        </button>
      </div>

      {/* Session Pairing Code & Accessibility Preferences */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800 font-mono text-[11px]">
          <span className="text-slate-500">Pairing Code:</span>
          <span className="text-cyan-400 font-bold tracking-wider">{pairingCode}</span>
          <button
            onClick={handleCopyLink}
            className="text-slate-400 hover:text-slate-200 ml-1 cursor-pointer"
            title="Copy pairing link"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Accessibility settings */}
        <div className="flex items-center gap-1">
          <button
            onClick={onHighContrastToggle}
            className={`p-1.5 rounded-md border text-xs cursor-pointer ${
              highContrast
                ? 'bg-amber-400 text-black border-amber-300 font-bold'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
            title="Toggle High Contrast Mode"
          >
            <SunMoon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onFontScaleChange(fontScale === 1.0 ? 1.25 : fontScale === 1.25 ? 1.5 : 1.0)}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md border border-slate-700 text-[11px] font-mono cursor-pointer"
            title="Cycle Text Scaling (100% / 125% / 150%)"
          >
            {fontScale * 100}%
          </button>
        </div>
      </div>
    </div>
  );
};
