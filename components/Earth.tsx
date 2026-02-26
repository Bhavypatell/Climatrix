
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { AdditiveBlending, BackSide, DoubleSide, Color, Mesh, Vector3 } from 'three';
import { ASSETS } from '../constants';
import { GestureState, GestureType } from '../types';

// Shader for the atmospheric glow
const vertexShader = `
varying vec3 vNormal;
void main() {
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform vec3 uColor;
varying vec3 vNormal;
void main() {
  float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
  gl_FragColor = vec4(uColor, 1.0) * intensity * 2.5;
}
`;

interface EarthProps {
  gestureState: GestureState;
  integrity: number; // 0 to 100
}

export const Earth: React.FC<EarthProps> = ({ gestureState, integrity }) => {
  const earthRef = useRef<Mesh>(null);
  const cloudsRef = useRef<Mesh>(null);
  const atmosphereRef = useRef<any>(null);
  
  // Load textures using useTexture from drei
  const [colorMap, normalMap, specularMap, cloudsMap] = useTexture([
    ASSETS.EARTH_MAP,
    ASSETS.EARTH_NORMAL,
    ASSETS.EARTH_SPECULAR,
    ASSETS.EARTH_CLOUDS,
  ]);

  // Inertia / Smoothing for rotation
  const targetRotation = useRef({ x: 0, y: 0 });
  const currentRotation = useRef({ x: 0, y: 0 });

  // Calculate visual state based on integrity
  const isCritical = integrity <= 0;
  const healthFactor = Math.max(0, integrity / 100); // 1.0 = healthy, 0.0 = dead
  
  // Color interpolation
  // Healthy: #4ca1ff (Blue)
  // Dying: #ff3300 (Red/Orange)
  const healthyColor = new Color('#4ca1ff');
  const criticalColor = new Color('#ff2200');
  const currentColor = new Color().lerpColors(criticalColor, healthyColor, healthFactor);

  useFrame((state, delta) => {
    if (earthRef.current && cloudsRef.current) {
      
      // Default idle rotation - speed up if critical
      let rotationSpeedY = (0.05 + (isCritical ? 0.2 : 0)) * delta; 
      let rotationSpeedX = 0;

      // Gesture Control (Disabled if critical/dead)
      if (!isCritical && gestureState.isDetected && gestureState.type === GestureType.OPEN_PALM) {
        const inputX = (gestureState.position.x - 0.5) * 2; 
        const inputY = (gestureState.position.y - 0.5) * 2; 

        targetRotation.current.y = inputX * 2.0; 
        targetRotation.current.x = inputY * 0.5;
        
        currentRotation.current.y += (targetRotation.current.y - currentRotation.current.y) * 0.1;
        currentRotation.current.x += (targetRotation.current.x - currentRotation.current.x) * 0.1;

        earthRef.current.rotation.y += currentRotation.current.y * delta;
        earthRef.current.rotation.x += currentRotation.current.x * delta;
      } else {
         earthRef.current.rotation.y += rotationSpeedY;
      }

      // Clouds rotate slightly faster
      cloudsRef.current.rotation.y = earthRef.current.rotation.y * 1.02;
      cloudsRef.current.rotation.x = earthRef.current.rotation.x;

      // Update shader uniforms
      if (atmosphereRef.current) {
          atmosphereRef.current.uniforms.uColor.value.copy(currentColor);
      }
      
      // Emissive Pulse for Burning Effect
      if (earthRef.current.material) {
        const mat = earthRef.current.material as any;
        if (isCritical) {
           // Magma effect
           const pulse = (Math.sin(state.clock.elapsedTime * 4) + 1) * 0.5;
           mat.emissive.setHex(0xff3300);
           mat.emissiveIntensity = 2.0 + pulse;
        } else {
           // Normal night lights / subtle glow - BRIGHTENED
           mat.emissive.setHex(0x112244);
           mat.emissiveIntensity = 1.2 + (1 - healthFactor) * 0.8; 
        }
      }
    }
  });

  const atmosphereMaterial = useMemo(() => ({
    uniforms: {
        uColor: { value: new Color('#6dbfff') }
    },
    vertexShader,
    fragmentShader,
    blending: AdditiveBlending,
    side: BackSide,
    transparent: true
  }), []);

  return (
    <group>
      {/* Main Earth Sphere */}
      <mesh ref={earthRef} scale={2}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          map={colorMap}
          normalMap={normalMap}
          roughness={isCritical ? 0.9 : 0.4} 
          metalness={isCritical ? 0.8 : 0.2}
        />
      </mesh>

      {/* Clouds Sphere - Hide/Burn clouds if critical */}
      <mesh ref={cloudsRef} scale={2.01} visible={!isCritical}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          map={cloudsMap}
          transparent={true}
          opacity={0.8}
          blending={AdditiveBlending}
          side={DoubleSide}
          alphaMap={cloudsMap}
          depthWrite={false} 
        />
      </mesh>

      {/* Atmospheric Glow */}
      <mesh scale={2.2}>
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial ref={atmosphereRef} attach="material" args={[atmosphereMaterial]} />
      </mesh>
    </group>
  );
};
