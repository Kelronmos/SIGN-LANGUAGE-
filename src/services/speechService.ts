/**
 * Speech Service:
 * Manages Text-to-Speech (Gemini TTS + Web Speech API fallback)
 * and Speech-to-Text (Web Speech API + Backend Gemini audio transcription).
 */

export class SpeechService {
  private currentAudioElement: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private recognition: any = null;
  public isSpeaking: boolean = false;
  public isListening: boolean = false;
  public speechRate: number = 1.0;
  public selectedVoiceName: string = 'Kore';

  private onTranscriptUpdate?: (transcript: string, isFinal: boolean) => void;
  private onSpeakingStateChange?: (speaking: boolean) => void;
  private onListeningStateChange?: (listening: boolean) => void;

  constructor(handlers?: {
    onTranscriptUpdate?: (transcript: string, isFinal: boolean) => void;
    onSpeakingStateChange?: (speaking: boolean) => void;
    onListeningStateChange?: (listening: boolean) => void;
  }) {
    if (handlers) {
      this.onTranscriptUpdate = handlers.onTranscriptUpdate;
      this.onSpeakingStateChange = handlers.onSpeakingStateChange;
      this.onListeningStateChange = handlers.onListeningStateChange;
    }
    this.initSpeechRecognition();
  }

  public setHandlers(handlers: {
    onTranscriptUpdate?: (transcript: string, isFinal: boolean) => void;
    onSpeakingStateChange?: (speaking: boolean) => void;
    onListeningStateChange?: (listening: boolean) => void;
  }) {
    this.onTranscriptUpdate = handlers.onTranscriptUpdate;
    this.onSpeakingStateChange = handlers.onSpeakingStateChange;
    this.onListeningStateChange = handlers.onListeningStateChange;
  }

  private initSpeechRecognition() {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      console.warn('Browser SpeechRecognition not natively supported.');
      return;
    }

    try {
      this.recognition = new SpeechRec();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';

      this.recognition.onstart = () => {
        this.isListening = true;
        this.onListeningStateChange?.(true);
      };

      this.recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += piece;
          } else {
            interimTranscript += piece;
          }
        }

        const text = finalTranscript || interimTranscript;
        if (text) {
          this.onTranscriptUpdate?.(text.trim(), !!finalTranscript);
        }
      };

      this.recognition.onerror = (err: any) => {
        console.warn('SpeechRecognition error:', err);
        this.isListening = false;
        this.onListeningStateChange?.(false);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        this.onListeningStateChange?.(false);
      };
    } catch (e) {
      console.warn('Could not initialize SpeechRecognition:', e);
    }
  }

  public startListening(languageCode: string = 'en-US') {
    if (!this.recognition) return;
    try {
      this.recognition.lang = languageCode;
      this.recognition.start();
    } catch (e) {
      console.warn('Recognition start exception:', e);
    }
  }

  public stopListening() {
    if (!this.recognition) return;
    try {
      this.recognition.stop();
    } catch (e) {
      console.warn('Recognition stop exception:', e);
    }
    this.isListening = false;
    this.onListeningStateChange?.(false);
  }

  /**
   * Speak text with Gemini 3.8 Flash Lite TTS or Browser SpeechSynthesis
   */
  public async speakText(text: string, voice: string = 'Kore'): Promise<void> {
    this.stopSpeaking();
    if (!text || text.trim() === '') return;

    this.isSpeaking = true;
    this.onSpeakingStateChange?.(true);

    try {
      // First attempt Gemini 3.8 Flash Lite TTS backend
      const res = await fetch('/api/swi/synthesize-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName: voice,
        }),
      });

      const data = await res.json();

      if (data.audioWavBase64) {
        // Direct playback of Gemini WAV audio
        const audio = new Audio(`data:audio/wav;base64,${data.audioWavBase64}`);
        audio.playbackRate = this.speechRate;
        this.currentAudioElement = audio;

        audio.onended = () => {
          this.isSpeaking = false;
          this.onSpeakingStateChange?.(false);
          this.currentAudioElement = null;
        };

        audio.onerror = () => {
          this.fallbackBrowserSpeak(text);
        };

        await audio.play();
        return;
      }
    } catch (e) {
      console.warn('Gemini TTS failed, falling back to browser synthesis:', e);
    }

    // Fallback: Browser Web Speech API
    this.fallbackBrowserSpeak(text);
  }

  private fallbackBrowserSpeak(text: string) {
    if (!('speechSynthesis' in window)) {
      this.isSpeaking = false;
      this.onSpeakingStateChange?.(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = this.speechRate;

    // Pick English or Setswana voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith('en-GB') || v.lang.startsWith('en-ZA')) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      voices[0];

    if (preferred) utterance.voice = preferred;

    utterance.onend = () => {
      this.isSpeaking = false;
      this.onSpeakingStateChange?.(false);
      this.currentUtterance = null;
    };

    utterance.onerror = () => {
      this.isSpeaking = false;
      this.onSpeakingStateChange?.(false);
      this.currentUtterance = null;
    };

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  public stopSpeaking() {
    if (this.currentAudioElement) {
      this.currentAudioElement.pause();
      this.currentAudioElement = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.currentUtterance = null;
    }
    this.isSpeaking = false;
    this.onSpeakingStateChange?.(false);
  }
}

export const speechService = new SpeechService();
