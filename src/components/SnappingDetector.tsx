import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useKinematicsStore } from '../store/kinematicsStore';

export const SnappingDetector: React.FC = () => {
  const { snappingDetections, clearSnappingDetections } = useKinematicsStore();

  if (snappingDetections.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 border-4 border-black bg-[#FF005C]/95 backdrop-blur-sm p-4 max-w-xs" style={{ boxShadow: '8px 8px 0 #000000', zIndex: 1000 }}>
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
          <AlertTriangle size={20} className="text-white" />
          <h3 className="text-sm font-bold font-mono text-white">SNAP DETECTED</h3>
        </div>
        <button
          onClick={clearSnappingDetections}
          className="p-1 border-2 border-white bg-transparent hover:bg-white/20 text-white"
          title="Clear Detections"
        >
          <X size={16} />
        </button>
      </div>

      <div className="space-y-2">
        {snappingDetections.map((detection, index) => {
          const timeAgo = Math.round((Date.now() - detection.timestamp) / 1000);
          return (
            <div
              key={`${detection.jointId}-${detection.timestamp}`}
              className="border-2 border-white bg-black/30 p-2 font-mono text-xs text-white"
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-bold">Joint J{detection.jointIndex}</div>
                  <div className="opacity-80">Δ {detection.distance}px</div>
                </div>
                <div className="text-xs opacity-60">{timeAgo}s ago</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t-2 border-white/30 text-xs font-mono text-white opacity-80">
        {snappingDetections.length} detection{snappingDetections.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};
