export type ConstraintType = 
  | 'free'
  | 'fixed';

export interface Constraint {
  type: ConstraintType;
}

export interface Connection {
  jointId: string;
  distance: number;
}

export interface Joint {
  id: string;
  x: number;
  y: number;
  angle: number;
  constraint: Constraint;
  parentId: string | null;
  connections: Connection[];
  isSelected: boolean;
}

export interface Link {
  id: string;
  startJointId: string;
  endJointId: string;
  length: number;
  thickness: number;
}

export interface PathPoint {
  x: number;
  y: number;
}

export interface RotationData {
  jointId: string;
  timeStep: number;
  angle: number; // in radians
}

export interface KinematicsState {
  joints: Joint[];
  links: Link[];
  selectedJointId: string | null;
  selectedLinkId: string | null;
  isDragging: boolean;
  mode: 'add-joint' | 'add-link' | 'select' | 'simulate' | 'draw-path';
  isSimulating: boolean;
  drawnPath: PathPoint[];
  isDrawingPath: boolean;
  isAnimating: boolean;
  animationProgress: number;
  animationSpeed: number;
  endEffectorId: string | null;
  zoom: number;
  panX: number;
  panY: number;
  isPanning: boolean;
  rotationHistory: RotationData[];
  showRotationGraph: boolean;
  gridSnap: boolean;
}

export interface KinematicChain {
  joints: Joint[];
  endEffectorId: string;
}
