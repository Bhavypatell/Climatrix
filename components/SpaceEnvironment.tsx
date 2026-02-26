
import React from 'react';
import { Stars } from '@react-three/drei';

interface SpaceEnvironmentProps {
  mode: 'SPACE' | 'REALM';
}

export const SpaceEnvironment: React.FC<SpaceEnvironmentProps> = ({ mode }) => {
  return (
    <>
      {/* Only show black background and stars in SPACE mode. 
          In REALM mode, we let the HTML background image show through. */}
      {mode === 'SPACE' && (
        <>
          <color attach="background" args={['#000000']} />
          <Stars 
            radius={300} 
            depth={50} 
            count={5000} 
            factor={4} 
            saturation={0} 
            fade 
            speed={0.5} 
          />
        </>
      )}

      {/* Cinematic Lighting - BRIGHTENED */}
      <directionalLight 
        position={[5, 3, 5]} 
        intensity={mode === 'REALM' ? 6.0 : 8.0} 
        castShadow 
        color="#ffffff"
      />
      
      {/* Rim light - different color for realm vs space? Keeping it cool blue for consistency */}
      <spotLight 
        position={[-5, 0, -5]} 
        intensity={mode === 'REALM' ? 10.0 : 15.0} 
        color="#4ca1ff" 
        angle={0.5}
        penumbra={1}
      />

      {/* Ambient fill - BRIGHTENED */}
      <ambientLight intensity={mode === 'REALM' ? 2.0 : 1.2} color="#ccddff" />
    </>
  );
};
