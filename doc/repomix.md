# Directory Structure
```
src/
  components/
    controls/
      GraphInspector.tsx
    GraphControls.tsx
    WorkforceGraph.tsx
  engine/
    systems/
      CameraSystem.ts
    GraphEngine.ts
  store/
    graphStore.ts
  index.css
  types.ts
```

# Files

## File: src/engine/systems/CameraSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { ZoomLevelDef } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';

export class CameraSystem {
    public worldContainer: PIXI.Container;
    private app: PIXI.Application;
    
    currentZoom: number = 0.5;
    targetZoom: number = 0.5;
    zoomCenter = { x: 0, y: 0 };
    lastLevelName = '';
    
    isPanningToTarget = false;
    targetPosition = { x: 0, y: 0 };
    trackingNodeId: string | number | null = null;
    
    // Inertia / Momentum
    velocity = { x: 0, y: 0 };
    friction = 0.92;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
    }

    init() {
        this.zoomCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };

        // Initial set
        this.worldContainer.scale.set(0.5);
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        this.velocity = { x: 0, y: 0 };
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        this.zoomCenter = { x: centerX, y: centerY };
    }

    zoomIn() { this.setZoom(this.currentZoom * 1.5); }
    zoomOut() { this.setZoom(this.currentZoom * 0.7); }
    fitView() { this.setZoom(0.5); this.panTo(0, 0); }

    panTo(x: number, y: number) {
        this.targetPosition = { x, y };
        this.isPanningToTarget = true;
        this.trackingNodeId = null;
        this.velocity = { x: 0, y: 0 };
    }

    trackNode(nodeId: string | number | null) {
        this.trackingNodeId = nodeId;
        if (nodeId !== null) {
            this.isPanningToTarget = false;
            this.velocity = { x: 0, y: 0 };
        }
    }

    pan(dx: number, dy: number) {
        if (dx === 0 && dy === 0) return;
        this.trackingNodeId = null;
        this.isPanningToTarget = false;
        this.velocity = { x: 0, y: 0 };
        this.worldContainer.x += dx;
        this.worldContainer.y += dy;
    }

    update(_dt: number = 1, getNodePosition?: (id: string | number) => {x: number, y: number} | undefined) {
        // 1. Update Zoom
        if (Math.abs(this.currentZoom - this.targetZoom) > 0.001) {
            const lerpFactor = 0.15;
            const newZoom = this.currentZoom + (this.targetZoom - this.currentZoom) * lerpFactor;

            const pivotX = this.trackingNodeId ? this.app.screen.width / 2 : this.zoomCenter.x;
            const pivotY = this.trackingNodeId ? this.app.screen.height / 2 : this.zoomCenter.y;

            const wx = (pivotX - this.worldContainer.x) / this.currentZoom;
            const wy = (pivotY - this.worldContainer.y) / this.currentZoom;

            this.worldContainer.x = pivotX - wx * newZoom;
            this.worldContainer.y = pivotY - wy * newZoom;

            this.currentZoom = newZoom;
            this.worldContainer.scale.set(this.currentZoom);

            this.syncZoomLevel();
        }

        // 2. Update Camera Position (Pan/Track)
        if (this.trackingNodeId !== null && getNodePosition) {
            const pos = getNodePosition(this.trackingNodeId);
            if (pos) {
                const screenW = this.app.screen.width;
                const screenH = this.app.screen.height;

                const targetWCX = (screenW / 2) - pos.x * this.currentZoom;
                const targetWCY = (screenH / 2) - pos.y * this.currentZoom;

                const lerp = 0.1;
                this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
                this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;

                if (Math.abs(targetWCX - this.worldContainer.x) < 0.5) this.worldContainer.x = targetWCX;
                if (Math.abs(targetWCY - this.worldContainer.y) < 0.5) this.worldContainer.y = targetWCY;
            }
        } else if (this.isPanningToTarget) {
            // Auto-pan to specific coordinate
            const targetX = this.app.screen.width / 2 - this.targetPosition.x * this.currentZoom;
            const targetY = this.app.screen.height / 2 - this.targetPosition.y * this.currentZoom;

            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.12;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.12;

            if (Math.abs(targetX - this.worldContainer.x) < 0.5 && Math.abs(targetY - this.worldContainer.y) < 0.5) {
                this.isPanningToTarget = false;
            }
        } else {
            // Inertia / Momentum Panning
            if (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.y) > 0.1) {
                this.worldContainer.x += this.velocity.x;
                this.worldContainer.y += this.velocity.y;
                
                this.velocity.x *= this.friction;
                this.velocity.y *= this.friction;
            } else {
                this.velocity.x = 0;
                this.velocity.y = 0;
            }
        }
    }

    getCurrentZoomLevelDef(): ZoomLevelDef {
        for (const def of Object.values(ZOOM_LEVELS)) {
            if (this.currentZoom >= def.min && this.currentZoom < def.max) {
                return def;
            }
        }
        return ZOOM_LEVELS.CARDS_FULL;
    }
    
    syncZoomLevel() {
        const currentLevelDef = this.getCurrentZoomLevelDef();
        if (currentLevelDef.name !== this.lastLevelName) {
            this.lastLevelName = currentLevelDef.name;
            useGraphStore.getState().setZoomLevel(this.currentZoom);
        }
    }
    
    getWorldTransform() {
        return { x: this.worldContainer.x, y: this.worldContainer.y, scale: this.worldContainer.scale.x };
    }
}
```

## File: src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  overscroll-behavior: none;
  background-color: #0a0c0f;
}

canvas {
  display: block;
}

.blinders-vignette {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 30; /* Above canvas/overlay (0-10), below UI (40-50) */
  opacity: 0;
  transition: opacity 0.3s ease-in-out;
  /* Stronger black gradient for clear visibility */
  background: radial-gradient(
      circle at var(--focus-x, 50%) var(--focus-y, 50%), 
      transparent 150px, 
      rgba(0, 0, 0, 0.6) 300px, 
      rgba(0, 0, 0, 0.95) 100%
  );
  will-change: background-position; /* Optimize repaint */
}

.blinders-vignette.active {
  opacity: 1;
}
```

## File: src/components/controls/GraphInspector.tsx
```typescript
import React from 'react';
import { Sliders, X, RotateCcw, ChevronRight, Zap, Cpu } from 'lucide-react';
import { PhysicsConfig, GroupingField, RenderMode } from '../../types';
import { PhysicsSlider } from './PhysicsSlider';

interface GraphInspectorProps {
    isOpen: boolean;
    onClose: () => void;
    isGroupingEnabled: boolean;
    toggleGrouping: () => void;
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    groupingField: GroupingField;
    setGroupingField: (field: GroupingField) => void;
    renderMode: RenderMode;
    setRenderMode: (mode: RenderMode) => void;
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}

export const GraphInspector: React.FC<GraphInspectorProps> = (props) => {
    return (
        <div
            className={`fixed z-40 bg-[#0f1217]/95 backdrop-blur-xl border-white/10 transition-transform duration-300 ease-out flex flex-col
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[75vh] rounded-t-2xl border-t border-r-0
                ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Left Sidebar logic (overrides mobile) */
                md:top-0 md:bottom-auto md:h-full md:w-[320px] md:rounded-none md:border-r md:border-t-0
                md:translate-y-0
                ${props.isOpen ? 'md:translate-x-0' : 'md:-translate-x-full'}
            `}
        >
            {/* Mobile Drag Handle (Click to close) */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Sliders size={14} className="text-graph-teal" />
                    Graph Inspector
                </h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                {/* Visual Settings */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-graph-teal tracking-widest">Visuals</label>
                    </div>
                    <div className="flex items-center justify-between bg-white/5 p-2 rounded-lg border border-white/5">
                        <div className="flex flex-col">
                            <span className="text-[11px] font-medium text-white">Tunnel Vision</span>
                            <span className="text-[9px] text-gray-500">Focus mode (ADHD friendly)</span>
                        </div>
                        <div
                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isTunnelVisionEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`}
                            onClick={props.toggleTunnelVision}
                        >
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isTunnelVisionEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* Render Mode Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-graph-teal tracking-widest">Rendering Engine</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-white/5 p-1 rounded-lg">
                        <button
                            onClick={() => props.setRenderMode('react')}
                            className={`flex items-center justify-center gap-2 py-2 rounded text-[10px] font-bold transition-all ${
                                props.renderMode === 'react'
                                    ? 'bg-graph-teal text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Cpu size={12} /> REACT
                        </button>
                        <button
                            onClick={() => props.setRenderMode('pixi')}
                            className={`flex items-center justify-center gap-2 py-2 rounded text-[10px] font-bold transition-all ${
                                props.renderMode === 'pixi'
                                    ? 'bg-graph-amber text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Zap size={12} /> GPU / PIXI
                        </button>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* Grouping Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-graph-teal tracking-widest">Grouping</label>
                        <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`} onClick={props.toggleGrouping}>
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>

                    {props.isGroupingEnabled && (
                        <div className="grid grid-cols-2 gap-2">
                            {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                                <button
                                    key={field}
                                    onClick={() => props.setGroupingField(field)}
                                    className={`px-3 py-2 rounded border text-[11px] font-mono transition-all text-left flex items-center justify-between ${
                                        props.groupingField === field
                                            ? 'bg-graph-teal/20 border-graph-teal text-graph-teal'
                                            : 'bg-white/5 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                                >
                                    <span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>
                                    {props.groupingField === field && <ChevronRight size={12} />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="h-px bg-white/10" />

                {/* Physics Section */}
                <div className="space-y-5">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-graph-amber tracking-widest">Physics Engine</label>
                        <button
                            onClick={props.resetPhysics}
                            className="text-[9px] text-white/30 hover:text-white flex items-center gap-1 uppercase tracking-wider"
                        >
                            <RotateCcw size={10} /> Reset
                        </button>
                    </div>

                    <PhysicsSlider
                        label="Gravity"
                        value={props.physics.gravity}
                        min={0} max={2} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('gravity', v)}
                    />
                    <PhysicsSlider
                        label="Repulsion"
                        value={props.physics.repulsion}
                        min={0} max={2} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('repulsion', v)}
                    />
                    <PhysicsSlider
                        label="Collision Radius"
                        value={props.physics.collisionRadius}
                        min={20} max={250} step={5}
                        onChange={(v) => props.handlePhysicsChange('collisionRadius', v)}
                    />
                    <PhysicsSlider
                        label="Friction (Decay)"
                        value={props.physics.friction}
                        min={0.5} max={0.99} step={0.01}
                        onChange={(v) => props.handlePhysicsChange('friction', v)}
                    />
                    <PhysicsSlider
                        label="Group Force"
                        value={props.physics.groupingForce}
                        min={0} max={1} step={0.05}
                        onChange={(v) => props.handlePhysicsChange('groupingForce', v)}
                    />
                    <PhysicsSlider
                        label="Group Distance"
                        value={props.physics.groupDistance}
                        min={50} max={1000} step={50}
                        onChange={(v) => props.handlePhysicsChange('groupDistance', v)}
                    />
                    <PhysicsSlider
                        label="Orbit Speed"
                        value={props.physics.orbitSpeed ?? 1.0}
                        min={0} max={5} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('orbitSpeed', v)}
                    />
                </div>
            </div>

            <div className="p-3 border-t border-white/10 bg-black/20 text-[10px] text-gray-500 font-mono text-center">
                Workforce Graph v2.0 • WebGL + PixiJS
            </div>
        </div>
    );
};
```

## File: src/types.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  type: NodeType;
  status: NodeStatus;
  name: string;
  priority: number;
  progress: number;
  assignees: number;
  heat: number;
  groupId?: string;
  [key: string]: any;
}

export interface EdgeData {
  source: number; // Index in nodes array
  target: number; // Index in nodes array
  strength: number;
}

export interface GroupStats {
  totalNodes: number;
  avgProgress: number;
  avgHeat: number;
}

export interface GroupData {
  id: string;
  name: string;
  color: number; // Hex color
  stats?: GroupStats;
  [key: string]: any;
}

export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
  groups: GroupData[];
}

export interface PhysicsConfig {
  gravity: number;
  friction: number;
  repulsion: number;
  stiffness: number;
  collisionRadius: number;
  groupingForce: number;
  groupDistance: number;
  orbitSpeed: number;
}

export type GroupingField = 'type' | 'status' | 'priority' | 'groupId';

export type RenderMode = 'react' | 'pixi';

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}
```

## File: src/components/GraphControls.tsx
```typescript
import React, { useState } from 'react';
import { useGraphStore } from '../store/graphStore';
import { Settings } from 'lucide-react';
import { PhysicsConfig } from '../types';
import { GraphInspector } from './controls/GraphInspector';

export const GraphControls: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    const isGroupingEnabled = useGraphStore(state => state.isGroupingEnabled);
    const toggleGrouping = useGraphStore(state => state.toggleGrouping);

    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const toggleTunnelVision = useGraphStore(state => state.toggleTunnelVision);

    const renderMode = useGraphStore(state => state.renderMode);
    const setRenderMode = useGraphStore(state => state.setRenderMode);

    const physics = useGraphStore(state => state.physicsConfig);
    const setPhysics = useGraphStore(state => state.setPhysicsConfig);

    const groupingField = useGraphStore(state => state.groupingField);
    const setGroupingField = useGraphStore(state => state.setGroupingField);

    const handlePhysicsChange = (key: keyof PhysicsConfig, value: number) => {
        setPhysics({ [key]: value });
    };

    const resetPhysics = () => {
        setPhysics({
            gravity: 0.3,
            friction: 0.75,
            repulsion: 0.4,
            stiffness: 0.05,
            collisionRadius: 80,
            groupingForce: 0.5,
            groupDistance: 100,
            orbitSpeed: 1.0
        });
    };

    return (
        <>
            <div className="fixed top-4 left-4 z-50 flex gap-2">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`flex items-center gap-2 px-3 py-3 md:py-2 rounded-lg border backdrop-blur-md transition-all shadow-lg text-xs font-bold tracking-wider uppercase ${
                        isOpen
                        ? 'bg-graph-teal/10 border-graph-teal text-graph-teal shadow-[0_0_15px_rgba(56,189,186,0.2)]'
                        : 'bg-graph-panel border-white/10 text-graph-muted hover:border-white/30'
                    }`}
                >
                    <Settings size={14} />
                    <span className="hidden md:inline">Controls</span>
                </button>
            </div>

            <GraphInspector
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                isGroupingEnabled={isGroupingEnabled}
                toggleGrouping={toggleGrouping}
                isTunnelVisionEnabled={isTunnelVisionEnabled}
                toggleTunnelVision={toggleTunnelVision}
                groupingField={groupingField}
                setGroupingField={setGroupingField}
                renderMode={renderMode}
                setRenderMode={setRenderMode}
                physics={physics}
                handlePhysicsChange={handlePhysicsChange}
                resetPhysics={resetPhysics}
            />
        </>
    );
};
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField } from '../types';
import { ZOOM_LEVELS } from '../utils/constants';
import type { GraphEngine } from '../engine/GraphEngine';

interface GraphState {
  // Data
  data: GraphData;
  setData: (data: GraphData) => void;

  // Engine Reference
  engine: GraphEngine | null;
  setEngine: (engine: GraphEngine | null) => void;

  // Viewport State
  zoomLevel: number;
  currentLevelDef: ZoomLevelDef;
  setZoomLevel: (level: number) => void;
  
  // Selection & Interaction
  selectedNodeId: string | number | null;
  hoveredNodeId: string | number | null;
  setSelectedNode: (id: string | number | null) => void;
  setHoveredNode: (id: string | number | null) => void;

  // Controls
  isGroupingEnabled: boolean;
  toggleGrouping: () => void;
  isTunnelVisionEnabled: boolean;
  toggleTunnelVision: () => void;
  renderMode: import('../types').RenderMode;
  setRenderMode: (mode: import('../types').RenderMode) => void;

  // Physics & Advanced Controls
  physicsConfig: PhysicsConfig;
  groupingField: GroupingField;
  setPhysicsConfig: (config: Partial<PhysicsConfig>) => void;
  setGroupingField: (field: GroupingField) => void;

  // Engine Actions (Proxies)
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
}

export const useGraphStore = create<GraphState>((set, get) => ({
  data: { nodes: [], edges: [], groups: [] },
  
  setData: (data) => {
    set({ data });
    // Sync to engine if it exists
    const engine = get().engine;
    if (engine) {
        engine.setData(data);
    }
  },

  engine: null,
  setEngine: (engine) => set({ engine }),

  zoomLevel: 0.5,
  currentLevelDef: ZOOM_LEVELS.BADGES, // Default
  setZoomLevel: (level) => {
    // Calculate new level definition
    let currentDef = ZOOM_LEVELS.CARDS_FULL;
    for (const def of Object.values(ZOOM_LEVELS)) {
        if (level >= def.min && level < def.max) {
            currentDef = def;
            break;
        }
    }
    set({ zoomLevel: level, currentLevelDef: currentDef });
  },

  selectedNodeId: null,
  hoveredNodeId: null,
  
  setSelectedNode: (id) => {
    if (get().selectedNodeId === id) return; // Prevent loop/redundant updates
    set({ selectedNodeId: id });
    // Notify engine to update visuals
    const engine = get().engine;
    if (engine) {
        engine.handleStoreSelectionChange(id);
    }
  },
  
  setHoveredNode: (id) => {
    set({ hoveredNodeId: id });
    // Notify engine to update visuals
    const engine = get().engine;
    if (engine) {
        engine.handleStoreHoverChange(id);
    }
  },

  isGroupingEnabled: true,
  toggleGrouping: () => {
    const newState = !get().isGroupingEnabled;
    set({ isGroupingEnabled: newState });
    const engine = get().engine;
    if (engine) {
        engine.setGroupingEnabled(newState);
    }
  },

  isTunnelVisionEnabled: false,
  toggleTunnelVision: () => {
      set(state => ({ isTunnelVisionEnabled: !state.isTunnelVisionEnabled }));
  },

  renderMode: 'react',
  setRenderMode: (mode) => {
    set({ renderMode: mode });
    const engine = get().engine;
    if (engine) {
        engine.setRenderMode(mode);
    }
  },

  physicsConfig: {
    gravity: 0.15,
    friction: 0.75, // Higher friction (lower value) for better stability
    repulsion: 0.8,
    stiffness: 0.05,
    collisionRadius: 80, // Slightly smaller default to prevent huge spreads
    groupingForce: 0.3,
    groupDistance: 100, // Tighter default group spacing
    orbitSpeed: 1.0
  },

  groupingField: 'groupId',

  setPhysicsConfig: (config) => {
    set((state) => ({ physicsConfig: { ...state.physicsConfig, ...config } }));
    const engine = get().engine;
    if (engine) {
      engine.updatePhysicsConfig(get().physicsConfig);
    }
  },

  setGroupingField: (field) => {
    set({ groupingField: field });
    const engine = get().engine;
    if (engine) {
      engine.setGroupingField(field);
    }
  },

  zoomIn: () => {
    const engine = get().engine;
    if (engine) engine.zoomIn();
  },
  
  zoomOut: () => {
    const engine = get().engine;
    if (engine) engine.zoomOut();
  },
  
  fitView: () => {
    const engine = get().engine;
    if (engine) engine.fitView();
  }
}));
```

## File: src/components/WorkforceGraph.tsx
```typescript
import React, { useEffect, useRef, useCallback } from 'react';
import { GraphEngine } from '../engine/GraphEngine';
import { ZoomControls } from './ZoomControls';
import { GraphControls } from './GraphControls';
import { DevTools } from './DevTools';
import { GraphData } from '../types';
import { Minimap } from './Minimap';
import { useGraphStore } from '../store/graphStore';
import { GraphOverlay } from './GraphOverlay';

export interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export const WorkforceGraph: React.FC<WorkforceGraphProps> = ({ data, className, showUI = true }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const vignetteRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());
    
    const [visibleNodes, setVisibleNodes] = React.useState<typeof data.nodes>([]);
    const lastFilterTime = useRef(0);
    const prevVisibleIds = useRef<string>('');

    const setEngine = useGraphStore(state => state.setEngine);
    const setData = useGraphStore(state => state.setData);
    
    useEffect(() => {
        setData(data);
    }, [data, setData]);

    useEffect(() => {
        if (!containerRef.current) return;
        
        const engine = new GraphEngine(containerRef.current);
        engine.init(data);
        engine.setGroupingEnabled(useGraphStore.getState().isGroupingEnabled);
        engineRef.current = engine;
        setEngine(engine);

        engine.onTick = () => {
            if (!overlayRef.current) return;
            const level = engine.getCurrentZoomLevelDef();
            const detail = level.detail;
            const renderMode = useGraphStore.getState().renderMode;

            // Viewport Culling for React Components
            // We only calculate this if we are in React mode and at a zoom level where cards are visible
            const showMini = detail === 4;
            const showFull = detail === 5;
            const shouldRenderOverlay = renderMode === 'react' && (showMini || showFull);

            const currentNodes = engine.graphData.nodes;

            if (shouldRenderOverlay) {
                const now = Date.now();
                // Throttle the bounding box calculation and state update
                if (now - lastFilterTime.current > 100) {
                    lastFilterTime.current = now;
                    
                    const t = engine.getWorldTransform();
                    const screenW = containerRef.current?.clientWidth || window.innerWidth;
                    const screenH = containerRef.current?.clientHeight || window.innerHeight;
                    
                    // Add padding to prevent pop-in during panning (in world units)
                    const padding = 600; 
                    const worldLeft = (-t.x - padding) / t.scale;
                    const worldTop = (-t.y - padding) / t.scale;
                    const worldRight = (screenW - t.x + padding) / t.scale;
                    const worldBottom = (screenH - t.y + padding) / t.scale;

                    const nextVisibleNodes = currentNodes.filter(n => 
                        n.x >= worldLeft && n.x <= worldRight &&
                        n.y >= worldTop && n.y <= worldBottom
                    );

                    // Sort to ensure stable key generation if needed, but ID string check is enough
                    const ids = nextVisibleNodes.map(n => n.id).sort().join(',');
                    if (ids !== prevVisibleIds.current) {
                        prevVisibleIds.current = ids;
                        setVisibleNodes(nextVisibleNodes);
                    }
                }
            } else {
                // If overlay is hidden or using Pixi render mode, clear React nodes to save memory
                if (prevVisibleIds.current !== '') {
                    prevVisibleIds.current = '';
                    setVisibleNodes([]);
                }
            }
            
            // If Pixi mode is active, hide the entire overlay layer
            if (renderMode === 'pixi') {
                overlayRef.current.style.display = 'none';
                return;
            }
            overlayRef.current.style.display = 'block';
            
            overlayRef.current.style.opacity = (showMini || showFull) ? '1' : '0';
            
            // Direct DOM manipulation for performance
            const mini = overlayRef.current.querySelector('#mini-overlay') as HTMLElement;
            const full = overlayRef.current.querySelector('#full-overlay') as HTMLElement;
            if (mini) mini.style.display = showMini ? 'block' : 'none';
            if (full) full.style.display = showFull ? 'block' : 'none';

            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            // Access state directly for performance in tick loop
            const state = useGraphStore.getState();
            const isTunnel = state.isTunnelVisionEnabled;
            const selectedId = state.selectedNodeId;

            if (vignetteRef.current) {
                if (isTunnel && selectedId) {
                    vignetteRef.current.classList.add('active');
                    const selectedNode = currentNodes.find(n => n.id === selectedId);
                    if (selectedNode) {
                        const screenX = selectedNode.x * t.scale + t.x;
                        const screenY = selectedNode.y * t.scale + t.y;
                        vignetteRef.current.style.setProperty('--focus-x', `${screenX}px`);
                        vignetteRef.current.style.setProperty('--focus-y', `${screenY}px`);
                    }
                } else {
                    vignetteRef.current.classList.remove('active');
                }
            }

            // Sync positions for visible nodes
            currentNodes.forEach((node, index) => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs && (refs.mini || refs.full)) {
                    const transform = `translate(${node.x}px, ${node.y}px)`;

                    let opacity = '0.15';
                    // Base visibility logic: Highlight connected nodes, dim others
                    const isFocused = engine.isNodeFocusedByIndex(index);
                    opacity = isFocused ? '1' : '0.2'; // Slightly brighter dim to allow vignette to do the work

                    if (refs.mini) {
                        refs.mini.style.transform = transform;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = transform;
                        refs.full.style.opacity = opacity;
                    }
                }
            });
        };
        
        const hint = document.getElementById('focus-hint');
        if (hint) {
            hint.style.opacity = '1';
            setTimeout(() => { if(hint) hint.style.opacity = '0'; }, 3000);
        }

        return () => {
            engine.onTick = null;
            setEngine(null);
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    const setNodeRef = useCallback((id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => {
        const existing = nodeRefsMap.current.get(id) || { mini: null, full: null };
        if (type === 'mini') existing.mini = el;
        else existing.full = el;
        
        if (!existing.mini && !existing.full) {
            nodeRefsMap.current.delete(id);
        } else {
            nodeRefsMap.current.set(id, existing);
        }
    }, []);

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono touch-none">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />
            
            <GraphOverlay 
                ref={overlayRef} 
                nodes={visibleNodes} 
                setNodeRef={setNodeRef} 
            />
            
            <div 
                ref={vignetteRef} 
                className="blinders-vignette"
                style={{
                    '--focus-x': '50%',
                    '--focus-y': '50%'
                } as React.CSSProperties} 
            />

            {showUI && (
                <>
                    <GraphControls />
                    <ZoomControls />
                    <DevTools />
                </>
            )}
            <Minimap />
        </div>
    );
};
```

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef } from '../types';
import { COLORS } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;

    // Systems
    groupSystem: GroupSystem;
    physicsSystem: PhysicsSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    
    // Data & Config
    graphData: GraphData;
    physicsConfig: PhysicsConfig;
    groupingField: GroupingField = 'groupId';
    isGroupingEnabled: boolean = true;
    
    // Sync
    public onTick: (() => void) | null = null;
    private isInitialized = false;
    private isDestroyed = false;

    constructor(container: HTMLElement) {
        this.container = container;
        this.app = new PIXI.Application();
        this.graphData = { nodes: [], edges: [], groups: [] };
        
        this.worldContainer = new PIXI.Container();
        this.overlayContainer = new PIXI.Container();

        const state = useGraphStore.getState();
        this.physicsConfig = state.physicsConfig;
        this.groupingField = state.groupingField;
        this.isGroupingEnabled = state.isGroupingEnabled;

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer);

        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app, 
            this.cameraSystem,
            this.hitTestNode.bind(this)
        );
    }
    
    async init(data: GraphData) {
        if (this.isDestroyed) return;

        await this.app.init({
            background: COLORS.bg, 
            resizeTo: this.container,
            antialias: true,
            resolution: Math.max(window.devicePixelRatio, 2),
            autoDensity: true,
        });
        
        if (this.isDestroyed) {
            this.app.destroy(true, { children: true });
            return;
        }

        this.isInitialized = true;
        this.app.canvas.style.width = '100%';
        this.app.canvas.style.height = '100%';
        this.app.canvas.style.touchAction = 'none';
        this.container.appendChild(this.app.canvas);
        this.app.stage.addChild(this.worldContainer);
        // Ensure overlay is always on top
        this.app.stage.addChild(this.overlayContainer);
        
        this.worldContainer.eventMode = 'static';
        this.overlayContainer.eventMode = 'none'; // Click-through

        this.cameraSystem.init();
        this.setData(data);
        this.inputSystem.bindEvents();
        useGraphStore.getState().setZoomLevel(0.5);

        window.addEventListener('resize', () => {
             if (this.isInitialized) this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;
            
            // 1. Physics
            this.physicsSystem.applyPhysics(
                this.graphData, 
                this.groupSystem, 
                this.physicsConfig, 
                this.isGroupingEnabled, 
                this.groupingField
            );
            this.physicsSystem.resolveCollisions(this.graphData, this.physicsConfig);
            this.groupSystem.applyGroupForces(this.physicsConfig);

            // 1.5 Edge Panning
            const edgePan = this.inputSystem.getEdgePanVelocity(this.app.screen.width, this.app.screen.height);
            
            if (edgePan.x !== 0 || edgePan.y !== 0) {
                // Apply momentum force (override velocity smoothly)
                const blend = 0.2;
                this.cameraSystem.velocity.x += (edgePan.x - this.cameraSystem.velocity.x) * blend;
                this.cameraSystem.velocity.y += (edgePan.y - this.cameraSystem.velocity.y) * blend;
                
                this.cameraSystem.trackingNodeId = null;
                this.cameraSystem.isPanningToTarget = false;
            }

            // 2. Camera
            this.cameraSystem.update(1, (id) => {
                const n = this.graphData.nodes.find(node => node.id === id);
                return n ? { x: n.x, y: n.y } : undefined;
            });
            
            // 3. Render
            this.renderSystem.syncSprites(this.graphData.nodes);
            this.renderSystem.render(
                this.graphData, 
                this.groupSystem, 
                this.cameraSystem, 
                this.isGroupingEnabled
            );
            
            this.onTick?.();
        });
    }

    setData(data: GraphData) {
        this.graphData = data;
        this.graphData.nodes.forEach(node => {
            if (typeof node.vx === 'undefined') node.vx = 0;
            if (typeof node.vy === 'undefined') node.vy = 0;
            (node as any).isSleeping = false;
        });

        this.renderSystem.setData(data, (id) => {
            if (!this.inputSystem.isDragging) {
                useGraphStore.getState().setHoveredNode(id);
            }
        });

        this.updateGroupStructure();
        this.warmup();
    }
    
    warmup() {
        const originalGravity = this.physicsConfig.gravity;
        const originalFriction = this.physicsConfig.friction;
        this.physicsConfig.gravity = 1.0; 
        this.physicsConfig.friction = 0.5;

        for (let i = 0; i < 120; i++) {
            this.groupSystem.applyGroupForces(this.physicsConfig);
            this.physicsSystem.applyPhysics(this.graphData, this.groupSystem, this.physicsConfig, this.isGroupingEnabled, this.groupingField);
            this.physicsSystem.resolveCollisions(this.graphData, this.physicsConfig);
        }

        this.physicsConfig.gravity = originalGravity;
        this.physicsConfig.friction = originalFriction;
    }

    updateGroupStructure() {
        this.groupSystem.recomputeGroups(
            this.graphData, 
            this.groupingField, 
            this.isGroupingEnabled, 
            this.physicsConfig.collisionRadius
        );
        this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
    }

    setGroupingEnabled(enabled: boolean) {
        this.isGroupingEnabled = enabled;
        this.updateGroupStructure();
    }

    setGroupingField(field: GroupingField) {
        if (this.groupingField === field) return;
        this.groupingField = field;
        this.updateGroupStructure();
    }

    setRenderMode(mode: import('../types').RenderMode) {
        this.renderSystem.setRenderMode(mode, this.cameraSystem);
    }

    updatePhysicsConfig(config: PhysicsConfig) {
        this.physicsConfig = config;
        this.isGroupingEnabled ? this.updateGroupStructure() : this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
    }

    hitTestNode(x: number, y: number): string | number | null {
        // Delegate to RenderSystem's sprites via basic hit logic or pass to RenderSystem if complex
        // For now, duplicate basic logic here or move hit logic to RenderSystem?
        // Let's implement hit logic here using camera transform and detail level
        const t = this.cameraSystem.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;
        
        const level = this.cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        
        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            const dx = wx - node.x;
            const dy = wy - node.y;
            
            let isHit = false;
            if (detail <= 3) {
                const radius = detail === 1 ? 15 : (detail === 2 ? 25 : 40);
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                if (dx >= -70 && dx <= 70 && dy >= -24 && dy <= 24) isHit = true;
            } else {
                if (dx >= -100 && dx <= 100 && dy >= -50 && dy <= 70) isHit = true;
            }
            if (isHit) return node.id;
        }
        return null;
    }
    
    handleStoreSelectionChange(nodeId: string | number | null) {
        this.cameraSystem.trackNode(nodeId);
        this.renderSystem.updateSelectionState(
            nodeId, 
            useGraphStore.getState().hoveredNodeId, 
            this.graphData.nodes, 
            this.graphData.edges
        );
    }

    handleStoreHoverChange(nodeId: string | number | null) {
        this.renderSystem.updateSelectionState(
            useGraphStore.getState().selectedNodeId, 
            nodeId, 
            this.graphData.nodes, 
            this.graphData.edges
        );
    }
    
    zoomIn() { this.cameraSystem.zoomIn(); }
    zoomOut() { this.cameraSystem.zoomOut(); }
    fitView() { this.cameraSystem.fitView(); }
    panTo(x: number, y: number) { this.cameraSystem.panTo(x, y); }
    getCurrentZoomLevelDef(): ZoomLevelDef { return this.cameraSystem.getCurrentZoomLevelDef(); }
    getWorldTransform() { return this.cameraSystem.getWorldTransform(); }
    get currentZoom() { return this.cameraSystem.currentZoom; }
    get computedGroups() { return this.groupSystem.computedGroups; }
    isNodeFocusedByIndex(index: number) {
        return this.renderSystem.isNodeFocused(index);
    }

    destroy() {
        this.isDestroyed = true;
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```
