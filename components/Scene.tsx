
import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Earth } from './Earth';
import { SpaceEnvironment } from './SpaceEnvironment';
import { GestureState } from '../types';
import { EffectComposer, Bloom, Noise, Vignette } from '@react-three/postprocessing';

interface SceneProps {
  gestureState: GestureState;
  integrity: number;
  mode: 'SPACE' | 'REALM';
}

export const Scene: React.FC<SceneProps> = ({ gestureState, integrity, mode }) => {
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 45 }}
      gl={{ 
        antialias: false, 
        powerPreference: "high-performance", 
        alpha: true,
        preserveDrawingBuffer: false, // Don't preserve buffer to save memory
        failIfMajorPerformanceCaveat: false 
      }}
      dpr={[1, 1.5]} // Reduce max DPR to save GPU memory
    >
      <Suspense fallback={null}>
        <SpaceEnvironment mode={mode} />
        <Earth gestureState={gestureState} integrity={integrity} />
        
        {/* Post Processing for Cinematic Look */}
        <EffectComposer disableNormalPass>
          <Bloom luminanceThreshold={0.5} luminanceSmoothing={0.9} height={300} intensity={2.0} />
          <Noise opacity={0.05} />
          <Vignette eskil={false} offset={0.1} darkness={0.6} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
};
