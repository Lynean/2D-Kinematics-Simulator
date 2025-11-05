import { useEffect, useRef } from 'react';
import { useKinematicsStore } from '../store/kinematicsStore';
import { X } from 'lucide-react';

export const RotationGraph = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { rotationHistory, joints, showRotationGraph, setShowRotationGraph } = useKinematicsStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (rotationHistory.length === 0) {
      ctx.fillStyle = '#000000';
      ctx.font = '14px IBM Plex Mono';
      ctx.textAlign = 'center';
      ctx.fillText('No rotation data yet. Start an animation to record data.', canvas.width / 2, canvas.height / 2);
      return;
    }

    // Get unique joint IDs
    const jointIds = Array.from(new Set(rotationHistory.map(d => d.jointId)));
    
    // Group data by joint
    const dataByJoint = new Map<string, { timeStep: number; angle: number }[]>();
    jointIds.forEach(id => {
      dataByJoint.set(id, rotationHistory.filter(d => d.jointId === id));
    });

    // Find min/max values for scaling
    const timeSteps = rotationHistory.map(d => d.timeStep);
    const minTime = Math.min(...timeSteps);
    const maxTime = Math.max(...timeSteps);
    
    const angles = rotationHistory.map(d => d.angle);
    const minAngle = Math.min(...angles);
    const maxAngle = Math.max(...angles);

    // Graph dimensions
    const padding = 60;
    const graphWidth = canvas.width - 2 * padding;
    const graphHeight = canvas.height - 2 * padding;

    // Draw axes
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();

    // Draw grid lines
    ctx.strokeStyle = '#E0E0E0';
    ctx.lineWidth = 1;
    const gridLines = 5;
    
    for (let i = 0; i <= gridLines; i++) {
      const y = padding + (graphHeight * i / gridLines);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(canvas.width - padding, y);
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 12px IBM Plex Mono';
    ctx.textAlign = 'center';
    
    // Y-axis label
    ctx.save();
    ctx.translate(20, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Rotation (radians)', 0, 0);
    ctx.restore();
    
    // X-axis label
    ctx.fillText('Time Step', canvas.width / 2, canvas.height - 20);

    // Y-axis tick labels
    ctx.font = '10px IBM Plex Mono';
    ctx.textAlign = 'right';
    for (let i = 0; i <= gridLines; i++) {
      const y = padding + (graphHeight * i / gridLines);
      const value = maxAngle - (maxAngle - minAngle) * i / gridLines;
      ctx.fillText(value.toFixed(2), padding - 10, y + 4);
    }

    // X-axis tick labels
    ctx.textAlign = 'center';
    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const x = padding + (graphWidth * i / xTicks);
      const value = minTime + (maxTime - minTime) * i / xTicks;
      ctx.fillText(value.toFixed(1), x, canvas.height - padding + 20);
    }

    // Color palette for different joints
    const colors = [
      '#FF005C', // Pink
      '#00F0FF', // Cyan
      '#FFEB3B', // Yellow
      '#00FF00', // Green
      '#FF6B00', // Orange
      '#9C27B0', // Purple
      '#2196F3', // Blue
      '#4CAF50', // Green
    ];

    // Draw lines for each joint
    jointIds.forEach((jointId, index) => {
      const data = dataByJoint.get(jointId) || [];
      if (data.length < 2) return;

      const color = colors[index % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();

      data.forEach((point, i) => {
        const x = padding + ((point.timeStep - minTime) / (maxTime - minTime)) * graphWidth;
        const y = canvas.height - padding - ((point.angle - minAngle) / (maxAngle - minAngle)) * graphHeight;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });

      ctx.stroke();
    });

    // Draw legend
    const legendX = canvas.width - padding - 150;
    const legendY = padding + 20;
    const legendItemHeight = 20;

    ctx.font = 'bold 10px IBM Plex Mono';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.fillText('JOINTS:', legendX, legendY);

    jointIds.forEach((jointId, index) => {
      const y = legendY + (index + 1) * legendItemHeight;
      const color = colors[index % colors.length];
      
      // Color box
      ctx.fillStyle = color;
      ctx.fillRect(legendX, y - 8, 12, 12);
      
      // Border
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.strokeRect(legendX, y - 8, 12, 12);
      
      // Joint label
      ctx.fillStyle = '#000000';
      ctx.font = '9px IBM Plex Mono';
      const joint = joints.find(j => j.id === jointId);
      const jointIndex = joint ? joints.indexOf(joint) + 1 : '?';
      const label = `J${jointIndex}`;
      ctx.fillText(label, legendX + 18, y + 2);
    });

  }, [rotationHistory, joints]);

  if (!showRotationGraph) return null;

  return (
    <div className="fixed top-4 right-4 z-50 bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
      <div className="bg-[#FF005C] border-b-4 border-black p-2 flex items-center justify-between">
        <h3 className="font-mono text-sm font-bold text-white">ROTATION GRAPH</h3>
        <button
          onClick={() => setShowRotationGraph(false)}
          className="text-white hover:bg-black hover:text-white transition-colors p-1"
        >
          <X size={16} />
        </button>
      </div>
      <div className="p-4">
        <canvas
          ref={canvasRef}
          width={700}
          height={400}
          className="border-2 border-black"
        />
        <div className="mt-2 text-xs font-mono text-gray-600">
          Data points: {rotationHistory.length} | Joints tracked: {new Set(rotationHistory.map(d => d.jointId)).size}
        </div>
      </div>
    </div>
  );
};
