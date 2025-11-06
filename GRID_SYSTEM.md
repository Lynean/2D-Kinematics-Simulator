# Grid Coordinate System Implementation

## Overview
The 2D Kinematics Simulator now features a proper Cartesian coordinate system with grid layout, axis labels, and optional grid snapping functionality.

## Coordinate System

### Grid Scale
- **Grid Size**: 50 pixels = 1 unit in world space
- **Origin**: Located at (0, 0) with a red indicator
- **Axes**: 
  - **X-axis**: Horizontal, increases to the right
  - **Y-axis**: Vertical, increases upward (standard Cartesian)

### Coordinate Transformation
The canvas uses a standard computer graphics coordinate system (Y increases downward), but displays coordinates in standard Cartesian format (Y increases upward):

```typescript
// Display coordinates (what users see)
const displayX = canvasX / 50;           // Grid units
const displayY = -(canvasY / 50);        // Negated for Cartesian

// Canvas coordinates (internal)
const canvasX = displayX * 50;
const canvasY = -displayY * 50;          // Negated back
```

## Grid Features

### 1. Visual Grid
- **Minor Grid Lines**: Light gray (#F0F0F0) at every 50 pixels
- **Major Axes**: Bold black lines for X and Y axes
- **Origin Indicator**: Red circle at (0, 0)

### 2. Axis Labels
- **X-axis Labels**: Displayed along the horizontal axis
- **Y-axis Labels**: Displayed along the vertical axis (using Cartesian convention)
- **Axis Names**: "X" and "Y" labels at the ends of axes

### 3. Grid Snapping
- **Toggle**: Grid snap button in toolbar (Grid3x3 icon)
- **Behavior**: When enabled, joints snap to the nearest grid intersection
- **Visual Feedback**: Preview circle shows where joint will be placed
- **Default State**: Enabled (gridSnap: true)

### 4. Joint Coordinates
Each joint displays:
- **Label**: J1, J2, J3, etc.
- **Coordinates**: (x, y) in grid units
- **Format**: One decimal place precision

Example: `J1` at position `(2.0, 3.0)` means:
- 2 units right of origin
- 3 units up from origin
- Actual canvas position: (100, -150)

## Implementation Details

### Store Updates
```typescript
interface KinematicsState {
  // ... existing properties
  gridSnap: boolean;
}

interface KinematicsStore {
  // ... existing methods
  setGridSnap: (snap: boolean) => void;
  snapToGrid: (x: number, y: number) => { x: number; y: number };
}
```

### Grid Snapping Function
```typescript
snapToGrid: (x: number, y: number) => {
  const gridSize = 50;
  return {
    x: Math.round(x / gridSize) * gridSize,
    y: Math.round(y / gridSize) * gridSize,
  };
}
```

### Canvas Drawing Order
1. Grid lines (minor)
2. Axes (major)
3. Origin indicator
4. Axis labels and coordinates
5. Workspace indicators (reachable area)
6. Path
7. Links
8. Joints
9. Snap preview (if applicable)

## Zoom and Pan Integration

The grid system fully supports zoom and pan operations:

### Zoom
- Grid lines scale with zoom level
- Line widths adjust to remain consistent
- Labels remain readable at all zoom levels
- Grid spacing remains proportional

### Pan
- Grid extends infinitely in all directions
- Only visible grid lines are drawn (performance optimization)
- Origin stays at true (0, 0) regardless of pan

### Controls
- **Zoom In**: Toolbar button or mouse wheel
- **Zoom Out**: Toolbar button or mouse wheel
- **Pan**: Shift + Left-click and drag
- **Reset View**: Toolbar button returns to zoom=1, pan=(0,0)

## Usage Examples

### Example 1: Building a Simple Robot Arm
1. Enable grid snap (green button in toolbar)
2. Click at origin (0, 0) to place base joint
3. Click at (3, 0) to place second joint
4. Click at (5, 2) to place end effector
5. Use link mode to connect joints
6. Set base as FIXED constraint

### Example 2: Reading Coordinates
If a joint shows `(4.5, -2.0)`:
- It's 4.5 units (225 pixels) to the right of origin
- It's 2.0 units (100 pixels) below the origin
- Actual canvas coordinates: (225, 100)

## Performance Considerations

### Efficient Grid Drawing
```typescript
// Only draw visible portion
const startX = Math.floor(-panX / zoom / gridSize) * gridSize;
const startY = Math.floor(-panY / zoom / gridSize) * gridSize;
const endX = Math.ceil((canvas.width - panX) / zoom / gridSize) * gridSize;
const endY = Math.ceil((canvas.height - panY) / zoom / gridSize) * gridSize;
```

### Label Optimization
- Labels are only drawn for visible grid lines
- Text rendering uses transformation scaling for crisp display
- Conditional rendering based on zoom level (could be enhanced)

## Future Enhancements

### Potential Improvements
1. **Dynamic Grid Density**: Adjust grid spacing based on zoom level
2. **Coordinate Display Toggle**: Option to show/hide grid coordinates
3. **Custom Grid Size**: Allow users to configure grid spacing
4. **Grid Origin Offset**: Allow users to reposition the origin
5. **Sub-grid Lines**: Minor divisions at higher zoom levels
6. **Polar Grid Mode**: Alternative coordinate system
7. **Measurement Tools**: Distance and angle measurement overlays

### Accessibility
- High contrast mode for grid lines
- Customizable colors
- Grid line thickness options
- Screen reader support for coordinates

## Technical Notes

### Canvas Context Transformations
The implementation uses canvas transformations correctly:
```typescript
ctx.save();
ctx.translate(panX, panY);
ctx.scale(zoom, zoom);
// Draw grid and objects in world coordinates
ctx.restore();
// Draw UI elements in screen coordinates
```

### Coordinate System Consistency
All joints store positions in canvas coordinates (Y down), but:
- Display coordinates use Cartesian convention (Y up)
- FABRIK algorithm works in canvas space
- User sees Cartesian coordinates
- No conversion needed for calculations

## Testing Checklist

- [x] Grid lines render correctly at zoom = 1
- [x] Grid lines scale with zoom
- [x] Axis labels remain readable
- [x] Grid snap works at all zoom levels
- [x] Pan doesn't break coordinate display
- [x] Origin indicator visible
- [x] Joint coordinates display correctly
- [x] Snap preview shows correct position
- [x] Performance acceptable with many grid lines
- [x] All existing features still work

## Conclusion

The grid coordinate system provides a professional, engineering-grade interface for precise kinematic chain construction. Users can now work with exact coordinates, understand spatial relationships clearly, and build mechanisms with predictable dimensions.
