import { useEffect, useRef, useState } from 'react';
import { GestureState, GestureType } from '../types';
import { initializeHands, detectGesture } from '../services/gestureService';

const LERP_FACTOR = 0.1; // Slower, heavier smoothing to eliminate twitchiness
const GESTURE_STABILITY_THRESHOLD = 6; // Requires longer consistent detection to change state
const DEADZONE = 0.002; // Ignore tiny movements that cause jitter

export const useHandGesture = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [gestureState, setGestureState] = useState<GestureState>({
    type: GestureType.NONE,
    position: { x: 0.5, y: 0.5, z: 0 },
    isDetected: false,
  });
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prevPosRef = useRef({ x: 0.5, y: 0.5 });
  const gestureHistoryRef = useRef<{ type: GestureType; count: number }>({ 
    type: GestureType.NONE, 
    count: 0 
  });
  
  // Track current type in a ref to access it inside the loop without re-triggering the effect
  const currentTypeRef = useRef<GestureType>(GestureType.NONE);

  useEffect(() => {
    let cameraInstance: any = null;
    let isMounted = true;

    const startCamera = async () => {
      if (videoRef.current) {
        try {
          setError(null);
          
          // Check if browser supports media devices
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
             throw new Error("Camera API not available. This feature requires HTTPS or localhost.");
          }

          const safeOnResults = (results: any) => {
            if (!isMounted) return;

            const rawState = detectGesture(results);
            
            if (rawState.isDetected) {
              const targetX = rawState.position.x;
              const targetY = rawState.position.y;
              const currentX = prevPosRef.current.x;
              const currentY = prevPosRef.current.y;

              // Apply Deadzone
              const dx = Math.abs(targetX - currentX);
              const dy = Math.abs(targetY - currentY);
              
              let newX = currentX;
              let newY = currentY;

              if (dx > DEADZONE || dy > DEADZONE) {
                newX = currentX + (targetX - currentX) * LERP_FACTOR;
                newY = currentY + (targetY - currentY) * LERP_FACTOR;
              }

              prevPosRef.current = { x: newX, y: newY };

              // Access current type from ref to avoid stale closure
              let confirmedType = currentTypeRef.current;
              
              if (rawState.type === gestureHistoryRef.current.type) {
                gestureHistoryRef.current.count++;
                if (gestureHistoryRef.current.count >= GESTURE_STABILITY_THRESHOLD) {
                  confirmedType = rawState.type;
                }
              } else {
                gestureHistoryRef.current = { type: rawState.type, count: 1 };
              }

              // Update ref
              currentTypeRef.current = confirmedType;

              setGestureState({
                ...rawState,
                type: confirmedType,
                position: { ...rawState.position, x: newX, y: newY }
              });
            } else {
              gestureHistoryRef.current = { type: GestureType.NONE, count: 0 };
              currentTypeRef.current = GestureType.NONE;
              setGestureState(rawState);
            }
          };

          const setup = await initializeHands(videoRef.current, safeOnResults);
          
          if (!isMounted) {
             // Cleanup if unmounted during init
             if (setup.camera) setup.camera.stop();
             return;
          }
          
          // We do not store handsInstance for cleanup anymore as it is a singleton
          cameraInstance = setup.camera;
          
          setPermissionGranted(true);
        } catch (err: any) {
          console.error("Failed to initialize camera or hands:", err);
          
          let message = err.message || "Failed to access camera system.";
          
          // Handle common permission errors specifically
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || message.includes("Permission denied")) {
              message = "ACCESS DENIED: Please check your browser address bar and allow camera usage.";
          } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
              message = "CAMERA IN USE: Please close other apps using the camera and reload.";
          }

          if (isMounted) {
            setError(message);
          }
        }
      }
    };

    startCamera();

    return () => {
      isMounted = false;
      if (cameraInstance) {
          // Explicitly stop tracks to release hardware lock immediately
          if (videoRef.current && videoRef.current.srcObject) {
             const stream = videoRef.current.srcObject as MediaStream;
             const tracks = stream.getTracks();
             tracks.forEach(t => t.stop());
          }
          cameraInstance.stop();
      }
    };
  }, []); // Empty dependency array ensures initialization happens only once

  return { videoRef, gestureState, permissionGranted, error };
};