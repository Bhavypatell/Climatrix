import { Color, Vector3 } from 'three';

export enum GestureType {
  NONE = 'NONE',
  OPEN_PALM = 'OPEN_PALM', // Orbit/Rotate
  CLOSED_FIST = 'CLOSED_FIST', // Grab/Drag
  THUMBS_UP = 'THUMBS_UP', // Select
  POINT = 'POINT' // Highlight
}

export interface HandPosition {
  x: number; // Normalized 0-1
  y: number; // Normalized 0-1
  z: number; // Normalized depth
}

export interface GestureState {
  type: GestureType;
  position: HandPosition;
  isDetected: boolean;
}

export interface AtmosphereShaderMaterialUniforms {
  uColor: { value: Color };
  uViewVector: { value: Vector3 };
}

// Game Logic Types
export type GamePhase = 'START_SCREEN' | 'INTRO' | 'SELECTION' | 'TRANSITION' | 'PLAYING' | 'GAME_OVER';

export type RealmId = 'amazon' | 'ocean' | 'atmosphere' | 'urban';

export interface ScenarioOption {
  id: string; // A, B, C, D
  text: string;
  integrityChange: number; // Hidden value: -20 to +10
  narrativeOutcome: string; // The text shown after selection
}

export interface Scenario {
  id: string;
  text: string;
  options: ScenarioOption[];
}

export interface RealmData {
  id: RealmId;
  name: string;
  description: string;
  backgroundImage: string;
  integrity: number; // 0 to 100
  scenarios?: Scenario[]; // Optional now as they are generated
}