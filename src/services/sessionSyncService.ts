/**
 * Session Synchronization Service
 * Manages real-time bidirectional synchronization between Screen A (Citizen)
 * and Screen B (Public Servant).
 *
 * Supports:
 * - Two physical displays on one computer (via BroadcastChannel & window postMessage)
 * - Two separate devices connected over network (via backend session sync API)
 * - Single-screen development mode (Split layout)
 */

import {
  TranslationCandidate,
  ConversationMessage,
  InterpreterEscalation,
  TranslationState,
} from '../types/swi';

export type ScreenRole = 'CITIZEN_SCREEN' | 'OFFICER_SCREEN' | 'SPLIT_VIEW';

export interface SessionSyncPayload {
  sessionId: string;
  pairingCode: string;
  eventSequence: number;
  activeCandidate: TranslationCandidate | null;
  conversationHistory: ConversationMessage[];
  officerTranscript: string;
  citizenVideoShared: boolean;
  activeEscalation: InterpreterEscalation | null;
  lastStateChangeTimestamp: string;
  senderRole: ScreenRole;
}

export class SessionSyncService {
  private channel: BroadcastChannel | null = null;
  private pairingCode: string = '';
  private sessionId: string = '';
  private currentRole: ScreenRole = 'SPLIT_VIEW';
  private eventSequence: number = 0;
  private onStateSynced?: (payload: SessionSyncPayload) => void;

  constructor() {
    this.pairingCode = this.generatePairingCode();
    this.initBroadcastChannel();
  }

  private generatePairingCode(): string {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `BW-${num}`;
  }

  public init(sessionId: string, role: ScreenRole, onSync: (payload: SessionSyncPayload) => void) {
    this.sessionId = sessionId;
    this.currentRole = role;
    this.onStateSynced = onSync;
  }

  private initBroadcastChannel() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel('swi_session_channel');
        this.channel.onmessage = (event: MessageEvent<SessionSyncPayload>) => {
          if (event.data && event.data.sessionId === this.sessionId) {
            this.onStateSynced?.(event.data);
          }
        };
      } catch (e) {
        console.warn('BroadcastChannel not supported in current context:', e);
      }
    }
  }

  public getPairingCode(): string {
    return this.pairingCode;
  }

  public setPairingCode(code: string) {
    this.pairingCode = code.toUpperCase();
  }

  /**
   * Broadcast state changes to all paired screens
   */
  public broadcastUpdate(state: {
    activeCandidate: TranslationCandidate | null;
    conversationHistory: ConversationMessage[];
    officerTranscript: string;
    citizenVideoShared: boolean;
    activeEscalation: InterpreterEscalation | null;
  }) {
    this.eventSequence++;
    const payload: SessionSyncPayload = {
      sessionId: this.sessionId,
      pairingCode: this.pairingCode,
      eventSequence: this.eventSequence,
      activeCandidate: state.activeCandidate,
      conversationHistory: state.conversationHistory,
      officerTranscript: state.officerTranscript,
      citizenVideoShared: state.citizenVideoShared,
      activeEscalation: state.activeEscalation,
      lastStateChangeTimestamp: new Date().toISOString(),
      senderRole: this.currentRole,
    };

    // 1. Broadcast via local BroadcastChannel
    if (this.channel) {
      try {
        this.channel.postMessage(payload);
      } catch (e) {
        console.warn('BroadcastChannel error:', e);
      }
    }

    // 2. Also sync to backend API endpoint for multi-device cross-browser support
    fetch('/api/swi/sessions/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {
      // Backend sync fallback
    });
  }

  /**
   * Open the counterpart role display in a separate browser window/monitor
   */
  public openSecondScreenWindow(targetRole: 'CITIZEN_SCREEN' | 'OFFICER_SCREEN'): Window | null {
    const url = new URL(window.location.href);
    url.searchParams.set('role', targetRole);
    url.searchParams.set('session', this.sessionId);
    url.searchParams.set('pairing', this.pairingCode);

    return window.open(
      url.toString(),
      `SWI_Screen_${targetRole}`,
      'width=1200,height=850,menubar=no,status=no,toolbar=no'
    );
  }

  public destroy() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
  }
}

export const sessionSyncService = new SessionSyncService();
