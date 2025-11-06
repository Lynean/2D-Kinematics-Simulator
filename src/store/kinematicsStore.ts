import { create } from 'zustand';
import { KinematicsState, Joint, Link, Constraint, KinematicChain, PathPoint } from '../types/kinematics';

interface KinematicsStore extends KinematicsState {
  addJoint: (x: number, y: number, parentId: string | null) => void;
  addLink: (startJointId: string, endJointId: string) => void;
  updateJoint: (id: string, updates: Partial<Joint>) => void;
  updateJointConstraint: (id: string, constraint: Constraint) => boolean;
  deleteJoint: (id: string) => void;
  deleteLink: (id: string) => void;
  setSelectedJoint: (id: string | null) => void;
  setSelectedLink: (id: string | null) => void;
  setMode: (mode: KinematicsState['mode']) => void;
  setIsDragging: (isDragging: boolean) => void;
  setIsSimulating: (isSimulating: boolean) => void;
  moveJoint: (id: string, x: number, y: number) => void;
  solveFK: (draggedJointId: string, targetX: number, targetY: number, joints: Joint[]) => Joint[];
  solveIK: (draggedJointId: string, targetX: number, targetY: number, joints: Joint[]) => Joint[];
  buildKinematicChains: (draggedJointId: string, joints: Joint[]) => KinematicChain[];
  solveFABRIK: (chain: Joint[], draggedJointId: string, targetX: number, targetY: number) => Joint[];
  projectConstraint: (joint: Joint, anchorX: number, anchorY: number) => { x: number; y: number };
  hasAnyConstraint: (chain: Joint[]) => boolean;
  isAnchorConstraint: (constraintType: string) => boolean;
  propagateFromJoint: (startJointId: string, startX: number, startY: number, joints: Joint[], excludeJointId?: string) => Joint[];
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
  selectedJointId: null,
  selectedLinkId: null,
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
    const { joints } = get();
    const joint = joints.find((j) => j.id === id);
    
    if (!joint || !joint.isSelected) return;

    if (joint.constraint.type === 'fixed') {
      return;
    }

    const chains = get().buildKinematicChains(id, joints);
    const hasAnyConstrainedJoint = chains.some(chain => get().hasAnyConstraint(chain.joints));

    const updatedJoints = hasAnyConstrainedJoint
      ? get().solveIK(id, targetX, targetY, joints)
      : get().solveFK(id, targetX, targetY, joints);

    set({ joints: updatedJoints });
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

    for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
      result[draggedIndex].x = targetX;
      result[draggedIndex].y = targetY;

      if (draggedIndex < anchorIndex) {
        for (let i = draggedIndex; i < anchorIndex; i++) {
          const dx = result[i + 1].x - result[i].x;
          const dy = result[i + 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i] / dist;
            result[i + 1].x = result[i].x + dx * ratio;
            result[i + 1].y = result[i].y + dy * ratio;
          }

          if (result[i + 1].id !== draggedJointId) {
            const anchor = anchorPositions.get(result[i + 1].id)!;
            const projected = get().projectConstraint(result[i + 1], anchor.x, anchor.y);
            result[i + 1].x = projected.x;
            result[i + 1].y = projected.y;
          }
        }
      } else {
        for (let i = draggedIndex; i > anchorIndex; i--) {
          const dx = result[i - 1].x - result[i].x;
          const dy = result[i - 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i - 1] / dist;
            result[i - 1].x = result[i].x + dx * ratio;
            result[i - 1].y = result[i].y + dy * ratio;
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

      if (anchorIndex < draggedIndex) {
        for (let i = anchorIndex; i < draggedIndex; i++) {
          const dx = result[i + 1].x - result[i].x;
          const dy = result[i + 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i] / dist;
            result[i + 1].x = result[i].x + dx * ratio;
            result[i + 1].y = result[i].y + dy * ratio;
          }

          if (result[i + 1].id !== draggedJointId) {
            const anchor = anchorPositions.get(result[i + 1].id)!;
            const projected = get().projectConstraint(result[i + 1], anchor.x, anchor.y);
            result[i + 1].x = projected.x;
            result[i + 1].y = projected.y;
          }
        }
      } else {
        for (let i = anchorIndex; i > draggedIndex; i--) {
          const dx = result[i - 1].x - result[i].x;
          const dy = result[i - 1].y - result[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist > 0.001) {
            const ratio = distances[i - 1] / dist;
            result[i - 1].x = result[i].x + dx * ratio;
            result[i - 1].y = result[i].y + dy * ratio;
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
    const { isAnimating, animationProgress, drawnPath, animationSpeed, joints } = get();
    
    if (!isAnimating || drawnPath.length < 2) return;
    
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
    
    // Solve IK to move end-effector to target
    const updatedJoints = get().solveIK(endEffector.endEffectorId, targetX, targetY, joints);
    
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
}));
