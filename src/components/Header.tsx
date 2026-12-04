import {
  ShieldAlert,
  Video,
  Mic,
  Activity,
  FileCheck2,
  Users,
  ScrollText,
  AlertTriangle,
  FlaskConical,
  Sparkles,
  BookOpen,
  LogIn,
  LogOut,
  UserCheck,
} from 'lucide-react';
import { CameraStatus, MicStatus, TranslationState } from '../types/swi';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  cameraStatus: CameraStatus;
  micStatus: MicStatus;
  currentTranslationState?: TranslationState;
  activeView: 'conversation' | 'swi_inspector' | 'interpreter' | 'audit' | 'test_harness' | 'declaration' | 'knowledge';
  setActiveView: (view: 'conversation' | 'swi_inspector' | 'interpreter' | 'audit' | 'test_harness' | 'declaration' | 'knowledge') => void;
  onEmergencyEscalate: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  cameraStatus,
  micStatus,
  currentTranslationState,
  activeView,
  setActiveView,
  onEmergencyEscalate,
}) => {
  const getCameraBadge = () => {
    switch (cameraStatus) {
      case 'CAMERA_READY':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/80 text-emerald-400 border border-emerald-700/60 rounded-md text-xs font-medium"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>Camera Active</span>;
      case 'CAMERA_PERMISSION_PENDING':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/80 text-amber-400 border border-amber-700/60 rounded-md text-xs font-medium">Camera Requesting...</span>;
      case 'CAMERA_DENIED':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-950/80 text-rose-400 border border-rose-700/60 rounded-md text-xs font-medium">Camera Denied</span>;
      default:
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 text-slate-400 border border-slate-700 rounded-md text-xs font-medium"><Video className="w-3.5 h-3.5 text-slate-500" />Camera Standby</span>;
    }
  };

  const getMicBadge = () => {
    switch (micStatus) {
      case 'MIC_READY':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-sky-950/80 text-sky-400 border border-sky-700/60 rounded-md text-xs font-medium"><span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>Mic Active</span>;
      case 'MIC_MUTED':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/80 text-amber-400 border border-amber-700/60 rounded-md text-xs font-medium">Mic Muted</span>;
      case 'MIC_DENIED':
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-950/80 text-rose-400 border border-rose-700/60 rounded-md text-xs font-medium">Mic Denied</span>;
      default:
        return <span className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 text-slate-400 border border-slate-700 rounded-md text-xs font-medium"><Mic className="w-3.5 h-3.5 text-slate-500" />Mic Standby</span>;
    }
  };

  const { user, signIn, signOutUser, loading } = useAuth();

  return (
    <header className="border-b border-slate-800 bg-slate-950/95 backdrop-blur-md sticky top-0 z-40 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand and jurisdiction badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-linear-to-br from-cyan-600 to-blue-700 flex items-center justify-center shadow-lg shadow-cyan-950/50 border border-cyan-400/30">
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
                SWI Accessibility Bridge
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Prototype
                </span>
              </h1>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <span>Republic of Botswana</span>
              <span className="text-slate-600">•</span>
              <span className="text-cyan-400 font-mono text-[11px]">SWI Structured Workflow Intelligence</span>
            </p>
          </div>
        </div>

        {/* Live System State Indicators & Officer Auth */}
        <div className="flex items-center flex-wrap gap-2">
          {getCameraBadge()}
          {getMicBadge()}
          {currentTranslationState && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-md text-xs font-mono text-cyan-300">
              <Activity className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
              <span>{currentTranslationState}</span>
            </div>
          )}

          {/* Officer Auth Section */}
          {user ? (
            <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-md text-xs">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'Officer'} className="w-5 h-5 rounded-full" />
              ) : (
                <UserCheck className="w-4 h-4 text-emerald-400" />
              )}
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-[11px] font-semibold text-slate-200 leading-tight">
                  {user.displayName || user.email?.split('@')[0]}
                </span>
                <span className="text-[9px] text-cyan-400 font-mono">Officer Verified</span>
              </div>
              <button
                onClick={signOutUser}
                title="Sign out"
                className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer transition-colors ml-1"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={signIn}
              disabled={loading}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-200 border border-slate-600 rounded-md text-xs font-medium cursor-pointer transition-colors"
              title="Sign in with Google to authenticate as a verified Public Servant"
            >
              <LogIn className="w-3.5 h-3.5 text-cyan-400" />
              <span>Officer Sign In</span>
            </button>
          )}

          <button
            onClick={onEmergencyEscalate}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white rounded-md text-xs font-semibold shadow-md transition-all cursor-pointer"
            title="Escalate immediately to a certified human sign-language interpreter"
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Request</span> Human Interpreter
          </button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="max-w-7xl mx-auto px-4 border-t border-slate-800/80 flex items-center overflow-x-auto scrollbar-none gap-1 py-1">
        <button
          onClick={() => setActiveView('conversation')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'conversation'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Live Bridge (Dual-Panel)
        </button>

        <button
          onClick={() => setActiveView('swi_inspector')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'swi_inspector'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          SWI Governance & Gates
        </button>

        <button
          onClick={() => setActiveView('interpreter')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'interpreter'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Interpreter Relay
        </button>

        <button
          onClick={() => setActiveView('audit')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'audit'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5" />
          Audit Trail (Hash Chain)
        </button>

        <button
          onClick={() => setActiveView('test_harness')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'test_harness'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          Adversarial Test Suite
        </button>

        <button
          onClick={() => setActiveView('knowledge')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'knowledge'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Knowledge Ingestion
        </button>

        <button
          onClick={() => setActiveView('declaration')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'declaration'
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          Limitations & Disclaimers
        </button>
      </div>
    </header>
  );
};
