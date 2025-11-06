import { create } from 'zustand';
import { KinematicsState, Joint, Link, Constraint, KinematicChain, PathPoint, Obstacle, SavedPose } from '../types/kinematics';

interface KinematicsStore extends KinematicsState {
  addJoint: (x: number, y: number, parentId: string | null) => void;
  addLink: (startJointId: string, endJointId: string) => void;
  updateJoint: (id: string, updates: Partial<Joint>) => void;
  updateJointConstraint: (id: string, constraint: Constraint) => boolean;
  deleteJoint: (id: string) => void;
  deleteLink: (id: string) => void;
  addObstacle: (x: number, y: number, radius: number) => void;
  deleteObstacle: (id: string) => void;
  updateObstacle: (id: string, updates: Partial<Obstacle>) => void;
  setSelectedObstacle: (id: string | null) => void;
  setSelectedJoint: (id: string | null) => void;
  setSelectedLink: (id: string | null) => void;
  setMode: (mode: KinematicsState['mode']) => void;
  setIsDragging: (isDragging: boolean) => void;
  setIsSimulating: (isSimulating: boolean) => void;
  moveJoint: (id: string, x: number, y: number) => void;
  moveObstacle: (id: string, x: number, y: number) => void;
  solveFK: (draggedJointId: string, targetX: number, targetY: number, joints: Joint[]) => Joint[];
  solveIK: (draggedJointId: string, targetX: number, targetY: number, joints: Joint[]) => Joint[];
  buildKinematicChains: (draggedJointId: string, joints: Joint[]) => KinematicChain[];
  solveFABRIK: (chain: Joint[], draggedJointId: string, targetX: number, targetY: number) => Joint[];
  projectConstraint: (joint: Joint, anchorX: number, anchorY: number) => { x: number; y: number };
  avoidObstacle: (fromX: number, fromY: number, toX: number, toY: number, obstacle: Obstacle) => { x: number; y: number };
  checkLinkObstacleCollision: (fromX: number, fromY: number, toX: number, toY: number) => boolean;
  checkRotationPathCollision: (jointX: number, jointY: number, linkLength: number, angleA: number, angleB: number) => boolean;
  handleTransformCollisions: () => boolean;
  getLinkKey: (jointId: string, connectedJointId: string) => string;
  getJointChainToTarget: (startJointId: string, targetJointId: string) => string[];
  getReversalPattern: (collisionCount: number, chainLength: number) => boolean[];
  hasAnyConstraint: (chain: Joint[]) => boolean;
  isAnchorConstraint: (constraintType: string) => boolean;
  propagateFromJoint: (startJointId: string, startX: number, startY: number, joints: Joint[], excludeJointId?: string) => Joint[];
  propagateWithAngles: (startJointId: string, startX: number, startY: number, joints: Joint[]) => Joint[];
  getConnectedJoints: (jointId: string, joints: Joint[]) => Set<string>;
  canSetFixedConstraint: (jointId: string) => { canSet: boolean; existingFixedJointId?: string };
  canAddLink: (startJointId: string, endJointId: string) => { canAdd: boolean; reason?: string };
  updateJointAngles: (joints: Joint[]) => Joint[];
  addPathPoint: (x: number, y: number) => void;
  clearPath: () => void;
  setIsDrawingPath: (isDrawing: boolean) => void;
  startAnimation: () => void;
  stopAnimation: () => void;
  updateAnimation: () => void;
  setAnimationSpeed: (speed: number) => void;
  findEndEffector: () => { endEffectorId: string; fixedJointId: string } | null;
  canDrawPath: () => { canDraw: boolean; reason?: string };
  setEndEffector: (jointId: string | null) => void;
  updateDefaultEndEffector: () => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  setIsPanning: (isPanning: boolean) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  recordRotationData: (timeStep: number) => void;
  clearRotationHistory: () => void;
  setShowRotationGraph: (show: boolean) => void;
  setGridSnap: (snap: boolean) => void;
  snapToGrid: (x: number, y: number) => { x: number; y: number };
  loadPreset: () => void;
  clearAll: () => void;
  detectSnapping: (previousJoints: Joint[], currentJoints: Joint[]) => { jointId: string; distance: number; jointIndex: number }[];
  clearSnappingDetections: () => void;
  savePoseA: () => void;
  savePoseB: () => void;
  clearPoses: () => void;
  startTransform: () => void;
  stopTransform: () => void;
  updateTransform: () => void;
}

/**
 * Zustand store for managing the state and operations of a 2D kinematics simulator.
 * 
 * This store handles the creation, manipulation, and animation of kinematic chains composed of
 * joints and links. It supports both forward kinematics (FK) and inverse kinematics (IK) solving,
 * path planning, and real-time animation of joint configurations.
 * 
 * @remarks
 * Key features:
 * - Joint and link management with constraint validation
 * - Forward Kinematics (FK) for unconstrained chains
 * - Inverse Kinematics (IK) using FABRIK algorithm for constrained chains
 * - Path planning with automatic reachability checking
 * - Animation playback with rotation history tracking
 * - Canvas view controls (zoom, pan)
 * - Linear chain topology enforcement (max 2 connections per joint)
 * - Single fixed joint constraint per kinematic chain
 * 
 * @example
 * ```typescript
 * const { addJoint, addLink, startAnimation } = useKinematicsStore();
 * 
 * // Create a simple 2-joint chain
 * addJoint(100, 100, null);
 * addJoint(200, 100, 'joint-1');
 * addLink('joint-1', 'joint-2');
 * 
 * // Set constraint and animate
 * updateJointConstraint('joint-1', { type: 'fixed' });
 * startAnimation();
 * ```
 */
export const useKinematicsStore = create<KinematicsStore>((set, get) => ({
  joints: [],
  links: [],
  obstacles: [],
  selectedJointId: null,
  selectedLinkId: null,
  selectedObstacleId: null,
  isDragging: false,
  mode: 'select',
  isSimulating: false,
  drawnPath: [],
  isDrawingPath: false,
  isAnimating: false,
  animationProgress: 0,
  animationSpeed: 1,
  endEffectorId: null,
  zoom: 1,
  panX: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
  panY: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  isPanning: false,
  rotationHistory: [],
  showRotationGraph: false,
  gridSnap: true,
  snappingDetections: [],
  previousJointPositions: new Map(),
  poseA: null,
  poseB: null,
  isTransforming: false,
  transformUseLongPath: new Set(),
  linkCollisionCounts: new Map(),

  addJoint: (x, y, parentId) => {
    const id = `joint-${Date.now()}`;
    const newJoint: Joint = {
      id,
      x,
      y,
      angle: 0,
      constraint: { type: 'free' },
      parentId,
      connections: [],
      isSelected: false,
    };
    set((state) => ({ joints: [...state.joints, newJoint] }));
  },

  canAddLink: (startJointId: string, endJointId: string): { canAdd: boolean; reason?: string } => {
    const { joints, links } = get();
    const startJoint = joints.find((j) => j.id === startJointId);
    const endJoint = joints.find((j) => j.id === endJointId);

    if (!startJoint || !endJoint) {
      return { canAdd: false, reason: 'Joint not found' };
    }

    const linkExists = links.some(
      (link) =>
        (link.startJointId === startJointId && link.endJointId === endJointId) ||
        (link.startJointId === endJointId && link.endJointId === startJointId)
    );

    if (linkExists) {
      return { canAdd: false, reason: 'Link already exists' };
    }

    if (startJoint.connections.length >= 2) {
      return { 
        canAdd: false, 
        reason: `Start joint already has ${startJoint.connections.length} connections.\n\nLinear chains only - maximum 2 links per joint!` 
      };
    }

    if (endJoint.connections.length >= 2) {
      return { 
        canAdd: false, 
        reason: `End joint already has ${endJoint.connections.length} connections.\n\nLinear chains only - maximum 2 links per joint!` 
      };
    }

    return { canAdd: true };
  },

  addLink: (startJointId, endJointId) => {
    const { joints, links } = get();
    
    const validation = get().canAddLink(startJointId, endJointId);
    
    if (!validation.canAdd) {
      if (validation.reason && validation.reason.includes('maximum 2 links')) {
        alert(
          `Cannot create link!\n\n${validation.reason}\n\n` +
          `This prevents branching and maintains linear chain topology.`
        );
      }
      return;
    }

    const startJoint = joints.find((j) => j.id === startJointId);
    const endJoint = joints.find((j) => j.id === endJointId);

    if (!startJoint || !endJoint) return;

    const dx = endJoint.x - startJoint.x;
    const dy = endJoint.y - startJoint.y;
    const length = Math.sqrt(dx * dx + dy * dy);

    const id = `link-${Date.now()}`;
    const newLink: Link = {
      id,
      startJointId,
      endJointId,
      length,
      thickness: 8,
    };

    const updatedJoints = joints.map((joint) => {
      if (joint.id === startJointId) {
        return {
          ...joint,
          connections: [...joint.connections, { jointId: endJointId, distance: length }],
        };
      }
      if (joint.id === endJointId) {
        return {
          ...joint,
          connections: [...joint.connections, { jointId: startJointId, distance: length }],
        };
      }
      return joint;
    });

    set({ links: [...links, newLink], joints: updatedJoints });
    
    // Auto-set end effector to the furthest joint from fixed joint
    get().updateDefaultEndEffector();
  },

  updateJoint: (id, updates) => {
    set((state) => ({
      joints: state.joints.map((joint) =>
        joint.id === id ? { ...joint, ...updates } : joint
      ),
    }));
  },

  getConnectedJoints: (jointId: string, joints: Joint[]): Set<string> => {
    const connected = new Set<string>();
    const queue: string[] = [jointId];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      connected.add(currentId);

      const currentJoint = joints.find((j) => j.id === currentId);
      if (!currentJoint) continue;

      for (const connection of currentJoint.connections) {
        if (!visited.has(connection.jointId)) {
          queue.push(connection.jointId);
        }
      }
    }

    return connected;
  },

  canSetFixedConstraint: (jointId: string): { canSet: boolean; existingFixedJointId?: string } => {
    const { joints } = get();
    const joint = joints.find((j) => j.id === jointId);
    
    if (!joint) {
      return { canSet: false };
    }

    if (joint.constraint.type === 'fixed') {
      return { canSet: true };
    }

    const connectedJoints = get().getConnectedJoints(jointId, joints);

    for (const connectedId of connectedJoints) {
      if (connectedId === jointId) continue;
      
      const connectedJoint = joints.find((j) => j.id === connectedId);
      if (connectedJoint && connectedJoint.constraint.type === 'fixed') {
        return { canSet: false, existingFixedJointId: connectedId };
      }
    }

    return { canSet: true };
  },

  updateJointConstraint: (id, constraint): boolean => {
    if (constraint.type === 'fixed') {
      const { canSet, existingFixedJointId } = get().canSetFixedConstraint(id);
      
      if (!canSet) {
        const existingJoint = get().joints.find((j) => j.id === existingFixedJointId);
        if (existingJoint) {
          alert(
            `Cannot set FIXED constraint!\n\n` +
            `This kinematic chain already has a FIXED joint at position ` +
            `(${Math.round(existingJoint.x)}, ${Math.round(existingJoint.y)}).\n\n` +
            `Only ONE FIXED joint is allowed per kinematic chain due to algorithm limitations.`
          );
        }
        return false;
      }
    }

    set((state) => ({
      joints: state.joints.map((joint) =>
        joint.id === id ? { ...joint, constraint } : joint
      ),
    }));
    
    // If we just set a fixed constraint, update the default end effector
    if (constraint.type === 'fixed') {
      get().updateDefaultEndEffector();
    }
    
    return true;
  },

  deleteJoint: (id) => {
    const { joints, links } = get();
    
    const updatedJoints = joints
      .filter((joint) => joint.id !== id)
      .map((joint) => ({
        ...joint,
        connections: joint.connections.filter((conn) => conn.jointId !== id),
      }));

    const updatedLinks = links.filter(
      (link) => link.startJointId !== id && link.endJointId !== id
    );

    set({
      joints: updatedJoints,
      links: updatedLinks,
      selectedJointId: get().selectedJointId === id ? null : get().selectedJointId,
    });
  },

  deleteLink: (id) => {
    const { joints, links } = get();
    const linkToDelete = links.find((link) => link.id === id);
    
    if (!linkToDelete) return;

    const updatedJoints = joints.map((joint) => {
      if (joint.id === linkToDelete.startJointId) {
        return {
          ...joint,
          connections: joint.connections.filter(
            (conn) => conn.jointId !== linkToDelete.endJointId
          ),
        };
      }
      if (joint.id === linkToDelete.endJointId) {
        return {
          ...joint,
          connections: joint.connections.filter(
            (conn) => conn.jointId !== linkToDelete.startJointId
          ),
        };
      }
      return joint;
    });

    set({
      joints: updatedJoints,
      links: links.filter((link) => link.id !== id),
      selectedLinkId: get().selectedLinkId === id ? null : get().selectedLinkId,
    });
  },

  addObstacle: (x, y, radius) => {
    const id = `obstacle-${Date.now()}`;
    const newObstacle: Obstacle = {
      id,
      x,
      y,
      radius,
      isSelected: false,
    };
    set((state) => ({ obstacles: [...state.obstacles, newObstacle] }));
  },

  deleteObstacle: (id) => {
    set((state) => ({
      obstacles: state.obstacles.filter((obs) => obs.id !== id),
      selectedObstacleId: state.selectedObstacleId === id ? null : state.selectedObstacleId,
    }));
  },

  updateObstacle: (id, updates) => {
    set((state) => ({
      obstacles: state.obstacles.map((obstacle) =>
        obstacle.id === id ? { ...obstacle, ...updates } : obstacle
      ),
    }));
  },

  setSelectedObstacle: (id) => {
    set((state) => ({
      selectedObstacleId: id,
      selectedJointId: null,
      selectedLinkId: null,
      obstacles: state.obstacles.map((obstacle) => ({
        ...obstacle,
        isSelected: obstacle.id === id,
      })),
    }));
  },

  moveObstacle: (id, x, y) => {
    set((state) => ({
      obstacles: state.obstacles.map((obstacle) =>
        obstacle.id === id ? { ...obstacle, x, y } : obstacle
      ),
    }));
  },

  setSelectedJoint: (id) => {
    set((state) => ({
      selectedJointId: id,
      selectedLinkId: null,
      joints: state.joints.map((joint) => ({
        ...joint,
        isSelected: joint.id === id,
      })),
    }));
  },

  setSelectedLink: (id) => set({ selectedLinkId: id, selectedJointId: null }),
  setMode: (mode) => set({ mode }),
  setIsDragging: (isDragging) => set({ isDragging }),
  setIsSimulating: (isSimulating) => set({ isSimulating }),

  isAnchorConstraint: (constraintType: string): boolean => {
    return constraintType === 'fixed';
  },

  moveJoint: (id, targetX, targetY) => {
    const { joints, isTransforming } = get();
    
    // Prevent movement during snap transform animation
    if (isTransforming) return;
    
    const joint = joints.find((j) => j.id === id);
    
    if (!joint || !joint.isSelected) return;

    if (joint.constraint.type === 'fixed') {
      return;
    }

    const chains = get().buildKinematicChains(id, joints);
    const hasAnyConstrainedJoint = chains.some(chain => get().hasAnyConstraint(chain.joints));

    // Store previous positions before solving
    const previousJoints = [...joints];

    const updatedJoints = hasAnyConstrainedJoint
      ? get().solveIK(id, targetX, targetY, joints)
      : get().solveFK(id, targetX, targetY, joints);

    // Detect snapping - if snap detected, detectSnapping will set the joints
    const snapDetections = get().detectSnapping(previousJoints, updatedJoints);
    
    // Only update joints if no snap was detected (otherwise detectSnapping already set them to previousJoints)
    if (snapDetections.length === 0) {
      set({ joints: updatedJoints });
    }
  },

  hasAnyConstraint: (chain: Joint[]): boolean => {
    return chain.some(joint => joint.constraint.type === 'fixed');
  },

  buildKinematicChains: (draggedJointId: string, joints: Joint[]): KinematicChain[] => {
    const draggedJoint = joints.find((j) => j.id === draggedJointId);
    if (!draggedJoint) return [];

    const chains: KinematicChain[] = [];

    for (const connection of draggedJoint.connections) {
      const chain: Joint[] = [draggedJoint];
      const visited = new Set<string>([draggedJointId]);

      const buildChainRecursive = (currentId: string): void => {
        const current = joints.find((j) => j.id === currentId);
        if (!current) return;

        chain.push(current);
        visited.add(currentId);

        if (current.constraint.type === 'fixed') return;

        for (const conn of current.connections) {
          if (!visited.has(conn.jointId)) {
            buildChainRecursive(conn.jointId);
            return;
          }
        }
      };

      buildChainRecursive(connection.jointId);

      if (chain.length > 1) {
        chains.push({
          joints: chain,
          endEffectorId: draggedJointId,
        });
      }
    }

    return chains;
  },

  avoidObstacle: (fromX: number, fromY: number, toX: number, toY: number, obstacle: Obstacle): { x: number; y: number } => {
    // Safety margin to prevent joints from getting stuck at the border
    const SAFETY_MARGIN = 5; // pixels
    const effectiveRadius = obstacle.radius + SAFETY_MARGIN;
    
    // Calculate distance from obstacle center to the line segment
    const dx = toX - fromX;
    const dy = toY - fromY;
    const lengthSquared = dx * dx + dy * dy;
    
    if (lengthSquared === 0) {
      // fromX,fromY and toX,toY are the same point
      // Check if 'from' point is inside or too close to obstacle
      const distFromCenter = Math.sqrt((fromX - obstacle.x) ** 2 + (fromY - obstacle.y) ** 2);
      if (distFromCenter < effectiveRadius) {
        // Push the point out with safety margin
        const pushAngle = Math.atan2(fromY - obstacle.y, fromX - obstacle.x);
        return {
          x: obstacle.x + Math.cos(pushAngle) * effectiveRadius,
          y: obstacle.y + Math.sin(pushAngle) * effectiveRadius,
        };
      }
      return { x: toX, y: toY };
    }
    
    // Vector from 'from' to obstacle center
    const px = obstacle.x - fromX;
    const py = obstacle.y - fromY;
    
    // Project obstacle center onto the line
    const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSquared));
    const closestX = fromX + t * dx;
    const closestY = fromY + t * dy;
    
    // Distance from obstacle center to closest point on line
    const distX = obstacle.x - closestX;
    const distY = obstacle.y - closestY;
    const distance = Math.sqrt(distX * distX + distY * distY);
    
    // If line doesn't intersect warning zone (with safety margin), no adjustment needed
    if (distance >= effectiveRadius) {
      return { x: toX, y: toY };
    }
    
    // Line intersects the warning zone - make it tangent to the circle (with safety margin)
    // We need to find a point that maintains the same distance from 'from' but is tangent to the circle
    
    const segmentLength = Math.sqrt(lengthSquared);
    
    // Vector from obstacle to 'from' point
    const ox = fromX - obstacle.x;
    const oy = fromY - obstacle.y;
    const distFromObstacle = Math.sqrt(ox * ox + oy * oy);
    
    // If 'from' is inside the obstacle or too close, push it out with safety margin
    if (distFromObstacle < effectiveRadius) {
      const pushFactor = effectiveRadius / distFromObstacle;
      fromX = obstacle.x + ox * pushFactor;
      fromY = obstacle.y + oy * pushFactor;
    }
    
    // Calculate tangent points
    // The tangent line from 'from' to the circle
    const angleToObstacle = Math.atan2(obstacle.y - fromY, obstacle.x - fromX);
    const distToObstacle = Math.sqrt((obstacle.x - fromX) ** 2 + (obstacle.y - fromY) ** 2);
    
    // Angle offset for tangent (using law of sines) with effective radius
    const tangentAngle = Math.asin(Math.min(1, effectiveRadius / distToObstacle));
    
    // Original direction
    const originalAngle = Math.atan2(toY - fromY, toX - fromX);
    
    // Determine which tangent point to use (closer to original direction)
    const tangent1Angle = angleToObstacle + tangentAngle;
    const tangent2Angle = angleToObstacle - tangentAngle;
    
    const diff1 = Math.abs(((tangent1Angle - originalAngle + Math.PI) % (2 * Math.PI)) - Math.PI);
    const diff2 = Math.abs(((tangent2Angle - originalAngle + Math.PI) % (2 * Math.PI)) - Math.PI);
    
    const chosenAngle = diff1 < diff2 ? tangent1Angle : tangent2Angle;
    
    // Calculate new end point along the tangent direction
    const newToX = fromX + segmentLength * Math.cos(chosenAngle);
    const newToY = fromY + segmentLength * Math.sin(chosenAngle);
    
    return { x: newToX, y: newToY };
  },

  checkLinkObstacleCollision: (fromX: number, fromY: number, toX: number, toY: number): boolean => {
    const { obstacles } = get();
    
    for (const obstacle of obstacles) {
      // Calculate distance from obstacle center to the line segment
      const dx = toX - fromX;
      const dy = toY - fromY;
      const lengthSquared = dx * dx + dy * dy;
      
      if (lengthSquared === 0) {
        // Single point - check if it's inside obstacle
        const dist = Math.sqrt((fromX - obstacle.x) ** 2 + (fromY - obstacle.y) ** 2);
        if (dist < obstacle.radius) {
          console.log(`⚠️ Point collision at (${fromX.toFixed(0)}, ${fromY.toFixed(0)}) with obstacle at (${obstacle.x}, ${obstacle.y}), dist=${dist.toFixed(2)} < radius=${obstacle.radius}`);
          return true;
        }
        continue;
      }
      
      // Vector from 'from' to obstacle center
      const px = obstacle.x - fromX;
      const py = obstacle.y - fromY;
      
      // Project obstacle center onto the line
      const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSquared));
      const closestX = fromX + t * dx;
      const closestY = fromY + t * dy;
      
      // Distance from obstacle center to closest point on line
      const distX = obstacle.x - closestX;
      const distY = obstacle.y - closestY;
      const distance = Math.sqrt(distX * distX + distY * distY);
      
      // If line intersects obstacle, return true
      if (distance < obstacle.radius) {
        console.log(`⚠️ Line collision from (${fromX.toFixed(0)}, ${fromY.toFixed(0)}) to (${toX.toFixed(0)}, ${toY.toFixed(0)}) with obstacle at (${obstacle.x}, ${obstacle.y}), dist=${distance.toFixed(2)} < radius=${obstacle.radius}`);
        return true;
      }
    }
    
    return false;
  },

  getLinkKey: (jointId: string, connectedJointId: string): string => {
    // Create a consistent key for a link regardless of direction
    return jointId < connectedJointId ? `${jointId}-${connectedJointId}` : `${connectedJointId}-${jointId}`;
  },

  checkRotationPathCollision: (jointX: number, jointY: number, linkLength: number, angleA: number, angleB: number): boolean => {
    // Sample multiple points along the rotation arc to check for collision
    const samples = 10;
    
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = angleA + (angleB - angleA) * t;
      const endX = jointX + Math.cos(angle) * linkLength;
      const endY = jointY + Math.sin(angle) * linkLength;
      
      if (get().checkLinkObstacleCollision(jointX, jointY, endX, endY)) {
        return true;
      }
    }
    
    return false;
  },

  handleTransformCollisions: (): boolean => {
    const { joints, linkCollisionCounts, transformUseLongPath, obstacles } = get();
    const newCollisionCounts = new Map(linkCollisionCounts);
    const collidingLinks: { linkKey: string; jointId: string; connectedJointId: string; collisionCount: number }[] = [];
    
    console.log('🔍 handleTransformCollisions called, checking', joints.length, 'joints against', obstacles.length, 'obstacles');
    
    // Check all links for collisions
    for (const joint of joints) {
      for (const conn of joint.connections) {
        const linkKey = get().getLinkKey(joint.id, conn.jointId);
        const connectedJoint = joints.find(j => j.id === conn.jointId);
        
        if (!connectedJoint) continue;
        
        // Calculate link endpoint using current angle
        const linkEndX = joint.x + Math.cos(joint.angle) * conn.distance;
        const linkEndY = joint.y + Math.sin(joint.angle) * conn.distance;
        
        // Check if link collides with any obstacle
        const hasCollision = get().checkLinkObstacleCollision(joint.x, joint.y, linkEndX, linkEndY);
        
        if (hasCollision) {
          console.log(`💥 Link collision: ${joint.id.slice(-3)}-${conn.jointId.slice(-3)}`);
          const currentCount = newCollisionCounts.get(linkKey) || 0;
          const newCount = currentCount + 1;
          newCollisionCounts.set(linkKey, newCount);
          
          collidingLinks.push({
            linkKey,
            jointId: joint.id,
            connectedJointId: conn.jointId,
            collisionCount: newCount
          });
        } else {
          // Link no longer colliding, reset its count
          newCollisionCounts.delete(linkKey);
        }
      }
    }
    
    // If multiple links colliding, prefer the one with highest count (newest collision)
    if (collidingLinks.length > 0) {
      // Sort by collision count descending
      collidingLinks.sort((a, b) => b.collisionCount - a.collisionCount);
      const primaryCollision = collidingLinks[0];
      
      console.log(`🔴 Collision detected on link ${primaryCollision.linkKey}, collision count: ${primaryCollision.collisionCount}`);
      
      // Apply reversal pattern based on collision count
      const newLongPath = new Set(transformUseLongPath);
      const count = primaryCollision.collisionCount;
      
      // Find the joint chain from fixed joint to this link
      const fixedJoint = joints.find(j => j.constraint.type === 'fixed');
      if (fixedJoint) {
        const chainToCollision = get().getJointChainToTarget(fixedJoint.id, primaryCollision.jointId);
        
        console.log(`Chain to collision (${chainToCollision.length} joints):`, chainToCollision.map(id => id.slice(-3)));
        
        // Max attempts = 2 * chainLength
        const maxAttempts = 2 * chainToCollision.length;
        
        if (count <= maxAttempts) {
          // Determine which joints to reverse based on pattern
          const shouldReverse = get().getReversalPattern(count, chainToCollision.length);
          
          console.log(`Attempt ${count}/${maxAttempts} - Reversal pattern:`, shouldReverse);
          
          // Apply the pattern
          for (let i = 0; i < chainToCollision.length; i++) {
            const jointId = chainToCollision[i];
            if (shouldReverse[i]) {
              if (newLongPath.has(jointId)) {
                newLongPath.delete(jointId); // Toggle off
                console.log(`  Joint ${jointId.slice(-3)}: Toggling OFF long path`);
              } else {
                newLongPath.add(jointId); // Toggle on
                console.log(`  Joint ${jointId.slice(-3)}: Toggling ON long path`);
              }
            }
          }
          
          // Create new poseA from current positions (where collision occurred)
          // This allows joints to "back up" and try the new path
          const { poseB } = get();
          const newPoseA: SavedPose = {
            name: 'Pose A (After collision)',
            joints: joints.map(j => ({
              jointId: j.id,
              x: j.x,
              y: j.y,
              angle: j.angle,
            })),
            timestamp: Date.now(),
          };
          
          console.log('✨ Setting new poseA from collision point, keeping poseB as target');
          console.log('🔄 Stopping and restarting transform with reversed path');
          
          // Stop the current transform and start a new one
          set({ 
            poseA: newPoseA, // New starting point from collision
            // poseB stays the same (original target)
            transformUseLongPath: newLongPath, 
            linkCollisionCounts: newCollisionCounts,
            isTransforming: false // Stop current transform
          });
          
          // Restart transform on next frame with new poseA
          requestAnimationFrame(() => {
            set({ isTransforming: true });
          });
          
          return true; // Collision detected, still trying patterns
        } else {
          // Exhausted all reversal patterns - stop transformation
          console.warn(`❌ Exhausted all collision avoidance attempts for link ${primaryCollision.linkKey}`);
          set({ 
            isTransforming: false, 
            linkCollisionCounts: new Map(),
            transformUseLongPath: new Set()
          });
          return true; // Collision but giving up
        }
      }
      
      set({ transformUseLongPath: newLongPath, linkCollisionCounts: newCollisionCounts });
      return true; // Collision detected
    } else {
      // No collisions, just update counts
      set({ linkCollisionCounts: newCollisionCounts });
      return false; // No collision
    }
  },

  getJointChainToTarget: (startJointId: string, targetJointId: string): string[] => {
    const { joints } = get();
    const visited = new Set<string>();
    const path: string[] = [];
    
    const dfs = (currentId: string): boolean => {
      if (currentId === targetJointId) {
        path.push(currentId);
        return true;
      }
      
      visited.add(currentId);
      const current = joints.find(j => j.id === currentId);
      
      if (!current) return false;
      
      for (const conn of current.connections) {
        if (!visited.has(conn.jointId)) {
          if (dfs(conn.jointId)) {
            path.unshift(currentId);
            return true;
          }
        }
      }
      
      return false;
    };
    
    dfs(startJointId);
    return path;
  },

  getReversalPattern: (collisionCount: number, chainLength: number): boolean[] => {
    // Pattern for which joints to toggle based on collision count
    // Returns array where true means toggle that joint's rotation direction
    const pattern: boolean[] = new Array(chainLength).fill(false);
    
    if (collisionCount === 0 || chainLength === 0) return pattern;
    
    // The colliding joint is at the end of the chain (chainLength - 1)
    // Example chain: [A, B, C] where C-D link collides (C is index 2)
    // 1st: toggle C → [false, false, true]
    // 2nd: toggle C, B → [false, true, true] 
    // 3rd: toggle C → [false, true, false]
    // 4th: toggle A, B, C → [true, true, true]
    // 5th: toggle C → [true, true, false]
    // 6th: toggle B, C → [true, false, false]
    // 7th: would toggle A but we stop (exhausted options)
    
    const collidingJointIndex = chainLength - 1;
    
    // Stop if we've exhausted all possibilities (2 * chainLength attempts)
    if (collisionCount > 2 * chainLength) {
      return pattern; // All zeros - give up
    }
    
    // Pattern: Odd collisions toggle C, even collisions expand backwards
    if (collisionCount % 2 === 1) {
      // Odd: toggle only the colliding joint (C)
      pattern[collidingJointIndex] = true;
    } else {
      // Even: toggle multiple joints expanding backwards
      // 2nd: toggle 2 joints (C, B)
      // 4th: toggle 3 joints (C, B, A)  
      // 6th: toggle 2 joints (C, B)
      
      // Calculate how many joints to toggle
      const cycle = Math.floor(collisionCount / 2);
      
      if (cycle <= chainLength) {
        // Expand backwards: 2nd toggles 2, 4th toggles 3 (full chain), 6th toggles 2
        let numToToggle: number;
        
        if (cycle === chainLength) {
          // Special case: full chain
          numToToggle = chainLength;
        } else if (cycle > chainLength) {
          // After full chain, start reducing from the back
          numToToggle = chainLength - (cycle - chainLength);
        } else {
          // Before full chain, expand
          numToToggle = cycle;
        }
        
        // Toggle from the end backwards
        for (let i = 0; i < numToToggle && i < chainLength; i++) {
          pattern[chainLength - 1 - i] = true;
        }
      }
    }
    
    return pattern;
  },

  projectConstraint: (joint: Joint, anchorX: number, anchorY: number): { x: number; y: number } => {
    const { constraint } = joint;

    if (constraint.type === 'fixed') {
      return { x: anchorX, y: anchorY };
    }

    return { x: joint.x, y: joint.y };
  },

  updateJointAngles: (joints: Joint[]): Joint[] => {
    // Find the fixed joint
    const fixedJoint = joints.find(j => j.constraint.type === 'fixed');
    if (!fixedJoint) {
      // No fixed joint, use default angle calculation
      return joints.map(joint => {
        if (joint.connections.length === 0) return joint;
        const connectedJoint = joints.find(j => j.id === joint.connections[0].jointId);
        if (!connectedJoint) return joint;
        const dx = connectedJoint.x - joint.x;
        const dy = connectedJoint.y - joint.y;
        return { ...joint, angle: Math.atan2(dy, dx) };
      });
    }

    // Build a map of parent relationships starting from fixed joint
    const parentMap = new Map<string, string>();
    const queue = [fixedJoint.id];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const currentJoint = joints.find(j => j.id === currentId);
      if (!currentJoint) continue;

      for (const conn of currentJoint.connections) {
        if (!visited.has(conn.jointId)) {
          parentMap.set(conn.jointId, currentId);
          queue.push(conn.jointId);
        }
      }
    }

    // Now update angles: each joint points away from its parent (or towards children if it's the fixed joint)
    return joints.map(joint => {
      const parentId = parentMap.get(joint.id);
      
      if (joint.id === fixedJoint.id) {
        // Fixed joint: point towards its first child
        if (joint.connections.length > 0) {
          // Find which connection is a child (not a parent, which shouldn't exist for fixed joint)
          const childJoint = joints.find(j => parentMap.get(j.id) === fixedJoint.id);
          if (childJoint) {
            const dx = childJoint.x - joint.x;
            const dy = childJoint.y - joint.y;
            return { ...joint, angle: Math.atan2(dy, dx) };
          }
        }
        return joint;
      } else if (parentId) {
        // Non-fixed joint with a parent
        // Check if this joint has children
        const hasChildren = joints.some(j => parentMap.get(j.id) === joint.id);
        
        if (hasChildren) {
          // Point towards the child
          const childJoint = joints.find(j => parentMap.get(j.id) === joint.id);
          if (childJoint) {
            const dx = childJoint.x - joint.x;
            const dy = childJoint.y - joint.y;
            return { ...joint, angle: Math.atan2(dy, dx) };
          }
        } else {
          // This is a leaf node (end effector), point away from parent
          const parentJoint = joints.find(j => j.id === parentId);
          if (parentJoint) {
            const dx = joint.x - parentJoint.x;
            const dy = joint.y - parentJoint.y;
            return { ...joint, angle: Math.atan2(dy, dx) };
          }
        }
      }
      
      return joint;
    });
  },

  solveFK: (draggedJointId: string, targetX: number, targetY: number, joints: Joint[]): Joint[] => {
    let updatedJoints = [...joints];
    const processed = new Set<string>();
    const queue: string[] = [draggedJointId];

    updatedJoints = updatedJoints.map((joint) =>
      joint.id === draggedJointId
        ? { ...joint, x: targetX, y: targetY }
        : joint
    );
    processed.add(draggedJointId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentJoint = updatedJoints.find((j) => j.id === currentId);
      if (!currentJoint) continue;

      for (const connection of currentJoint.connections) {
        if (processed.has(connection.jointId)) continue;

        const connectedJoint = updatedJoints.find((j) => j.id === connection.jointId);
        if (!connectedJoint) continue;

        const dx = connectedJoint.x - currentJoint.x;
        const dy = connectedJoint.y - currentJoint.y;
        const currentDist = Math.sqrt(dx * dx + dy * dy);

        if (currentDist > 0.001) {
          const ratio = connection.distance / currentDist;
          const newX = currentJoint.x + dx * ratio;
          const newY = currentJoint.y + dy * ratio;

          updatedJoints = updatedJoints.map((joint) =>
            joint.id === connection.jointId
              ? { ...joint, x: newX, y: newY }
              : joint
          );

          processed.add(connection.jointId);
          queue.push(connection.jointId);
        }
      }
    }

    // Update joint angles using the new helper function
    updatedJoints = get().updateJointAngles(updatedJoints);

    return updatedJoints;
  },

  propagateFromJoint: (startJointId: string, startX: number, startY: number, joints: Joint[], excludeJointId?: string): Joint[] => {
    let updatedJoints = [...joints];
    const processed = new Set<string>();
    const queue: string[] = [startJointId];

    if (excludeJointId) {
      processed.add(excludeJointId);
    }

    updatedJoints = updatedJoints.map((joint) =>
      joint.id === startJointId
        ? { ...joint, x: startX, y: startY }
        : joint
    );
    processed.add(startJointId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentJoint = updatedJoints.find((j) => j.id === currentId);
      if (!currentJoint) continue;

      for (const connection of currentJoint.connections) {
        if (processed.has(connection.jointId)) continue;

        const connectedJoint = updatedJoints.find((j) => j.id === connection.jointId);
        if (!connectedJoint) continue;

        const dx = connectedJoint.x - currentJoint.x;
        const dy = connectedJoint.y - currentJoint.y;
        const currentDist = Math.sqrt(dx * dx + dy * dy);

        if (currentDist > 0.001) {
          const ratio = connection.distance / currentDist;
          const newX = currentJoint.x + dx * ratio;
          const newY = currentJoint.y + dy * ratio;

          updatedJoints = updatedJoints.map((joint) =>
            joint.id === connection.jointId
              ? { ...joint, x: newX, y: newY }
              : joint
          );

          processed.add(connection.jointId);
          queue.push(connection.jointId);
        }
      }
    }

    return updatedJoints;
  },

  propagateWithAngles: (startJointId: string, startX: number, startY: number, joints: Joint[]): Joint[] => {
    let updatedJoints = [...joints];
    const processed = new Set<string>();
    const queue: string[] = [startJointId];

    // Set the starting joint position
    updatedJoints = updatedJoints.map((joint) =>
      joint.id === startJointId
        ? { ...joint, x: startX, y: startY }
        : joint
    );
    processed.add(startJointId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentJoint = updatedJoints.find((j) => j.id === currentId);
      if (!currentJoint) continue;

      for (const connection of currentJoint.connections) {
        if (processed.has(connection.jointId)) continue;

        const connectedJoint = updatedJoints.find((j) => j.id === connection.jointId);
        if (!connectedJoint) continue;

        // Use the current joint's angle to determine the position of the connected joint
        const newX = currentJoint.x + Math.cos(currentJoint.angle) * connection.distance;
        const newY = currentJoint.y + Math.sin(currentJoint.angle) * connection.distance;

        updatedJoints = updatedJoints.map((joint) =>
          joint.id === connection.jointId
            ? { ...joint, x: newX, y: newY }
            : joint
        );

        processed.add(connection.jointId);
        queue.push(connection.jointId);
      }
    }

    return updatedJoints;
  },

  solveFABRIK: (chain: Joint[], draggedJointId: string, targetX: number, targetY: number): Joint[] => {
    if (chain.length < 2) return chain;

    const result = chain.map(j => ({ ...j }));
    
    const draggedIndex = result.findIndex(j => j.id === draggedJointId);
    
    let anchorIndex = -1;
    for (let i = 0; i < result.length; i++) {
      if (i !== draggedIndex && result[i].constraint.type === 'fixed') {
        anchorIndex = i;
        break;
      }
    }
    
    if (result[draggedIndex].constraint.type === 'fixed') {
      return get().solveFK(draggedJointId, targetX, targetY, chain);
    }
    
    if (anchorIndex === -1) {
      return chain;
    }

    const anchorPositions = new Map<string, { x: number; y: number }>();
    result.forEach(joint => {
      anchorPositions.set(joint.id, { x: joint.x, y: joint.y });
    });

    const distances: number[] = [];
    for (let i = 0; i < result.length - 1; i++) {
      const connection = result[i].connections.find(c => c.jointId === result[i + 1].id);
      if (connection) {
        distances.push(connection.distance);
      } else {
        const dx = result[i + 1].x - result[i].x;
        const dy = result[i + 1].y - result[i].y;
        distances.push(Math.sqrt(dx * dx + dy * dy));
      }
    }

    const MAX_ITERATIONS = 20;
    const TOLERANCE = 0.1;

    // Get obstacles for avoidance
    const { obstacles } = get();

    for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
      result[draggedIndex].x = targetX;
      result[draggedIndex].y = targetY;

      // Forward pass: from dragged joint towards anchor
      if (draggedIndex < anchorIndex) {
        for (let i = draggedIndex; i < anchorIndex; i++) {
          const dx = result[i + 1].x - result[i].x;
          const dy = result[i + 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i] / dist;
            let newX = result[i].x + dx * ratio;
            let newY = result[i].y + dy * ratio;
            
            // Apply obstacle avoidance
            for (const obstacle of obstacles) {
              const avoided = get().avoidObstacle(result[i].x, result[i].y, newX, newY, obstacle);
              newX = avoided.x;
              newY = avoided.y;
            }
            
            result[i + 1].x = newX;
            result[i + 1].y = newY;
          }

          if (result[i + 1].id !== draggedJointId) {
            const anchor = anchorPositions.get(result[i + 1].id)!;
            const projected = get().projectConstraint(result[i + 1], anchor.x, anchor.y);
            result[i + 1].x = projected.x;
            result[i + 1].y = projected.y;
          }
        }
      } else {
        // Forward pass: from dragged joint towards anchor (backward direction in array)
        for (let i = draggedIndex; i > anchorIndex; i--) {
          const dx = result[i - 1].x - result[i].x;
          const dy = result[i - 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i - 1] / dist;
            let newX = result[i].x + dx * ratio;
            let newY = result[i].y + dy * ratio;
            
            // Apply obstacle avoidance
            for (const obstacle of obstacles) {
              const avoided = get().avoidObstacle(result[i].x, result[i].y, newX, newY, obstacle);
              newX = avoided.x;
              newY = avoided.y;
            }
            
            result[i - 1].x = newX;
            result[i - 1].y = newY;
          }

          if (result[i - 1].id !== draggedJointId) {
            const anchor = anchorPositions.get(result[i - 1].id)!;
            const projected = get().projectConstraint(result[i - 1], anchor.x, anchor.y);
            result[i - 1].x = projected.x;
            result[i - 1].y = projected.y;
          }
        }
      }

      const anchorJoint = result[anchorIndex];
      const anchorAnchor = anchorPositions.get(anchorJoint.id)!;
      const anchorProjected = get().projectConstraint(anchorJoint, anchorAnchor.x, anchorAnchor.y);
      result[anchorIndex].x = anchorProjected.x;
      result[anchorIndex].y = anchorProjected.y;

      // Backward pass: from anchor towards dragged joint
      if (anchorIndex < draggedIndex) {
        for (let i = anchorIndex; i < draggedIndex; i++) {
          const dx = result[i + 1].x - result[i].x;
          const dy = result[i + 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i] / dist;
            let newX = result[i].x + dx * ratio;
            let newY = result[i].y + dy * ratio;
            
            // Apply obstacle avoidance
            for (const obstacle of obstacles) {
              const avoided = get().avoidObstacle(result[i].x, result[i].y, newX, newY, obstacle);
              newX = avoided.x;
              newY = avoided.y;
            }
            
            result[i + 1].x = newX;
            result[i + 1].y = newY;
          }

          if (result[i + 1].id !== draggedJointId) {
            const anchor = anchorPositions.get(result[i + 1].id)!;
            const projected = get().projectConstraint(result[i + 1], anchor.x, anchor.y);
            result[i + 1].x = projected.x;
            result[i + 1].y = projected.y;
          }
        }
      } else {
        // Backward pass: from anchor towards dragged joint (backward direction in array)
        for (let i = anchorIndex; i > draggedIndex; i--) {
          const dx = result[i - 1].x - result[i].x;
          const dy = result[i - 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i - 1] / dist;
            let newX = result[i].x + dx * ratio;
            let newY = result[i].y + dy * ratio;
            
            // Apply obstacle avoidance
            for (const obstacle of obstacles) {
              const avoided = get().avoidObstacle(result[i].x, result[i].y, newX, newY, obstacle);
              newX = avoided.x;
              newY = avoided.y;
            }
            
            result[i - 1].x = newX;
            result[i - 1].y = newY;
          }

          if (result[i - 1].id !== draggedJointId) {
            const anchor = anchorPositions.get(result[i - 1].id)!;
            const projected = get().projectConstraint(result[i - 1], anchor.x, anchor.y);
            result[i - 1].x = projected.x;
            result[i - 1].y = projected.y;
          }
        }
      }

      let maxError = 0;
      for (let i = 0; i < result.length - 1; i++) {
        const dx = result[i + 1].x - result[i].x;
        const dy = result[i + 1].y - result[i].y;
        const currentDist = Math.sqrt(dx * dx + dy * dy);
        const error = Math.abs(currentDist - distances[i]);
        maxError = Math.max(maxError, error);
      }

      if (maxError < TOLERANCE) break;
    }

    // Update joint angles using the new helper function
    const resultWithAngles = get().updateJointAngles(result);
    return resultWithAngles;
  },

  solveIK: (draggedJointId: string, targetX: number, targetY: number, joints: Joint[]): Joint[] => {
    let updatedJoints = [...joints];

    const chains = get().buildKinematicChains(draggedJointId, updatedJoints);

    if (chains.length === 0) {
      return updatedJoints.map((joint) =>
        joint.id === draggedJointId
          ? { ...joint, x: targetX, y: targetY }
          : joint
      );
    }

    const chainsWithAnchors: KinematicChain[] = [];
    const chainsWithoutAnchors: KinematicChain[] = [];

    for (const chain of chains) {
      const hasAnchor = chain.joints.some(
        (j) => j.id !== draggedJointId && j.constraint.type === 'fixed'
      );
      
      if (hasAnchor) {
        chainsWithAnchors.push(chain);
      } else {
        chainsWithoutAnchors.push(chain);
      }
    }

    for (const chain of chainsWithAnchors) {
      const solvedChain = get().solveFABRIK(chain.joints, draggedJointId, targetX, targetY);

      for (const solvedJoint of solvedChain) {
        updatedJoints = updatedJoints.map((joint) =>
          joint.id === solvedJoint.id
            ? { ...joint, x: solvedJoint.x, y: solvedJoint.y, angle: solvedJoint.angle }
            : joint
        );
      }
    }

    const draggedJoint = updatedJoints.find((j) => j.id === draggedJointId);
    if (!draggedJoint) return updatedJoints;

    for (const chain of chainsWithoutAnchors) {
      const connectedJoint = chain.joints.find((j) => j.id !== draggedJointId);
      if (!connectedJoint) continue;

      const anchorChainJointIds = new Set(
        chainsWithAnchors.flatMap((c) => c.joints.map((j) => j.id))
      );

      updatedJoints = get().propagateFromJoint(
        draggedJointId,
        draggedJoint.x,
        draggedJoint.y,
        updatedJoints,
        Array.from(anchorChainJointIds).find((id) => 
          draggedJoint.connections.some((conn) => conn.jointId === id)
        )
      );
    }

    return updatedJoints;
  },

  // PATH PLANNING FUNCTIONS
  addPathPoint: (x: number, y: number) => {
    const { joints, links } = get();
    const endEffector = get().findEndEffector();
    
    if (!endEffector) {
      return; // Can't add path points without an end effector
    }
    
    // Find the fixed joint (start of the chain) and end effector joint
    const fixedJoint = joints.find(j => j.id === endEffector.fixedJointId);
    const endEffectorJoint = joints.find(j => j.id === endEffector.endEffectorId);
    
    if (!fixedJoint || !endEffectorJoint) return;
    
    // Build path from fixed joint to end effector using BFS
    const pathToEndEffector = new Set<string>();
    const parent = new Map<string, string>();
    const queue = [fixedJoint.id];
    const visited = new Set<string>();
    let foundEndEffector = false;
    
    while (queue.length > 0 && !foundEndEffector) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      
      if (currentId === endEffectorJoint.id) {
        foundEndEffector = true;
        break;
      }
      
      const currentJoint = joints.find(j => j.id === currentId);
      if (currentJoint) {
        currentJoint.connections.forEach(conn => {
          if (!visited.has(conn.jointId)) {
            parent.set(conn.jointId, currentId);
            queue.push(conn.jointId);
          }
        });
      }
    }
    
    // Build the path by backtracking from end effector to fixed joint
    if (foundEndEffector) {
      let current = endEffectorJoint.id;
      while (current !== fixedJoint.id) {
        pathToEndEffector.add(current);
        const prev = parent.get(current);
        if (!prev) break;
        current = prev;
      }
      pathToEndEffector.add(fixedJoint.id);
    }
    
    // Calculate sum of link lengths only in the path to end effector
    let radiusLimit = 0;
    for (const link of links) {
      const isInPath = pathToEndEffector.has(link.startJointId) && pathToEndEffector.has(link.endJointId);
      if (isInPath) {
        radiusLimit += link.length;
      }
    }
    
    // Calculate distance from fixed joint to the point
    const dx = x - fixedJoint.x;
    const dy = y - fixedJoint.y;
    const distanceFromFixed = Math.sqrt(dx * dx + dy * dy);
    
    // Only add point if it's within reach
    if (distanceFromFixed <= radiusLimit) {
      set((state) => ({
        drawnPath: [...state.drawnPath, { x, y }],
      }));
    }
    // If outside reach, clamp to the circle boundary
    else {
      const angle = Math.atan2(dy, dx);
      const clampedX = fixedJoint.x + radiusLimit * Math.cos(angle);
      const clampedY = fixedJoint.y + radiusLimit * Math.sin(angle);
      
      set((state) => ({
        drawnPath: [...state.drawnPath, { x: clampedX, y: clampedY }],
      }));
    }
  },

  clearPath: () => {
    set({ drawnPath: [], isDrawingPath: false, isAnimating: false, animationProgress: 0 });
  },

  setIsDrawingPath: (isDrawing: boolean) => {
    set({ isDrawingPath: isDrawing });
  },

  findEndEffector: (): { endEffectorId: string; fixedJointId: string } | null => {
    const { joints, endEffectorId } = get();
    
    // Find the fixed joint
    const fixedJoint = joints.find(j => j.constraint.type === 'fixed');
    
    if (!fixedJoint) return null;
    
    // If user has manually set an end effector, use that
    if (endEffectorId) {
      const endEffector = joints.find(j => j.id === endEffectorId);
      if (endEffector) {
        // Verify they're in the same chain
        const connectedJoints = get().getConnectedJoints(fixedJoint.id, joints);
        
        if (connectedJoints.has(endEffector.id)) {
          return {
            endEffectorId: endEffector.id,
            fixedJointId: fixedJoint.id,
          };
        }
      }
    }
    
    // Otherwise, find all joints with exactly 1 connection (end points)
    const endPoints = joints.filter(j => j.connections.length === 1);
    
    // Find the end point that's NOT the fixed joint
    const endEffector = endPoints.find(j => j.id !== fixedJoint.id);
    
    if (!endEffector) return null;
    
    // Verify they're in the same chain
    const connectedJoints = get().getConnectedJoints(fixedJoint.id, joints);
    
    if (!connectedJoints.has(endEffector.id)) return null;
    
    return {
      endEffectorId: endEffector.id,
      fixedJointId: fixedJoint.id,
    };
  },

  canDrawPath: (): { canDraw: boolean; reason?: string } => {
    const endEffector = get().findEndEffector();
    
    if (!endEffector) {
      return {
        canDraw: false,
        reason: 'Path planning requires:\n\n1. A kinematic chain with ONE FIXED joint\n2. The chain must have a free end-effector (opposite end)\n\nPlease create a chain and set one end as FIXED.',
      };
    }
    
    return { canDraw: true };
  },

  startAnimation: () => {
    const validation = get().canDrawPath();
    
    if (!validation.canDraw) {
      alert(validation.reason);
      return;
    }
    
    const { drawnPath } = get();
    
    if (drawnPath.length < 2) {
      alert('Please draw a path first!\n\nClick and drag on the canvas to draw a path for the end-effector.');
      return;
    }
    
    set({ isAnimating: true, animationProgress: 0 });
    
    // Clear previous rotation history when starting new animation
    get().clearRotationHistory();
  },

  stopAnimation: () => {
    set({ isAnimating: false, animationProgress: 0 });
  },

  updateAnimation: () => {
    const { isAnimating, animationProgress, drawnPath, animationSpeed, joints, isTransforming } = get();
    
    // Pause animation during snap transform
    if (!isAnimating || drawnPath.length < 2 || isTransforming) return;
    
    const endEffector = get().findEndEffector();
    if (!endEffector) {
      get().stopAnimation();
      return;
    }
    
    // Calculate progress along path
    const totalPoints = drawnPath.length;
    const currentIndex = Math.floor(animationProgress);
    const nextIndex = Math.min(currentIndex + 1, totalPoints - 1);
    const t = animationProgress - currentIndex;
    
    // Interpolate between current and next point
    const currentPoint = drawnPath[currentIndex];
    const nextPoint = drawnPath[nextIndex];
    
    const targetX = currentPoint.x + (nextPoint.x - currentPoint.x) * t;
    const targetY = currentPoint.y + (nextPoint.y - currentPoint.y) * t;
    
    // Store previous positions before solving
    const previousJoints = [...joints];
    
    // Solve IK to move end-effector to target
    const updatedJoints = get().solveIK(endEffector.endEffectorId, targetX, targetY, joints);
    
    // Detect snapping during animation
    get().detectSnapping(previousJoints, updatedJoints);
    
    // Update joints
    set({ joints: updatedJoints });
    
    // Record rotation data for this timestep
    get().recordRotationData(animationProgress);
    
    // Update progress
    const newProgress = animationProgress + (0.05 * animationSpeed);
    
    if (newProgress >= totalPoints - 1) {
      set({ animationProgress: 0 }); // Loop animation
    } else {
      set({ animationProgress: newProgress });
    }
  },

  setAnimationSpeed: (speed: number) => {
    set({ animationSpeed: speed });
  },

  setEndEffector: (jointId: string | null) => {
    set({ endEffectorId: jointId });
  },

  updateDefaultEndEffector: () => {
    const { joints } = get();
    
    // Find the fixed joint
    const fixedJoint = joints.find(j => j.constraint.type === 'fixed');
    
    if (!fixedJoint) {
      // No fixed joint, can't auto-set end effector
      return;
    }
    
    // Find the furthest joint from the fixed joint using BFS
    const queue: { id: string; distance: number }[] = [{ id: fixedJoint.id, distance: 0 }];
    const visited = new Set<string>();
    let furthestJoint = fixedJoint.id;
    let maxDistance = 0;
    
    while (queue.length > 0) {
      const current = queue.shift()!;
      
      if (visited.has(current.id)) continue;
      visited.add(current.id);
      
      if (current.distance > maxDistance) {
        maxDistance = current.distance;
        furthestJoint = current.id;
      }
      
      const currentJoint = joints.find(j => j.id === current.id);
      if (currentJoint) {
        currentJoint.connections.forEach(conn => {
          if (!visited.has(conn.jointId)) {
            queue.push({ id: conn.jointId, distance: current.distance + 1 });
          }
        });
      }
    }
    
    // Set the furthest joint as the end effector
    if (furthestJoint !== fixedJoint.id) {
      set({ endEffectorId: furthestJoint });
    }
  },

  setZoom: (zoom: number) => {
    set({ zoom: Math.max(0.1, Math.min(5, zoom)) }); // Clamp between 0.1 and 5
  },

  setPan: (x: number, y: number) => {
    set({ panX: x, panY: y });
  },

  setIsPanning: (isPanning: boolean) => {
    set({ isPanning });
  },

  zoomIn: () => {
    const { zoom } = get();
    set({ zoom: Math.min(5, zoom * 1.2) });
  },

  zoomOut: () => {
    const { zoom } = get();
    set({ zoom: Math.max(0.1, zoom / 1.2) });
  },

  resetView: () => {
    // Center the origin (0,0) at the middle of the screen
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    set({ zoom: 1, panX: centerX, panY: centerY });
  },

  recordRotationData: (timeStep: number) => {
    const { joints, rotationHistory } = get();
    const newData = joints.map(joint => ({
      jointId: joint.id,
      timeStep,
      angle: joint.angle,
    }));
    set({ rotationHistory: [...rotationHistory, ...newData] });
  },

  clearRotationHistory: () => {
    set({ rotationHistory: [] });
  },

  setShowRotationGraph: (show: boolean) => {
    set({ showRotationGraph: show });
  },

  setGridSnap: (snap: boolean) => {
    set({ gridSnap: snap });
  },

  snapToGrid: (x: number, y: number) => {
    const gridSize = 50; // Same as canvas grid size
    return {
      x: Math.round(x / gridSize) * gridSize,
      y: Math.round(y / gridSize) * gridSize,
    };
  },

  loadPreset: () => {
    // Clear existing data first
    set({
      joints: [],
      links: [],
      obstacles: [],
      selectedJointId: null,
      selectedLinkId: null,
      selectedObstacleId: null,
      drawnPath: [],
      isAnimating: false,
      animationProgress: 0,
      rotationHistory: [],
    });

    // Create 5 joints in a horizontal line, each 100px (2 grid units) apart
    const now = Date.now();
    const startX = 0; // Start at origin
    const startY = 0;
    const spacing = 100; // 2 grid units
    
    const jointIds: string[] = [];
    const newJoints: Joint[] = [];
    
    // Create 5 joints
    for (let i = 0; i < 5; i++) {
      const id = `joint-${now + i}`;
      jointIds.push(id);
      
      const joint: Joint = {
        id,
        x: startX + (i * spacing),
        y: startY,
        angle: 0,
        constraint: i === 0 ? { type: 'fixed' } : { type: 'free' }, // First joint is fixed
        parentId: null,
        connections: [],
        isSelected: false,
      };
      newJoints.push(joint);
    }
    
    // Create 4 links connecting the joints
    const newLinks: Link[] = [];
    for (let i = 0; i < 4; i++) {
      const linkId = `link-${now + i}`;
      const startJointId = jointIds[i];
      const endJointId = jointIds[i + 1];
      
      const link: Link = {
        id: linkId,
        startJointId,
        endJointId,
        length: spacing,
        thickness: 8,
      };
      newLinks.push(link);
      
      // Update joint connections
      newJoints[i].connections.push({
        jointId: endJointId,
        distance: spacing,
      });
      newJoints[i + 1].connections.push({
        jointId: startJointId,
        distance: spacing,
      });
    }
    
    // Set the state with the new joints and links
    set({
      joints: newJoints,
      links: newLinks,
      endEffectorId: jointIds[4], // Last joint is the end effector
    });
  },

  clearAll: () => {
    set({
      joints: [],
      links: [],
      obstacles: [],
      selectedJointId: null,
      selectedLinkId: null,
      selectedObstacleId: null,
      drawnPath: [],
      isAnimating: false,
      animationProgress: 0,
      rotationHistory: [],
      endEffectorId: null,
      snappingDetections: [],
      previousJointPositions: new Map(),
    });
  },

  detectSnapping: (previousJoints: Joint[], currentJoints: Joint[]) => {
    const SNAP_THRESHOLD = 10; // pixels - consider it a snap if joint moves more than this
    const detections: { jointId: string; distance: number; jointIndex: number }[] = [];
    
    for (let i = 0; i < currentJoints.length; i++) {
      const current = currentJoints[i];
      const previous = previousJoints.find(j => j.id === current.id);
      
      if (previous) {
        const dx = current.x - previous.x;
        const dy = current.y - previous.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > SNAP_THRESHOLD) {
          detections.push({
            jointId: current.id,
            distance: Math.round(distance),
            jointIndex: i + 1, // 1-based index for display
          });
        }
      }
    }
    
    if (detections.length > 0) {
      const { snappingDetections } = get();
      const newDetections = detections.map(d => ({
        ...d,
        timestamp: Date.now(),
      }));
      
      // Keep only last 10 detections
      const updated = [...newDetections, ...snappingDetections].slice(0, 10);
      set({ snappingDetections: updated });
      
      // Trigger automatic transform from previous pose (A) to snapped pose (B)
      const poseA: SavedPose = {
        name: 'Pose A (Pre-snap)',
        joints: previousJoints.map(j => ({
          jointId: j.id,
          x: j.x,
          y: j.y,
          angle: j.angle,
        })),
        timestamp: Date.now(),
      };
      
      const poseB: SavedPose = {
        name: 'Pose B (Post-snap)',
        joints: currentJoints.map(j => ({
          jointId: j.id,
          x: j.x,
          y: j.y,
          angle: j.angle,
        })),
        timestamp: Date.now(),
      };
      
      console.log('PoseA angles:', poseA.joints.map(j => j.angle.toFixed(4)));
      console.log('PoseB angles:', poseB.joints.map(j => j.angle.toFixed(4)));
      console.log('Setting joints to previousJoints with angles:', previousJoints.map(j => j.angle.toFixed(4)));
      
      // Determine which joints should use long path due to obstacles
      const longPathJoints = new Set<string>();
      
      for (const prevJoint of previousJoints) {
        const currJoint = currentJoints.find(j => j.id === prevJoint.id);
        if (!currJoint || prevJoint.connections.length === 0) continue;
        
        // Normalize angles
        let angleA = prevJoint.angle;
        let angleB = currJoint.angle;
        while (angleA > Math.PI) angleA -= 2 * Math.PI;
        while (angleA < -Math.PI) angleA += 2 * Math.PI;
        while (angleB > Math.PI) angleB -= 2 * Math.PI;
        while (angleB < -Math.PI) angleB += 2 * Math.PI;
        
        // Calculate short path
        let shortDiff = angleB - angleA;
        if (shortDiff > Math.PI) shortDiff -= 2 * Math.PI;
        if (shortDiff < -Math.PI) shortDiff += 2 * Math.PI;
        
        const shortPathEndAngle = angleA + shortDiff;
        
        // Check if short path collides with obstacles
        for (const conn of prevJoint.connections) {
          if (get().checkRotationPathCollision(prevJoint.x, prevJoint.y, conn.distance, angleA, shortPathEndAngle)) {
            longPathJoints.add(prevJoint.id);
            break;
          }
        }
      }
      
      // Set the poses and joints first
      set({ 
        poseA, 
        poseB,
        joints: previousJoints, // Start from the previous pose
        animationSpeed: 0.5, // Slower animation for snap corrections (0.5x normal speed)
        transformUseLongPath: longPathJoints,
        linkCollisionCounts: new Map()
      });
      
      // Start transform on next frame to ensure joints are updated
      requestAnimationFrame(() => {
        set({ isTransforming: true });
      });
    }
    
    return detections;
  },

  clearSnappingDetections: () => {
    set({ snappingDetections: [] });
  },

  savePoseA: () => {
    const { joints } = get();
    const pose: SavedPose = {
      name: 'Pose A',
      joints: joints.map(j => ({
        jointId: j.id,
        x: j.x,
        y: j.y,
        angle: j.angle,
      })),
      timestamp: Date.now(),
    };
    set({ poseA: pose });
  },

  savePoseB: () => {
    const { joints } = get();
    const pose: SavedPose = {
      name: 'Pose B',
      joints: joints.map(j => ({
        jointId: j.id,
        x: j.x,
        y: j.y,
        angle: j.angle,
      })),
      timestamp: Date.now(),
    };
    set({ poseB: pose });
  },

  clearPoses: () => {
    set({ poseA: null, poseB: null, isTransforming: false, transformUseLongPath: new Set(), linkCollisionCounts: new Map() });
  },

  startTransform: () => {
    const { poseA, poseB } = get();
    if (!poseA || !poseB) {
      alert('Please save both Pose A and Pose B first!');
      return;
    }
    set({ isTransforming: true, linkCollisionCounts: new Map() });
  },

  stopTransform: () => {
    set({ isTransforming: false, transformUseLongPath: new Set(), linkCollisionCounts: new Map() });
  },

  updateTransform: () => {
    const { isTransforming, poseA, poseB, joints, animationSpeed, transformUseLongPath } = get();
    
    if (!isTransforming || !poseA || !poseB) return;
    
    // Constant rotation speed: 1 degree per frame (π/180 radians)
    const ROTATION_SPEED = Math.PI / 180 * animationSpeed;
    
    console.log('updateTransform called, ROTATION_SPEED:', ROTATION_SPEED, 'animationSpeed:', animationSpeed);
    
    // Step 1: Update each joint's angle by rotating at constant speed toward target
    let allJointsReached = true;
    let jointsNeedingRotation = 0;
    let updatedJoints = joints.map((joint) => {
      const poseAJoint = poseA.joints.find(p => p.jointId === joint.id);
      const poseBJoint = poseB.joints.find(p => p.jointId === joint.id);
      
      if (!poseAJoint || !poseBJoint) return joint;
      
      // Get target angle
      let angleA = poseAJoint.angle;
      let angleB = poseBJoint.angle;
      
      // Normalize angles to [-π, π]
      while (angleA > Math.PI) angleA -= 2 * Math.PI;
      while (angleA < -Math.PI) angleA += 2 * Math.PI;
      while (angleB > Math.PI) angleB -= 2 * Math.PI;
      while (angleB < -Math.PI) angleB += 2 * Math.PI;
      
      // Calculate both rotation directions from poseA to poseB
      let shortDiff = angleB - angleA;
      if (shortDiff > Math.PI) shortDiff -= 2 * Math.PI;
      if (shortDiff < -Math.PI) shortDiff += 2 * Math.PI;
      
      let longDiff = shortDiff > 0 ? shortDiff - 2 * Math.PI : shortDiff + 2 * Math.PI;
      
      // Use long path if this joint was marked for it
      const useLongPath = transformUseLongPath.has(joint.id);
      const targetDiff = useLongPath ? longDiff : shortDiff;
      
      if (useLongPath) {
        console.log(`Joint ${joint.id.slice(-3)} using LONG PATH: shortDiff=${shortDiff.toFixed(4)}, longDiff=${longDiff.toFixed(4)}, targetDiff=${targetDiff.toFixed(4)}`);
      }
      
      // If there's no rotation needed, skip this joint
      if (Math.abs(targetDiff) < 0.001) {
        return joint;
      }
      
      // Calculate current angle's position along the path from A to B
      let currentAngle = joint.angle;
      while (currentAngle > Math.PI) currentAngle -= 2 * Math.PI;
      while (currentAngle < -Math.PI) currentAngle += 2 * Math.PI;
      
      // Calculate how far we've traveled from A
      let traveledDiff = currentAngle - angleA;
      if (traveledDiff > Math.PI) traveledDiff -= 2 * Math.PI;
      if (traveledDiff < -Math.PI) traveledDiff += 2 * Math.PI;
      
      // Adjust traveled difference based on the chosen path
      if (useLongPath) {
        // Ensure we're measuring along the long path
        if (targetDiff > 0 && traveledDiff < 0) {
          traveledDiff += 2 * Math.PI;
        } else if (targetDiff < 0 && traveledDiff > 0) {
          traveledDiff -= 2 * Math.PI;
        }
      }
      
      // Calculate remaining distance
      const remainingDiff = targetDiff - traveledDiff;
      
      console.log(`Joint ${joint.id}: targetDiff=${targetDiff.toFixed(4)}, traveledDiff=${traveledDiff.toFixed(4)}, remainingDiff=${remainingDiff.toFixed(4)}, ROTATION_SPEED=${ROTATION_SPEED.toFixed(4)}`);
      
      // Check if we've reached the target (within tolerance)
      if (Math.abs(remainingDiff) < ROTATION_SPEED) {
        // Snap to target - this joint is done
        console.log(`Joint ${joint.id.slice(-3)} REACHED target, setting angle to ${angleB}`);
        return {
          ...joint,
          angle: angleB,
        };
      } else {
        // Still rotating - move toward target at constant speed
        allJointsReached = false;
        jointsNeedingRotation++;
        
        const direction = remainingDiff > 0 ? 1 : -1;
        const newAngle = currentAngle + direction * ROTATION_SPEED;
        console.log(`Joint ${joint.id.slice(-3)} rotating: current=${currentAngle.toFixed(4)}, new=${newAngle.toFixed(4)}, target=${angleB.toFixed(4)}, remaining=${remainingDiff.toFixed(4)}`);
        
        return {
          ...joint,
          angle: newAngle,
        };
      }
    });
    
    console.log('Joints needing rotation:', jointsNeedingRotation, 'allJointsReached:', allJointsReached);
    console.log('First joint angle before FK:', updatedJoints[0]?.angle);
    
    // Step 2: Find the base/fixed joint and update its position
    const baseJoint = updatedJoints.find(j => j.constraint.type === 'fixed');
    if (baseJoint) {
      const poseABase = poseA.joints.find(p => p.jointId === baseJoint.id);
      const poseBBase = poseB.joints.find(p => p.jointId === baseJoint.id);
      
      if (poseABase && poseBBase) {
        // Move base joint toward target position at constant speed
        const dx = poseBBase.x - baseJoint.x;
        const dy = poseBBase.y - baseJoint.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const POSITION_SPEED = 2; // pixels per frame
        
        let baseX, baseY;
        if (distance < POSITION_SPEED) {
          // Snap to target
          baseX = poseBBase.x;
          baseY = poseBBase.y;
        } else {
          // Move toward target
          baseX = baseJoint.x + (dx / distance) * POSITION_SPEED;
          baseY = baseJoint.y + (dy / distance) * POSITION_SPEED;
          allJointsReached = false;
        }
        
        // Step 3: Use FK with angles to propagate from base joint, maintaining link lengths
        console.log('Calling propagateWithAngles - angles before:', updatedJoints.map(j => j.angle));
        updatedJoints = get().propagateWithAngles(baseJoint.id, baseX, baseY, updatedJoints);
        console.log('After propagateWithAngles - angles after:', updatedJoints.map(j => j.angle));
        console.log('After FK - First joint angle:', updatedJoints[0]?.angle, 'position:', updatedJoints[0]?.x, updatedJoints[0]?.y);
      }
    }
    
    set({ joints: updatedJoints });
    
    // Check for collisions and adjust rotation directions if needed
    const hasCollision = get().handleTransformCollisions();
    
    if (hasCollision) {
      console.log('🔴 COLLISION DETECTED! Updated transformUseLongPath:', Array.from(get().transformUseLongPath));
    }
    
    console.log('hasCollision:', hasCollision, 'allJointsReached:', allJointsReached);
    
    // Check if transform is complete (only if no collision and all joints reached)
    if (!hasCollision && allJointsReached) {
      console.log('Transform complete!');
      // Transform completed - reset to normal speed and stop
      set({ isTransforming: false, animationSpeed: 1, linkCollisionCounts: new Map() });
    }
    // If there's a collision, progress pauses and the next frame will use updated rotation directions
  },
}));
