/**
 * Face, Hand, and Finger Landmark Tracking Contracts
 * Exposes 3D coordinates, joints, visibility, and tracking stability.
 * Under SWI principles:
 * - LANDMARK OBSERVATIONS != SIGN MEANINGS
 * - FACE TRACKING != EMOTIONAL TRUTH OR IDENTITY
 */

export interface LandmarkPoint {
  x: number; // Normalized 0.0 - 1.0 (horizontal)
  y: number; // Normalized 0.0 - 1.0 (vertical)
  z: number; // Relative depth
  visibility?: number; // 0.0 - 1.0 confidence
}

export interface HandLandmarks {
  wrist: LandmarkPoint;
  // Thumb (4 points: CMC, MCP, IP, TIP)
  thumbCMC: LandmarkPoint;
  thumbMCP: LandmarkPoint;
  thumbIP: LandmarkPoint;
  thumbTip: LandmarkPoint;
  // Index Finger (4 points: MCP, PIP, DIP, TIP)
  indexMCP: LandmarkPoint;
  indexPIP: LandmarkPoint;
  indexDIP: LandmarkPoint;
  indexTip: LandmarkPoint;
  // Middle Finger (4 points)
  middleMCP: LandmarkPoint;
  middlePIP: LandmarkPoint;
  middleDIP: LandmarkPoint;
  middleTip: LandmarkPoint;
  // Ring Finger (4 points)
  ringMCP: LandmarkPoint;
  ringPIP: LandmarkPoint;
  ringDIP: LandmarkPoint;
  ringTip: LandmarkPoint;
  // Little / Pinky Finger (4 points)
  pinkyMCP: LandmarkPoint;
  pinkyPIP: LandmarkPoint;
  pinkyDIP: LandmarkPoint;
  pinkyTip: LandmarkPoint;

  allPoints: LandmarkPoint[]; // 21 total standard MediaPipe points
  palmOrientation: 'FACING_CAMERA' | 'FACING_AWAY' | 'EDGE_ON' | 'FACING_UP' | 'FACING_DOWN';
  handedness: 'LEFT' | 'RIGHT';
  confidence: number;
}

export interface FaceLandmarks {
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  keypoints: {
    leftEye: LandmarkPoint;
    rightEye: LandmarkPoint;
    noseTip: LandmarkPoint;
    mouthCenter: LandmarkPoint;
    leftEar: LandmarkPoint;
    rightEar: LandmarkPoint;
    leftEyebrow: LandmarkPoint;
    rightEyebrow: LandmarkPoint;
  };
  headOrientation: {
    pitch: number; // Nod up/down (degrees)
    yaw: number;   // Turn left/right (degrees)
    roll: number;  // Tilt side-to-side (degrees)
  };
  nonManualMarkers: {
    eyebrowFurrowDetected: boolean;
    eyebrowRaiseDetected: boolean;
    headTiltAngleDeg: number;
    headShakeNegationDetected: boolean;
    mouthMorphemeActive: boolean;
  };
  faceVisibility: number;
  stabilityScore: number;
}

export interface TrackingFrame {
  timestampMs: number;
  frameIndex: number;
  face: FaceLandmarks | null;
  leftHand: HandLandmarks | null;
  rightHand: HandLandmarks | null;
  isOccluded: boolean;
  handsCrossing: boolean;
  trackingStatus: 'TRACKING_STABLE' | 'DEGRADED_LIGHTING' | 'SEARCHING' | 'HANDS_OUT_OF_FRAME';
}

export interface LandmarkTrackerAdapter {
  init(): Promise<boolean>;
  processFrame(video: HTMLVideoElement, timestampMs: number): TrackingFrame;
  renderOverlay(ctx: CanvasRenderingContext2D, frame: TrackingFrame, width: number, height: number): void;
  reset(): void;
}
