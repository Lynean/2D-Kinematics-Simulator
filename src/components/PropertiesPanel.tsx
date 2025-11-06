import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useKinematicsStore } from '../store/kinematicsStore';
import { ConstraintType } from '../types/kinematics';

export const PropertiesPanel: React.FC = () => {
  const {
    joints,
    links,
    obstacles,
    selectedJointId,
    selectedLinkId,
    selectedObstacleId,
    endEffectorId,
    updateJointConstraint,
    deleteJoint,
    deleteLink,
    deleteObstacle,
    updateObstacle,
    setSelectedJoint,
    setSelectedLink,
    setSelectedObstacle,
    setEndEffector,
  } = useKinematicsStore();

  const selectedJoint = joints.find((j) => j.id === selectedJointId);
  const selectedLink = links.find((l) => l.id === selectedLinkId);
  const selectedObstacle = obstacles.find((o) => o.id === selectedObstacleId);

  const [constraintType, setConstraintType] = useState<ConstraintType>(
    selectedJoint?.constraint.type || 'free'
  );

  // Update local state when selected joint changes
  useEffect(() => {
    if (selectedJoint) {
      setConstraintType(selectedJoint.constraint.type);
    }
  }, [selectedJoint?.id, selectedJoint?.constraint.type]);

  if (!selectedJoint && !selectedLink && !selectedObstacle) {
    return (
      <div className="border-4 border-black bg-white/95 backdrop-blur-sm p-4" style={{ boxShadow: '8px 8px 0 #000000' }}>
        <h2 className="text-xl font-bold font-mono mb-2">PROPERTIES</h2>
        <p className="font-mono text-xs">SELECT A JOINT, LINK OR OBSTACLE TO EDIT</p>
      </div>
    );
  }

  if (selectedObstacle) {
    return (
      <div className="border-4 border-black bg-white/95 backdrop-blur-sm p-4" style={{ boxShadow: '8px 8px 0 #000000' }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold font-mono">OBSTACLE</h2>
          <button
            onClick={() => setSelectedObstacle(null)}
            className="p-1 border-2 border-black hover:bg-gray-100"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 font-mono text-sm">
          <div>
            <p className="font-bold mb-1">POSITION</p>
            <p>X: {(selectedObstacle.x / 50).toFixed(1)} units ({selectedObstacle.x.toFixed(0)}px)</p>
            <p>Y: {(-(selectedObstacle.y / 50)).toFixed(1)} units ({selectedObstacle.y.toFixed(0)}px)</p>
          </div>

          <div>
            <label className="font-bold block mb-1">WARNING RADIUS</label>
            <input
              type="range"
              min="50"
              max="300"
              step="10"
              value={selectedObstacle.radius}
              onChange={(e) => updateObstacle(selectedObstacle.id, { radius: parseInt(e.target.value) })}
              className="w-full"
            />
            <p className="text-xs mt-1">
              {selectedObstacle.radius.toFixed(0)}px ({(selectedObstacle.radius / 50).toFixed(1)} units)
            </p>
          </div>

          <button
            onClick={() => {
              deleteObstacle(selectedObstacle.id);
              setSelectedObstacle(null);
            }}
            className="w-full px-3 py-2 border-4 border-black bg-[#FF005C] text-white font-bold hover:translate-x-1 hover:translate-y-1 transition-transform flex items-center justify-center gap-2"
            style={{ boxShadow: '4px 4px 0 #000000' }}
          >
            <Trash2 size={16} />
            DELETE OBSTACLE
          </button>
        </div>
      </div>
    );
  }

  if (selectedJoint) {
    return (
      <div className="border-4 border-black bg-white/95 backdrop-blur-sm p-4 max-h-[70vh] overflow-y-auto" style={{ boxShadow: '8px 8px 0 #000000' }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold font-mono">JOINT</h2>
          <button
            onClick={() => setSelectedJoint(null)}
            className="p-2 border-2 border-black bg-white hover:bg-[#FF005C] hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block font-mono font-bold text-xs mb-2">POSITION</label>
            <div className="flex gap-2">
              <div className="flex-1">
                <span className="font-mono text-xs">X:</span>
                <input
                  type="number"
                  value={Math.round(selectedJoint.x)}
                  readOnly
                  className="w-full px-3 py-2 border-3 border-black font-mono text-sm bg-[#00F0FF]"
                />
              </div>
              <div className="flex-1">
                <span className="font-mono text-xs">Y:</span>
                <input
                  type="number"
                  value={Math.round(selectedJoint.y)}
                  readOnly
                  className="w-full px-3 py-2 border-3 border-black font-mono text-sm bg-[#00F0FF]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-mono font-bold text-sm mb-2">CONSTRAINT TYPE</label>
            <select
              value={constraintType}
              onChange={(e) => {
                const newType = e.target.value as ConstraintType;
                const success = updateJointConstraint(selectedJoint.id, { type: newType });
                
                // Only update local state if the constraint was successfully applied
                if (success) {
                  setConstraintType(newType);
                }
              }}
              className="w-full px-3 py-2 border-3 border-black font-mono text-sm bg-white"
            >
              <option value="free">FREE</option>
              <option value="fixed">FIXED</option>
            </select>
          </div>

          <div className="p-3 border-2 border-black bg-[#FFEB3B] font-mono text-xs">
            <strong>FREE:</strong> Joint can move freely
            <br />
            <strong>FIXED:</strong> Joint position is locked
            <br />
            <br />
            <strong>⚠️ LIMIT:</strong> Only ONE FIXED joint per chain
          </div>

          {/* End Effector Toggle */}
          <div>
            <label className="block font-mono font-bold text-sm mb-2">END EFFECTOR</label>
            <button
              onClick={() => setEndEffector(selectedJoint.id === endEffectorId ? null : selectedJoint.id)}
              className={`w-full px-4 py-3 border-4 border-black font-bold font-mono transition-all ${
                selectedJoint.id === endEffectorId
                  ? 'bg-[#00FF00] text-black'
                  : 'bg-white text-black hover:bg-[#00F0FF]'
              }`}
              style={{ boxShadow: '4px 4px 0 #000000' }}
            >
              {selectedJoint.id === endEffectorId ? 'UNSET END EFFECTOR' : 'SET AS END EFFECTOR'}
            </button>
            {selectedJoint.id === endEffectorId && (
              <p className="mt-2 font-mono text-xs text-green-700">
                This joint will follow the drawn path during animation
              </p>
            )}
          </div>

          <button
            onClick={() => deleteJoint(selectedJoint.id)}
            className="w-full px-4 py-3 border-4 border-black bg-[#FF005C] text-white font-bold font-mono hover:translate-x-1 hover:translate-y-1 transition-all"
            style={{ boxShadow: '6px 6px 0 #000000' }}
          >
            <div className="flex items-center justify-center gap-2">
              <Trash2 size={20} />
              <span>DELETE JOINT</span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  if (selectedLink) {
    const startJoint = joints.find((j) => j.id === selectedLink.startJointId);
    const endJoint = joints.find((j) => j.id === selectedLink.endJointId);

    return (
      <div className="border-4 border-black bg-white/95 backdrop-blur-sm p-4" style={{ boxShadow: '8px 8px 0 #000000' }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold font-mono">LINK</h2>
          <button
            onClick={() => setSelectedLink(null)}
            className="p-2 border-2 border-black bg-white hover:bg-[#FF005C] hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block font-mono font-bold text-sm mb-2">LENGTH</label>
            <input
              type="number"
              value={Math.round(selectedLink.length)}
              readOnly
              className="w-full px-3 py-2 border-3 border-black font-mono text-sm bg-[#00F0FF]"
            />
          </div>

          <div>
            <label className="block font-mono font-bold text-sm mb-2">CONNECTIONS</label>
            <div className="space-y-2 font-mono text-sm">
              <div className="p-2 border-2 border-black bg-white">
                START: {startJoint?.id.slice(-8)}
              </div>
              <div className="p-2 border-2 border-black bg-white">
                END: {endJoint?.id.slice(-8)}
              </div>
            </div>
          </div>

          <button
            onClick={() => deleteLink(selectedLink.id)}
            className="w-full px-4 py-3 border-4 border-black bg-[#FF005C] text-white font-bold font-mono hover:translate-x-1 hover:translate-y-1 transition-all"
            style={{ boxShadow: '6px 6px 0 #000000' }}
          >
            <div className="flex items-center justify-center gap-2">
              <Trash2 size={20} />
              <span>DELETE LINK</span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  return null;
};
