import React from 'react';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { InfoPanel } from './components/InfoPanel';
import { PathControls } from './components/PathControls';
import { RotationGraph } from './components/RotationGraph';
import { SnappingDetector } from './components/SnappingDetector';
import { TransformControls } from './components/TransformControls';
import { Cog } from 'lucide-react';

function App() {
  return (
    <div className="h-screen w-screen overflow-hidden bg-[#FFFFFF] relative">
      {/* Fullscreen Canvas */}
      <div className="absolute inset-0">
        <Canvas />
      </div>

      {/* Header - Floating Top */}
      <header className="absolute top-4 left-4 right-4 border-4 border-black bg-[#FF005C]/95 backdrop-blur-sm p-3 z-10" style={{ boxShadow: '8px 8px 0 #000000' }}>
        <div className="flex items-center gap-3">
          <Cog size={28} className="text-white" />
          <div>
            <h1 className="text-xl font-bold font-mono text-white">
              2D KINEMATICS WITH PATH PLANNING
            </h1>
            <p className="text-white font-mono text-[10px] mt-0.5">
              INTERACTIVE SIMULATOR WITH PATH ANIMATION
            </p>
          </div>
        </div>
      </header>

      {/* Snapping Detector - Floating Top Right */}
      <SnappingDetector />

      {/* Toolbar - Floating Left Side */}
      <div className="absolute top-24 left-4 z-10">
        <Toolbar />
      </div>

      {/* Info Panel - Floating Top Right */}
      <div className="absolute top-24 right-4 z-10 w-80">
        <InfoPanel />
      </div>

      {/* Properties Panel - Floating Right Side */}
      <div className="absolute right-4 top-64 z-10 w-80 max-h-[calc(100vh-420px)] overflow-y-auto">
        <PropertiesPanel />
      </div>

      {/* Path Controls - Floating Bottom Right */}
      <div className="absolute right-4 bottom-16 z-10 w-80">
        <PathControls />
      </div>

      {/* Transform Controls - Floating Bottom Left */}
      <div className="absolute left-4 bottom-16 z-10 w-80">
        <TransformControls />
      </div>

      {/* Footer - Floating Bottom */}
      <footer className="absolute bottom-4 left-4 right-4 border-4 border-black bg-black/95 backdrop-blur-sm p-2 text-center z-10" style={{ boxShadow: '8px 8px 0 #000000' }}>
        <p className="font-mono text-white text-[10px]">
          BUILT WITH CHATANDBUILD // NEO-BRUTALISM DESIGN
        </p>
      </footer>

      {/* Rotation Graph Overlay */}
      <RotationGraph />
    </div>
  );
}

export default App;
