import React from 'react';
import { Info } from 'lucide-react';
import { useKinematicsStore } from '../store/kinematicsStore';

export const InfoPanel: React.FC = () => {
  const { gridSnap } = useKinematicsStore();
  
  return (
    <div className="border-4 border-black bg-[#00F0FF]/95 backdrop-blur-sm p-4" style={{ boxShadow: '8px 8px 0 #000000' }}>
      <div className="flex items-start gap-3">
        <Info size={24} className="flex-shrink-0 mt-1" />
        <div className="space-y-2">
          <h2 className="text-lg font-bold font-mono">HOW TO USE</h2>
          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div>
              <p className="font-bold">1. BUILD:</p>
              <p>• Add joints & links</p>
              <p>• Add obstacles (⚠)</p>
              <p>• Set ONE FIXED joint</p>
              <p>• Grid: 50px = 1 unit</p>
            </div>
            <div>
              <p className="font-bold">2. PATH:</p>
              <p>• Draw path mode</p>
              <p>• Click & drag</p>
              <p>• View rotation graph</p>
              <p>• Avoids obstacles!</p>
            </div>
            <div>
              <p className="font-bold">3. CONTROLS:</p>
              <p>• Shift+Drag = Pan</p>
              <p>• Grid Snap: {gridSnap ? '🟢 ON' : '⚪ OFF'}</p>
              <p>• Axes: X (→), Y (↑)</p>
              <p>• Drag obstacles</p>
            </div>
            <div>
              <p className="font-bold">4. COLORS:</p>
              <p>• 🔵 CYAN = Free</p>
              <p>• 🟡 YELLOW = Max</p>
              <p>• 🟢 GREEN = End-Effector</p>
              <p>• 🟠 ORANGE = Obstacle</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
