import React from 'react';
import { Plus, Link2, MousePointer, Play, Pause, Pencil, Trash2, ZoomIn, ZoomOut, Maximize, BarChart3, Grid3x3, AlertTriangle, Layers, X } from 'lucide-react';
import { useKinematicsStore } from '../store/kinematicsStore';

export const Toolbar: React.FC = () => {
  const { 
    mode, 
    isSimulating, 
    isAnimating,
    drawnPath,
    zoom,
    endEffectorId,
    showRotationGraph,
    gridSnap,
    setMode, 
    setIsSimulating,
    startAnimation,
    stopAnimation,
    clearPath,
    canDrawPath,
    zoomIn,
    zoomOut,
    resetView,
    setShowRotationGraph,
    setGridSnap,
    loadPreset,
    clearAll,
  } = useKinematicsStore();

  const buttons = [
    { icon: MousePointer, label: 'SELECT', mode: 'select' as const },
    { icon: Plus, label: 'ADD JOINT', mode: 'add-joint' as const },
    { icon: Link2, label: 'ADD LINK', mode: 'add-link' as const },
    { icon: AlertTriangle, label: 'ADD OBSTACLE', mode: 'add-obstacle' as const },
    { icon: Pencil, label: 'DRAW PATH', mode: 'draw-path' as const },
  ];

  const handleDrawPathClick = () => {
    const validation = canDrawPath();
    if (!validation.canDraw) {
      alert(validation.reason);
      return;
    }
    setMode('draw-path');
  };

  const handleAnimationToggle = () => {
    if (isAnimating) {
      stopAnimation();
    } else {
      startAnimation();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Mode Buttons */}
      <div className="flex gap-2 flex-wrap bg-white/95 backdrop-blur-sm border-4 border-black p-2" style={{ boxShadow: '6px 6px 0 #000000' }}>
        {buttons.map(({ icon: Icon, label, mode: btnMode }) => (
          <button
            key={btnMode}
            onClick={() => btnMode === 'draw-path' ? handleDrawPathClick() : setMode(btnMode)}
            className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
              mode === btnMode
                ? 'bg-[#FF005C] text-white translate-x-1 translate-y-1'
                : 'bg-[#00F0FF] text-black hover:translate-x-1 hover:translate-y-1'
            }`}
            style={{ boxShadow: mode === btnMode ? '3px 3px 0 #000000' : '4px 4px 0 #000000' }}
            title={label}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>

      {/* Animation Controls */}
      {drawnPath.length > 0 && (
        <div className="flex gap-2 bg-white/95 backdrop-blur-sm border-4 border-black p-2" style={{ boxShadow: '6px 6px 0 #000000' }}>
          <button
            onClick={handleAnimationToggle}
            className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
              isAnimating
                ? 'bg-[#FF005C] text-white'
                : 'bg-[#00FF00] text-black'
            } hover:translate-x-1 hover:translate-y-1`}
            style={{ boxShadow: '4px 4px 0 #000000' }}
            title={isAnimating ? "Stop Animation" : "Start Animation"}
          >
            {isAnimating ? <Pause size={18} /> : <Play size={18} />}
          </button>

          <button
            onClick={clearPath}
            className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-[#FFFFFF] text-black hover:translate-x-1 hover:translate-y-1"
            style={{ boxShadow: '4px 4px 0 #000000' }}
            title="Clear Path"
          >
            <Trash2 size={18} />
          </button>
        </div>
      )}

      {/* Simulate and Zoom Controls */}
      <div className="flex gap-2 bg-white/95 backdrop-blur-sm border-4 border-black p-2" style={{ boxShadow: '6px 6px 0 #000000' }}>
        <button
          onClick={() => setIsSimulating(!isSimulating)}
          className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
            isSimulating
              ? 'bg-[#FF005C] text-white'
              : 'bg-[#FFFFFF] text-black'
          } hover:translate-x-1 hover:translate-y-1`}
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title={isSimulating ? "Pause Simulation" : "Start Simulation"}
        >
          {isSimulating ? <Pause size={18} /> : <Play size={18} />}
        </button>

        <button
          onClick={zoomOut}
          className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-[#FFFFFF] text-black hover:translate-x-1 hover:translate-y-1"
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title="Zoom Out"
        >
          <ZoomOut size={18} />
        </button>

        <span className="px-2 py-1 border-2 border-black font-bold font-mono text-xs bg-white">
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={zoomIn}
          className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-[#FFFFFF] text-black hover:translate-x-1 hover:translate-y-1"
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title="Zoom In"
        >
          <ZoomIn size={18} />
        </button>

        <button
          onClick={resetView}
          className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-[#FFFFFF] text-black hover:translate-x-1 hover:translate-y-1"
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title="Reset View"
        >
          <Maximize size={18} />
        </button>

        <button
          onClick={() => setShowRotationGraph(!showRotationGraph)}
          className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
            showRotationGraph 
              ? 'bg-[#FF005C] text-white' 
              : 'bg-[#FFFFFF] text-black hover:translate-x-1 hover:translate-y-1'
          }`}
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title="Toggle Rotation Graph"
        >
          <BarChart3 size={18} />
        </button>

        <button
          onClick={() => setGridSnap(!gridSnap)}
          className={`px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all ${
            gridSnap 
              ? 'bg-[#00FF00] text-black' 
              : 'bg-[#FFFFFF] text-black hover:translate-x-1 hover:translate-y-1'
          }`}
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title={gridSnap ? "Grid Snap: ON" : "Grid Snap: OFF"}
        >
          <Grid3x3 size={18} />
        </button>
      </div>

      {/* Preset and Clear Controls */}
      <div className="flex gap-2 bg-white/95 backdrop-blur-sm border-4 border-black p-2" style={{ boxShadow: '6px 6px 0 #000000' }}>
        <button
          onClick={loadPreset}
          className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-[#FFEB3B] text-black hover:translate-x-1 hover:translate-y-1"
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title="Load 5-Joint Preset"
        >
          <Layers size={18} />
        </button>

        <button
          onClick={clearAll}
          className="px-3 py-2 border-4 border-black font-bold font-mono text-xs transition-all bg-[#FF005C] text-white hover:translate-x-1 hover:translate-y-1"
          style={{ boxShadow: '4px 4px 0 #000000' }}
          title="Clear All"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
};
