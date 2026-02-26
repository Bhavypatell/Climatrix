import * as handsLib from '@mediapipe/hands';
import * as cameraUtils from '@mediapipe/camera_utils';
import { GestureType, GestureState } from '../types';

interface MPResults {
  multiHandLandmarks: Array<Array<{ x: number; y: number; z: number }>>;
}

// Singleton reference for Hands
let handsInstance: any = null;
// Promise to track initialization status and prevent double-init
let handsInitPromise: Promise<any> | null = null;

export const detectGesture = (results: MPResults): GestureState => {
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    return {
      type: GestureType.NONE,
      position: { x: 0.5, y: 0.5, z: 0 },
      isDetected: false,
    };
  }

  const landmarks = results.multiHandLandmarks[0];
  
  // Landmarks for Thumbs Up check
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const thumbMp = landmarks[2];
  
  const indexTip = landmarks[8];
  const indexPip = landmarks[6];
  const middleTip = landmarks[12];
  const middlePip = landmarks[10];
  const ringTip = landmarks[16];
  const ringPip = landmarks[14];
  const pinkyTip = landmarks[20];
  const pinkyPip = landmarks[18];

  // Thumbs Up Logic: 
  // 1. Thumb tip is significantly higher than other thumb joints
  // 2. All other fingers are "closed" (tips are below their PIP joints)
  const isThumbUp = 
    thumbTip.y < thumbIp.y && 
    thumbTip.y < thumbMp.y &&
    indexTip.y > indexPip.y &&
    middleTip.y > middlePip.y &&
    ringTip.y > ringPip.y &&
    pinkyTip.y > pinkyPip.y;

  // Position is derived from the Index finger base or MCP for general tracking stability
  // Using landmark 5 (Index MCP) as a stable anchor for the "hand" position
  const anchor = landmarks[5];

  const position = {
    x: 1 - anchor.x, // Mirror
    y: anchor.y,
    z: anchor.z
  };

  const isFist = indexTip.y > indexPip.y && middleTip.y > middlePip.y && ringTip.y > ringPip.y && pinkyTip.y > pinkyPip.y && !isThumbUp;

  let type = GestureType.OPEN_PALM;
  if (isThumbUp) {
    type = GestureType.THUMBS_UP;
  } else if (isFist) {
    type = GestureType.CLOSED_FIST;
  }

  return {
    type,
    position,
    isDetected: true
  };
};

export const initializeHands = async (videoElement: HTMLVideoElement, onResults: (results: any) => void) => {
  const Hands = (handsLib as any).Hands || (handsLib as any).default?.Hands || (window as any).Hands;
  const Camera = (cameraUtils as any).Camera || (cameraUtils as any).default?.Camera || (window as any).Camera;

  if (!Hands) throw new Error("Could not load MediaPipe Hands class");
  if (!Camera) throw new Error("Could not load MediaPipe Camera class");

  // Initialize Singleton if not ready
  if (!handsInstance) {
    if (!handsInitPromise) {
        handsInitPromise = (async () => {
            const instance = new Hands({
                locateFile: (file: string) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
                }
            });

            instance.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.8,
                minTrackingConfidence: 0.8
            });
            
            // Wait for full initialization before assigning to global var
            await instance.initialize();
            
            handsInstance = instance;
            return instance;
        })();
    }
    
    // Wait for the pending initialization to finish
    await handsInitPromise;
  }

  // Update the callback for the current session
  if (handsInstance) {
      handsInstance.onResults(onResults);
  }

  const camera = new Camera(videoElement, {
    onFrame: async () => {
      // Check for handsInstance existence AND validity of video element
      if (handsInstance && videoElement.readyState >= 2) {
          try {
             await handsInstance.send({ image: videoElement });
          } catch (e) {
             // Suppress send errors which can happen during tab switching/reloads
             console.warn("MediaPipe send error:", e);
          }
      }
    },
    width: 640,
    height: 480
  });

  await camera.start();

  return { camera };
};