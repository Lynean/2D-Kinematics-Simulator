import React, { useRef, useEffect, useState } from 'react';
import { useKinematicsStore } from '../store/kinematicsStore';

export const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [linkStart, setLinkStart] = useState<string | null>(null);
  const [panStartPos, setPanStartPos] = useState<{ x: number; y: number } | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  
  const {
    joints,
    links,
    obstacles,
    selectedJointId,
    selectedLinkId,
    selectedObstacleId,
    mode,
    isDragging,
    drawnPath,
    isDrawingPath,
    isAnimating,
    isTransforming,
    endEffectorId,
    zoom,
    panX,
    panY,
    isPanning,
    gridSnap,
    addJoint,
    addLink,
    addObstacle,
    setSelectedJoint,
    setSelectedLink,
    setSelectedObstacle,
    setIsDragging,
    moveJoint,
    moveObstacle,
    addPathPoint,
    setIsDrawingPath,
    updateAnimation,
    updateTransform,
    setEndEffector,
    setPan,
    setIsPanning,
    snapToGrid,
  } = useKinematicsStore();

  // Transform screen coordinates to canvas coordinates
  const screenToCanvas = (screenX: number, screenY: number) => {
    return {
      x: (screenX - panX) / zoom,
      y: (screenY - panY) / zoom,
    };
  };

  // Transform canvas coordinates to screen coordinates
  const canvasToScreen = (canvasX: number, canvasY: number) => {
    return {
      x: canvasX * zoom + panX,
      y: canvasY * zoom + panY,
    };
  };

  // Animation loop
  useEffect(() => {
    if (!isAnimating) return;
    
    let animationFrameId: number;
    
    const animate = () => {
      updateAnimation();
      animationFrameId = requestAnimationFrame(animate);
    };
    
    animationFrameId = requestAnimationFrame(animate);
    
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isAnimating, updateAnimation]);

  // Transform loop
  useEffect(() => {
    if (!isTransforming) return;
    
    let animationFrameId: number;
    
    const animate = () => {
      updateTransform();
      animationFrameId = requestAnimationFrame(animate);
    };
    
    animationFrameId = requestAnimationFrame(animate);
    
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isTransforming, updateTransform]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply transformations
    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    // Draw grid with proper coordinate system
    const gridSize = 50; // 50 pixels = 1 unit in world space
    const startX = Math.floor(-panX / zoom / gridSize) * gridSize;
    const startY = Math.floor(-panY / zoom / gridSize) * gridSize;
    const endX = Math.ceil((canvas.width - panX) / zoom / gridSize) * gridSize;
    const endY = Math.ceil((canvas.height - panY) / zoom / gridSize) * gridSize;
    
    // Draw minor grid lines
    ctx.strokeStyle = '#F0F0F0';
    ctx.lineWidth = 0.5 / zoom;
    for (let i = startX; i <= endX; i += gridSize) {
      if (i === 0) continue; // Skip origin line
      ctx.beginPath();
      ctx.moveTo(i, startY);
      ctx.lineTo(i, endY);
      ctx.stroke();
    }
    for (let i = startY; i <= endY; i += gridSize) {
      if (i === 0) continue; // Skip origin line
      ctx.beginPath();
      ctx.moveTo(startX, i);
      ctx.lineTo(endX, i);
      ctx.stroke();
    }

    // Draw major axes (X and Y)
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2 / zoom;
    
    // Y-axis (vertical)
    ctx.beginPath();
    ctx.moveTo(0, startY);
    ctx.lineTo(0, endY);
    ctx.stroke();
    
    // X-axis (horizontal)
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(endX, 0);
    ctx.stroke();

    // Draw origin indicator
    ctx.fillStyle = '#FF005C';
    ctx.beginPath();
    ctx.arc(0, 0, 5 / zoom, 0, Math.PI * 2);
    ctx.fill();

    // Draw axis labels and grid coordinates
    ctx.save();
    ctx.scale(1 / zoom, 1 / zoom);
    ctx.fillStyle = '#000000';
    ctx.font = '12px IBM Plex Mono';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    
    // X-axis labels
    for (let i = startX; i <= endX; i += gridSize) {
      if (i === 0) continue; // Skip origin
      const coordinate = i / gridSize;
      ctx.fillText(`${coordinate}`, i * zoom, 5);
    }
    
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    
    // Y-axis labels (note: canvas Y increases downward, so we negate for display)
    for (let i = startY; i <= endY; i += gridSize) {
      if (i === 0) continue; // Skip origin
      const coordinate = -(i / gridSize); // Negate Y for standard Cartesian
      ctx.fillText(`${coordinate}`, -5, i * zoom);
    }
    
    // Draw origin label
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FF005C';
    ctx.font = 'bold 14px IBM Plex Mono';
    ctx.fillText('(0, 0)', -5, 5);
    
    // Draw axis labels
    ctx.font = 'bold 16px IBM Plex Mono';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('X', endX * zoom - 20, -5);
    
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('Y', -5, startY * zoom + 20);
    
    ctx.restore();

    // Draw reachable workspace circle when drawing path
    if (mode === 'draw-path' || isDrawingPath) {
      // Find fixed joint and end effector
      const fixedJoint = joints.find(j => j.constraint.type === 'fixed');
      const endEffectorJoint = endEffectorId ? joints.find(j => j.id === endEffectorId) : null;
      
      if (fixedJoint && endEffectorJoint) {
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
        
        if (radiusLimit > 0) {
          // Draw reachable workspace circle
          ctx.strokeStyle = '#00F0FF';
          ctx.lineWidth = 2 / zoom;
          ctx.setLineDash([15 / zoom, 10 / zoom]);
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.arc(fixedJoint.x, fixedJoint.y, radiusLimit, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.setLineDash([]);
        }
      }
    }

    // Draw path if exists
    if (drawnPath.length > 0) {
      ctx.strokeStyle = '#FF005C';
      ctx.lineWidth = 3 / zoom;
      ctx.setLineDash([10 / zoom, 5 / zoom]);
      ctx.beginPath();
      ctx.moveTo(drawnPath[0].x, drawnPath[0].y);
      for (let i = 1; i < drawnPath.length; i++) {
        ctx.lineTo(drawnPath[i].x, drawnPath[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw path points
      drawnPath.forEach((point, index) => {
        ctx.fillStyle = index === 0 ? '#00FF00' : index === drawnPath.length - 1 ? '#FF0000' : '#FF005C';
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4 / zoom, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Draw obstacles
    obstacles.forEach((obstacle) => {
      // Warning zone circle
      ctx.strokeStyle = selectedObstacleId === obstacle.id ? '#FF005C' : '#FF8800';
      ctx.fillStyle = 'rgba(255, 136, 0, 0.1)';
      ctx.lineWidth = 3 / zoom;
      ctx.setLineDash([10 / zoom, 10 / zoom]);
      ctx.beginPath();
      ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Obstacle center point
      ctx.fillStyle = selectedObstacleId === obstacle.id ? '#FF005C' : '#FF0000';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2 / zoom;
      ctx.beginPath();
      ctx.arc(obstacle.x, obstacle.y, 8 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Draw warning icon
      ctx.save();
      ctx.scale(1 / zoom, 1 / zoom);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠', obstacle.x * zoom, obstacle.y * zoom);
      
      // Draw radius label
      ctx.fillStyle = '#FF8800';
      ctx.font = 'bold 9px IBM Plex Mono';
      ctx.fillText(`r=${obstacle.radius.toFixed(0)}`, obstacle.x * zoom, (obstacle.y + obstacle.radius + 15 / zoom) * zoom);
      ctx.restore();
    });

    // Draw links
    links.forEach((link) => {
      const startJoint = joints.find((j) => j.id === link.startJointId);
      const endJoint = joints.find((j) => j.id === link.endJointId);

      if (startJoint && endJoint) {
        const dx = endJoint.x - startJoint.x;
        const dy = endJoint.y - startJoint.y;
        const currentLength = Math.sqrt(dx * dx + dy * dy);

        // Shadow
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = link.thickness / zoom;
        ctx.beginPath();
        ctx.moveTo(startJoint.x + 3 / zoom, startJoint.y + 3 / zoom);
        ctx.lineTo(endJoint.x + 3 / zoom, endJoint.y + 3 / zoom);
        ctx.globalAlpha = 0.3;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Link
        ctx.strokeStyle = selectedLinkId === link.id ? '#FF005C' : '#000000';
        ctx.lineWidth = link.thickness / zoom;
        ctx.beginPath();
        ctx.moveTo(startJoint.x, startJoint.y);
        ctx.lineTo(endJoint.x, endJoint.y);
        ctx.stroke();

        // Draw link length
        const midX = (startJoint.x + endJoint.x) / 2;
        const midY = (startJoint.y + endJoint.y) / 2;
        
        ctx.save();
        ctx.scale(1 / zoom, 1 / zoom);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 10px IBM Plex Mono';
        ctx.textAlign = 'center';
        ctx.fillText(`${currentLength.toFixed(1)}`, midX * zoom, midY * zoom - 5);
        
        const error = Math.abs(currentLength - link.length);
        if (error > 0.5) {
          ctx.fillStyle = '#FF005C';
          ctx.fillText(`Δ${error.toFixed(1)}`, midX * zoom, midY * zoom + 10);
        }
        ctx.restore();
      }
    });

    // Draw joints
    joints.forEach((joint) => {
      const radius = 12 / zoom;
      const shadowOffset = 4 / zoom;
      
      // Shadow
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(joint.x + shadowOffset, joint.y + shadowOffset, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Joint circle
      let fillColor = '#00F0FF';
      
      if (joint.id === endEffectorId) {
        fillColor = '#00FF00'; // Green for end effector
      } else if (joint.isSelected) {
        fillColor = '#FF005C';
      } else if (joint.connections.length >= 2) {
        fillColor = '#FFEB3B';
      }
      
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = (joint.isSelected ? 4 : 3) / zoom;
      
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Draw orientation vector
      if (joint.connections.length > 0) {
        const vectorLength = 30 / zoom;
        const endX = joint.x + vectorLength * Math.cos(joint.angle);
        const endY = joint.y + vectorLength * Math.sin(joint.angle);

        ctx.strokeStyle = '#FF005C';
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.moveTo(joint.x, joint.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Arrow head
        const arrowSize = 8 / zoom;
        const arrowAngle = 0.5;
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - arrowSize * Math.cos(joint.angle - arrowAngle),
          endY - arrowSize * Math.sin(joint.angle - arrowAngle)
        );
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - arrowSize * Math.cos(joint.angle + arrowAngle),
          endY - arrowSize * Math.sin(joint.angle + arrowAngle)
        );
        ctx.stroke();
      }

      // Draw constraint indicator
      if (joint.constraint.type !== 'free') {
        ctx.save();
        ctx.scale(1 / zoom, 1 / zoom);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px IBM Plex Mono';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const symbol = {
          fixed: 'F',
        }[joint.constraint.type];
        ctx.fillText(symbol || '', joint.x * zoom, joint.y * zoom);
        ctx.restore();
      }

      // Draw joint label (J1, J2, J3, etc.)
      const jointIndex = joints.indexOf(joint) + 1;
      ctx.save();
      ctx.scale(1 / zoom, 1 / zoom);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 10px IBM Plex Mono';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`J${jointIndex}`, joint.x * zoom, (joint.y - 18 / zoom) * zoom);
      
      // Draw coordinates (convert to grid units)
      const coordX = (joint.x / 50).toFixed(1);
      const coordY = (-(joint.y / 50)).toFixed(1); // Negate Y for Cartesian
      ctx.font = '9px IBM Plex Mono';
      ctx.fillStyle = '#666666';
      ctx.fillText(`(${coordX}, ${coordY})`, joint.x * zoom, (joint.y - 30 / zoom) * zoom);
      
      ctx.restore();

      // Draw connection count
      if (joint.connections.length > 0) {
        ctx.save();
        ctx.scale(1 / zoom, 1 / zoom);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px IBM Plex Mono';
        ctx.textAlign = 'center';
        ctx.fillText(`${joint.connections.length}`, joint.x * zoom, (joint.y + 20 / zoom) * zoom);
        ctx.restore();
      }
    });

    // Restore context
    ctx.restore();

    // Restore context
    ctx.restore();

    // Draw snap preview when in add-joint mode (not transformed)
    if (mode === 'add-joint' && gridSnap && mousePos) {
      const snapped = snapToGrid(mousePos.x, mousePos.y);
      const screenPos = canvasToScreen(snapped.x, snapped.y);
      
      ctx.strokeStyle = '#FF005C';
      ctx.fillStyle = 'rgba(255, 0, 92, 0.2)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(screenPos.x, screenPos.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Draw coordinate text
      const coordX = (snapped.x / 50).toFixed(1);
      const coordY = (-(snapped.y / 50)).toFixed(1);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 10px IBM Plex Mono';
      ctx.textAlign = 'center';
      ctx.fillText(`(${coordX}, ${coordY})`, screenPos.x, screenPos.y - 20);
    }

    // Draw preview link if in link mode (not transformed)
    if (mode === 'add-link' && linkStart) {
      const startJoint = joints.find((j) => j.id === linkStart);
      if (startJoint) {
        const screenPos = canvasToScreen(startJoint.x, startJoint.y);
        ctx.strokeStyle = '#FF005C';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(screenPos.x, screenPos.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }, [joints, links, obstacles, selectedJointId, selectedLinkId, selectedObstacleId, mode, linkStart, drawnPath, endEffectorId, zoom, panX, panY, canvasToScreen, mousePos, gridSnap, snapToGrid]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPanning) return; // Don't process clicks while panning
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    let { x, y } = screenToCanvas(screenX, screenY);

    // Apply grid snapping for joint and obstacle placement
    if ((mode === 'add-joint' || mode === 'add-obstacle') && gridSnap) {
      const snapped = snapToGrid(x, y);
      x = snapped.x;
      y = snapped.y;
    }

    if (mode === 'add-joint') {
      addJoint(x, y, null);
    } else if (mode === 'add-obstacle') {
      // Default radius of 100 pixels (2 grid units)
      addObstacle(x, y, 100);
    } else if (mode === 'add-link') {
      const clickedJoint = joints.find((joint) => {
        const dx = joint.x - x;
        const dy = joint.y - y;
        return Math.sqrt(dx * dx + dy * dy) < 12 / zoom;
      });

      if (clickedJoint) {
        if (!linkStart) {
          setLinkStart(clickedJoint.id);
        } else {
          if (linkStart !== clickedJoint.id) {
            addLink(linkStart, clickedJoint.id);
          }
          setLinkStart(null);
        }
      }
    } else if (mode === 'select') {
      const clickedJoint = joints.find((joint) => {
        const dx = joint.x - x;
        const dy = joint.y - y;
        return Math.sqrt(dx * dx + dy * dy) < 12 / zoom;
      });

      if (clickedJoint) {
        // Right-click to set as end effector
        if (e.button === 2 || e.ctrlKey) {
          e.preventDefault();
          setEndEffector(clickedJoint.id === endEffectorId ? null : clickedJoint.id);
          return;
        }
        setSelectedJoint(clickedJoint.id);
        return;
      }

      const clickedLink = links.find((link) => {
        const startJoint = joints.find((j) => j.id === link.startJointId);
        const endJoint = joints.find((j) => j.id === link.endJointId);
        if (!startJoint || !endJoint) return false;

        const dx = endJoint.x - startJoint.x;
        const dy = endJoint.y - startJoint.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        const dot = ((x - startJoint.x) * dx + (y - startJoint.y) * dy) / (length * length);
        
        if (dot < 0 || dot > 1) return false;

        const closestX = startJoint.x + dot * dx;
        const closestY = startJoint.y + dot * dy;
        const distance = Math.sqrt((x - closestX) ** 2 + (y - closestY) ** 2);

        return distance < (link.thickness / 2 + 5) / zoom;
      });

      if (clickedLink) {
        setSelectedLink(clickedLink.id);
        return;
      }

      const clickedObstacle = obstacles.find((obstacle) => {
        const dx = obstacle.x - x;
        const dy = obstacle.y - y;
        return Math.sqrt(dx * dx + dy * dy) < obstacle.radius;
      });

      if (clickedObstacle) {
        setSelectedObstacle(clickedObstacle.id);
        return;
      }

      // Clear all selections
      setSelectedJoint(null);
      setSelectedLink(null);
      setSelectedObstacle(null);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const { x, y } = screenToCanvas(screenX, screenY);

    // Shift + Left-click for panning
    if (e.shiftKey && e.button === 0) {
      e.preventDefault();
      setIsPanning(true);
      setPanStartPos({ x: screenX - panX, y: screenY - panY });
      return;
    }

    if (mode === 'draw-path') {
      setIsDrawingPath(true);
      addPathPoint(x, y);
      return;
    }

    if (mode !== 'select' && mode !== 'simulate') return;

    // Check for obstacle click first
    const clickedObstacle = obstacles.find((obstacle) => {
      const dx = obstacle.x - x;
      const dy = obstacle.y - y;
      return Math.sqrt(dx * dx + dy * dy) < 8 / zoom; // Click on center point
    });

    if (clickedObstacle) {
      setSelectedObstacle(clickedObstacle.id);
      setIsDragging(true);
      return;
    }

    const clickedJoint = joints.find((joint) => {
      const dx = joint.x - x;
      const dy = joint.y - y;
      return Math.sqrt(dx * dx + dy * dy) < 12 / zoom;
    });

    if (clickedJoint) {
      setSelectedJoint(clickedJoint.id);
      setIsDragging(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const { x, y } = screenToCanvas(screenX, screenY);

    // Track mouse position for snap preview
    setMousePos({ x, y });

    // Handle panning
    if (isPanning && panStartPos) {
      setPan(screenX - panStartPos.x, screenY - panStartPos.y);
      return;
    }

    if (mode === 'draw-path' && isDrawingPath) {
      // Add point if far enough from last point
      if (drawnPath.length > 0) {
        const lastPoint = drawnPath[drawnPath.length - 1];
        const dx = x - lastPoint.x;
        const dy = y - lastPoint.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 10 / zoom) { // Minimum distance between points
          addPathPoint(x, y);
        }
      }
      return;
    }

    if (!isDragging) return;

    if (selectedObstacleId) {
      moveObstacle(selectedObstacleId, x, y);
      return;
    }

    if (selectedJointId) {
      moveJoint(selectedJointId, x, y);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsDrawingPath(false);
    setIsPanning(false);
    setPanStartPos(null);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault(); // Prevent default context menu
  };

  return (
    <canvas
      ref={canvasRef}
      width={window.innerWidth}
      height={window.innerHeight}
      className="bg-white cursor-crosshair"
      onClick={handleCanvasClick}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onContextMenu={handleContextMenu}
    />
  );
};
