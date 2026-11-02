/**
 * Media Controller Service
 * Manages explicit camera and microphone access with zero-leak track lifecycle.
 * - Explicit user initiation only
 * - Foreground only (stops immediately when requested)
 * - Front/rear camera switching
 * - Audio level analysis
 * - Canvas frame extraction
 */

import { CameraStatus, MicStatus } from '../types/swi';

export class MediaController {
  private videoStream: MediaStream | null = null;
  private audioStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private audioMeterInterval: number | null = null;

  public cameraStatus: CameraStatus = 'CAMERA_NOT_REQUESTED';
  public micStatus: MicStatus = 'MIC_NOT_REQUESTED';
  public currentFacingMode: 'user' | 'environment' = 'user';
  public audioLevel: number = 0; // 0 to 100

  private onCameraStatusChange?: (status: CameraStatus) => void;
  private onMicStatusChange?: (status: MicStatus) => void;
  private onAudioLevelChange?: (level: number) => void;

  constructor(handlers?: {
    onCameraStatusChange?: (status: CameraStatus) => void;
    onMicStatusChange?: (status: MicStatus) => void;
    onAudioLevelChange?: (level: number) => void;
  }) {
    if (handlers) {
      this.onCameraStatusChange = handlers.onCameraStatusChange;
      this.onMicStatusChange = handlers.onMicStatusChange;
      this.onAudioLevelChange = handlers.onAudioLevelChange;
    }
  }

  public setHandlers(handlers: {
    onCameraStatusChange?: (status: CameraStatus) => void;
    onMicStatusChange?: (status: MicStatus) => void;
    onAudioLevelChange?: (level: number) => void;
  }) {
    this.onCameraStatusChange = handlers.onCameraStatusChange;
    this.onMicStatusChange = handlers.onMicStatusChange;
    this.onAudioLevelChange = handlers.onAudioLevelChange;
  }

  private updateCameraStatus(status: CameraStatus) {
    this.cameraStatus = status;
    this.onCameraStatusChange?.(status);
  }

  private updateMicStatus(status: MicStatus) {
    this.micStatus = status;
    this.onMicStatusChange?.(status);
  }

  /**
   * Request and start camera stream with explicit user permission
   */
  public async startCamera(videoElement: HTMLVideoElement, facingMode: 'user' | 'environment' = 'user'): Promise<boolean> {
    this.stopCamera();
    this.updateCameraStatus('CAMERA_PERMISSION_PENDING');
    this.currentFacingMode = facingMode;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.updateCameraStatus('CAMERA_UNAVAILABLE');
        return false;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      this.videoStream = stream;
      videoElement.srcObject = stream;
      videoElement.setAttribute('playsinline', 'true');
      await videoElement.play().catch((e) => console.warn('Video play caught:', e));

      this.updateCameraStatus('CAMERA_READY');
      return true;
    } catch (err: any) {
      console.error('Camera access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        this.updateCameraStatus('CAMERA_DENIED');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        this.updateCameraStatus('CAMERA_UNAVAILABLE');
      } else {
        this.updateCameraStatus('CAMERA_ERROR');
      }
      return false;
    }
  }

  /**
   * Stop camera immediately and release hardware
   */
  public stopCamera() {
    if (this.videoStream) {
      this.videoStream.getTracks().forEach((track) => {
        track.stop();
      });
      this.videoStream = null;
    }
    this.updateCameraStatus('CAMERA_STOPPED');
  }

  /**
   * Capture a pristine JPEG snapshot from the video stream
   */
  public captureFrame(videoElement: HTMLVideoElement): string | null {
    if (!this.videoStream || videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.min(videoElement.videoWidth, 800);
    const scale = canvas.width / videoElement.videoWidth;
    canvas.height = videoElement.videoHeight * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Flip horizontally if front-facing camera for natural mirror feeling
    if (this.currentFacingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  /**
   * Switch between front and rear cameras
   */
  public async switchCamera(videoElement: HTMLVideoElement): Promise<boolean> {
    const nextMode = this.currentFacingMode === 'user' ? 'environment' : 'user';
    return this.startCamera(videoElement, nextMode);
  }

  /**
   * Start microphone with audio metering
   */
  public async startMicrophone(): Promise<boolean> {
    this.stopMicrophone();
    this.updateMicStatus('MIC_PERMISSION_PENDING');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.updateMicStatus('MIC_UNAVAILABLE');
        return false;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      this.audioStream = stream;

      // Audio analysis for live visual indicator
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
        const source = this.audioContext.createMediaStreamSource(stream);
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 256;
        source.connect(this.analyser);

        const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.audioMeterInterval = window.setInterval(() => {
          if (!this.analyser) return;
          this.analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          this.audioLevel = Math.min(Math.round((avg / 128) * 100), 100);
          this.onAudioLevelChange?.(this.audioLevel);
        }, 100);
      }

      this.updateMicStatus('MIC_READY');
      return true;
    } catch (err: any) {
      console.error('Microphone access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        this.updateMicStatus('MIC_DENIED');
      } else if (err.name === 'NotFoundError') {
        this.updateMicStatus('MIC_UNAVAILABLE');
      } else {
        this.updateMicStatus('MIC_ERROR');
      }
      return false;
    }
  }

  public toggleMuteMicrophone(): boolean {
    if (!this.audioStream) return false;
    const audioTrack = this.audioStream.getAudioTracks()[0];
    if (!audioTrack) return false;

    audioTrack.enabled = !audioTrack.enabled;
    const isMuted = !audioTrack.enabled;
    this.updateMicStatus(isMuted ? 'MIC_MUTED' : 'MIC_READY');
    return isMuted;
  }

  public stopMicrophone() {
    if (this.audioMeterInterval) {
      clearInterval(this.audioMeterInterval);
      this.audioMeterInterval = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    if (this.audioStream) {
      this.audioStream.getTracks().forEach((track) => track.stop());
      this.audioStream = null;
    }
    this.audioLevel = 0;
    this.onAudioLevelChange?.(0);
    this.updateMicStatus('MIC_STOPPED');
  }

  /**
   * Emergency total shutdown of all hardware streams
   */
  public stopAll() {
    this.stopCamera();
    this.stopMicrophone();
  }
}
