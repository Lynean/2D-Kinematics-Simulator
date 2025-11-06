import React from 'react';
import { Save, Play, Pause, X, RotateCcw } from 'lucide-react';
import { useKinematicsStore } from '../store/kinematicsStore';

export const TransformControls: React.FC = () => {
  const {
    poseA,
    poseB,
    isTransforming,
    savePoseA,
    savePoseB,
    clearPoses,
    startTransform,
    stopTransform,
  } = useKinematicsStore();

  const hasBothPoses = poseA && poseB;

  return (
    <div className="border-4 border-black bg-white/95 backdrop-blur-sm p-4" style={{ boxShadow: '8px 8px 0 #000000' }}>
      <h2 className="text-lg font-bold font-mono mb-3 flex items-center gap-2">
        <RotateCcw size={20} />
        POSE TRANSFORM
      </h2>

      <div className="space-y-3">
        {/* Save Pose Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={savePoseA}
            className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
              poseA ? 'bg-[#00FF00] text-black' : 'bg-[#00F0FF] text-black'
            } hover:translate-x-1 hover:translate-y-1`}
            style={{ boxShadow: '4px 4px 0 #000000' }}
            title="Save current pose as Pose A"
          >
            <div className="flex items-center justify-center gap-1">
              <Save size={14} />
              <span>SAVE A</span>
            </div>
          </button>

          <button
            onClick={savePoseB}
            className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
              poseB ? 'bg-[#00FF00] text-black' : 'bg-[#00F0FF] text-black'
            } hover:translate-x-1 hover:translate-y-1`}
            style={{ boxShadow: '4px 4px 0 #000000' }}
            title="Save current pose as Pose B"
          >
            <div className="flex items-center justify-center gap-1">
              <Save size={14} />
              <span>SAVE B</span>
            </div>
          </button>
        </div>

        {/* Status */}
        {hasBothPoses && (
          <div className="p-2 border-2 border-black bg-[#FFEB3B] font-mono text-xs">
            ✓ Both poses saved! Ready to transform.
          </div>
        )}

        {/* Transform Controls */}
        {hasBothPoses && (
          <>
            <div className="flex gap-2">
              <button
                onClick={isTransforming ? stopTransform : startTransform}
                className={`flex-1 px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
                  isTransforming ? 'bg-[#FF005C] text-white' : 'bg-[#00FF00] text-black'
                } hover:translate-x-1 hover:translate-y-1`}
                style={{ boxShadow: '4px 4px 0 #000000' }}
              >
                <div className="flex items-center justify-center gap-1">
                  {isTransforming ? <Pause size={14} /> : <Play size={14} />}
                  <span>{isTransforming ? 'STOP' : 'PLAY'}</span>
                </div>
              </button>

              <button
                onClick={clearPoses}
                className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-white text-black hover:translate-x-1 hover:translate-y-1"
                style={{ boxShadow: '4px 4px 0 #000000' }}
                title="Clear saved poses"
              >
                <X size={14} />
              </button>
            </div>

            {/* Speed info */}
            <div className="p-2 border-2 border-black bg-gray-100 font-mono text-xs">
              Joints rotate at 1° per frame
            </div>
          </>
        )}

        {/* Instructions */}
        {!hasBothPoses && (
          <div className="p-3 border-2 border-black bg-gray-100 font-mono text-xs">
            <strong>How to use:</strong>
            <ol className="mt-2 space-y-1 list-decimal list-inside">
              <li>Position joints for Pose A</li>
              <li>Click "SAVE A"</li>
              <li>Reposition joints for Pose B</li>
              <li>Click "SAVE B"</li>
              <li>Use slider or play to transform</li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};
