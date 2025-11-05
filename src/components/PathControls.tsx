import React from 'react';
import { useKinematicsStore } from '../store/kinematicsStore';

export const PathControls: React.FC = () => {
  const { animationSpeed, setAnimationSpeed, drawnPath, isAnimating } = useKinematicsStore();

  if (drawnPath.length === 0) return null;

  return (
    <div className="border-4 border-black bg-white/95 backdrop-blur-sm p-4" style={{ boxShadow: '8px 8px 0 #000000' }}>
      <h3 className="text-lg font-bold font-mono mb-3">PATH CONTROLS</h3>
      
      <div className="space-y-3">
        <div>
          <label className="block font-mono text-xs font-bold mb-2">
            SPEED: {animationSpeed.toFixed(1)}x
          </label>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.1"
            value={animationSpeed}
            onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))}
            className="w-full h-3 bg-[#00F0FF] border-2 border-black appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #FF005C 0%, #FF005C ${(animationSpeed / 3) * 100}%, #00F0FF ${(animationSpeed / 3) * 100}%, #00F0FF 100%)`,
            }}
          />
          <div className="flex justify-between font-mono text-[10px] mt-1">
            <span>SLOW</span>
            <span>FAST</span>
          </div>
        </div>

        <div className="border-2 border-black p-2 bg-[#FFEB3B]">
          <p className="font-mono text-xs">
            <strong>POINTS:</strong> {drawnPath.length} | <strong>STATUS:</strong> {isAnimating ? '🔴 ON' : '⚪ OFF'}
          </p>
        </div>
      </div>
    </div>
  );
};
