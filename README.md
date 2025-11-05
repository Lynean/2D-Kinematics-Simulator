# 2D Kinematics Path Planning Simulator

An interactive 2D Forward Kinematics simulator with path planning and animation capabilities using the FABRIK (Forward And Backward Reaching Inverse Kinematics) algorithm.

## Features

- **Interactive Joint & Link Creation**: Build kinematic chains by adding joints and connecting them with links
- **FABRIK IK Solver**: Real-time inverse kinematics solving using the FABRIK algorithm
- **Path Planning**: Draw custom paths for the end effector to follow
- **Animation System**: Animate the kinematic chain following drawn paths
- **Rotation Tracking**: Record and visualize joint rotations over time with interactive graphs
- **Zoom & Pan Controls**: Navigate the canvas with intuitive controls
- **Constraint System**: Set fixed constraints on joints to anchor kinematic chains
- **End Effector Selection**: Manually or automatically select which joint acts as the end effector
- **Neo-Brutalism UI**: Bold, colorful interface with a distinctive design aesthetic

## Tech Stack

- **React 18.3.1** - UI framework
- **TypeScript 5.5.3** - Type-safe development
- **Vite 5.4.2** - Fast build tool and dev server
- **Zustand 4.5.0** - Lightweight state management
- **Tailwind CSS 3.4.1** - Utility-first CSS framework
- **Lucide React** - Icon library

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd FABRIK
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173` (or the port shown in terminal)

## Usage

### Building a Kinematic Chain

1. **Add Joints**: Click "ADD JOINT" and click on the canvas to place joints
2. **Connect Links**: Click "ADD LINK", then click two joints to connect them
3. **Set Fixed Joint**: Select a joint and set its constraint to "FIXED" to anchor the chain

### Drawing and Animating Paths

1. **Select End Effector**: Right-click a joint or use the properties panel to set it as the end effector
2. **Draw Path**: Click "DRAW PATH" and drag on the canvas to draw a path
3. **Animate**: Click "ANIMATE" to watch the end effector follow the path using inverse kinematics
4. **Adjust Speed**: Use the speed slider to control animation speed

### Viewing Rotation Data

1. Click the graph icon (📊) in the toolbar to toggle the rotation graph
2. The graph shows rotation angles for each joint over time during animation
3. Joint labels (J1, J2, etc.) on the canvas correspond to the legend in the graph

### Controls

- **Shift + Left Click + Drag**: Pan the canvas
- **Zoom Controls**: Use +/- buttons or reset view button
- **Right Click on Joint**: Set as end effector
- **Select Mode**: Click joints/links to view and edit their properties

## Project Structure

```
src/
├── components/
│   ├── Canvas.tsx           # Main canvas rendering and interaction
│   ├── Toolbar.tsx          # Top toolbar with mode buttons
│   ├── PropertiesPanel.tsx  # Side panel for editing selected elements
│   ├── InfoPanel.tsx        # Help and instructions panel
│   ├── PathControls.tsx     # Animation controls
│   └── RotationGraph.tsx    # Rotation data visualization
├── store/
│   └── kinematicsStore.ts   # Zustand state management store
├── types/
│   └── kinematics.ts        # TypeScript type definitions
├── App.tsx                  # Main app component
└── main.tsx                 # Entry point
```

## Features in Detail

### FABRIK Algorithm
The Forward And Backward Reaching Inverse Kinematics (FABRIK) algorithm is used to solve inverse kinematics problems efficiently. It maintains link lengths while positioning the end effector at target positions.

### Workspace Constraints
When drawing paths, the system enforces workspace constraints based on the sum of all link lengths in the chain from the fixed joint to the end effector, representing the maximum reachable area.

### Automatic End Effector Selection
When a fixed joint exists, the system automatically selects the furthest joint in the chain as the end effector, which updates whenever links are added.

### Angle Calculation
Joint angles point away from the fixed joint along the chain, making the rotation data intuitive and consistent with the kinematic structure.

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## License

MIT

## Acknowledgments

- FABRIK algorithm: Aristidou, A., & Lasenby, J. (2011)
- Neo-Brutalism design inspiration
- Built with assistance from ChatAndBuild
