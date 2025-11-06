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

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  radius: number; // Warning zone radius
  isSelected: boolean;
}

export interface SnappingDetection {
  jointId: string;
  jointIndex: number;
  distance: number;
  timestamp: number;
}

export interface JointPose {
  jointId: string;
  x: number;
  y: number;
  angle: number;
}

export interface SavedPose {
  name: string;
  joints: JointPose[];
  timestamp: number;
}

export interface KinematicsState {
  joints: Joint[];
  links: Link[];
  obstacles: Obstacle[];
  selectedJointId: string | null;
  selectedLinkId: string | null;
  selectedObstacleId: string | null;
  isDragging: boolean;
  mode: 'add-joint' | 'add-link' | 'select' | 'simulate' | 'draw-path' | 'add-obstacle';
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
  snappingDetections: SnappingDetection[];
  previousJointPositions: Map<string, { x: number; y: number }>;
  poseA: SavedPose | null;
  poseB: SavedPose | null;
  isTransforming: boolean;
  transformUseLongPath: Set<string>; // Joint IDs that should use long rotation path
  linkCollisionCounts: Map<string, number>; // Track collision count per link (using connection key)
}

export interface KinematicChain {
  joints: Joint[];
  endEffectorId: string;
}
