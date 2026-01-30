# Directory Structure
```
src/
  components/
    controls/
      GraphInspector.tsx
  engine/
    systems/
      CameraSystem.ts
      GroupSystem.ts
      RenderSystem.ts
    visuals/
      shared.ts
    GraphEngine.ts
  store/
    graphStore.ts
  utils/
    constants.ts
  types.ts
```

# Files

## File: src/engine/visuals/shared.ts
```typescript
import * as PIXI from 'pixi.js';

export const TEXT_STYLES = {
    BASE: { fontFamily: 'Inter, system-ui, sans-serif' },
    TAG: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fontWeight: 'bold' as const, letterSpacing: 1 },
    STATUS: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 8, fill: 0x6b7280 },
    NAME_FULL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '600' as const, fill: 0xffffff },
    NAME_MINI: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '500' as const, fill: 0xffffff },
    LABEL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0x6b7280 },
    VALUE: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0xffffff, fontWeight: '500' as const },
    ICON: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 18 },
    TYPE_MONO: { fontFamily: 'SF Mono, monospace', fontSize: 9, letterSpacing: 1 }
};

export function createCardBg(w: number, h: number, r: number): PIXI.Graphics {
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, r);
    bg.fill({ color: 0x0f1217, alpha: 1 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    return bg;
}

export function createMaskedBar(w: number, h: number, r: number, color: number, isVertical: boolean): PIXI.Container {
    const container = new PIXI.Container();
    const bar = new PIXI.Graphics();
    
    if (isVertical) {
        bar.rect(0, 0, 4, h);
    } else {
        bar.rect(0, 0, w, 4);
    }
    bar.fill({ color });

    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, r);
    mask.fill(0xffffff);
    
    bar.mask = mask;
    container.addChild(mask);
    container.addChild(bar);
    
    return container;
}
```

## File: src/utils/constants.ts
```typescript
export const COLORS = {
  bg: 0x0a0c0f,
  bgLight: 0x1e293b,
  
  // Node type colors
  project: 0x38bdba,    // Teal
  task: 0xf59e42,       // Amber
  person: 0xa78bfa,     // Purple
  milestone: 0x34d399,  // Green
  blocker: 0xef4444,    // Red
  
  // UI colors
  edge: 0x2a3441,
  edgeActive: 0x38bdba,
  guide: 0xffffff,
  text: 0xe8f4f3,
  textMuted: 0x6b7280,
  
  // Heat map gradient
  heatLow: 0x1e3a5f,
  heatMid: 0x38bdba,
  heatHigh: 0xf59e42
};

export const NEBULA_COLORS = {
  void: 0x050505,       // Deepest background
  dust: 0x1e293b,       // Subtle particulate
  nebulaPrimary: 0x312e81, // Deep Indigo
  nebulaSecondary: 0x115e59 // Deep Teal
};

export const CARD_DIMENSIONS = {
  MINI: { w: 140, h: 48, r: 8 },
  FULL: { w: 200, h: 100, r: 8 }
};

export const NODE_HIT_RADII = {
  HEAT: 15,
  DOTS: 25,
  BADGES: 28,
  PADDING: 15
};

export const ZOOM_LEVELS: Record<string, import('../types').ZoomLevelDef> = {
  // Adjusted zoom thresholds to allow seeing stable clusters before details pop in
  HEAT: { min: 0.05, max: 0.2, name: 'HEAT MAP', detail: 1 },
  DOTS: { min: 0.2, max: 0.4, name: 'CLUSTERS', detail: 2 },
  BADGES: { min: 0.4, max: 0.8, name: 'BADGES', detail: 3 },
  CARDS_MINI: { min: 0.8, max: 1.5, name: 'MINI CARDS', detail: 4 },
  CARDS_FULL: { min: 1.5, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};
```

## File: src/components/controls/GraphInspector.tsx
```typescript
import React from 'react';
import { Sliders, X, RotateCcw, ChevronRight, Zap, Cpu } from 'lucide-react';
import { PhysicsConfig, GroupingField, RenderMode } from '../../types';
import { PhysicsSlider } from './PhysicsSlider';
import { useGraphStore } from '../../store/graphStore';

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
    const { cardScale, setCardScale } = useGraphStore(state => ({ cardScale: state.cardScale, setCardScale: state.setCardScale }));
    return (
        <div
            className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
                ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Floating Panel logic */
                md:h-[80vh] md:w-[340px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
                ${props.isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
            `}
        >
            {/* Mobile Drag Handle (Click to close) */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Sliders size={14} className="text-graph-teal" />
                    Graph Inspector
                </h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-7 custom-scrollbar">
                {/* Visual Settings */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Visuals</label>
                    </div>
                    <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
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
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Rendering Engine</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-xl">
                        <button
                            onClick={() => props.setRenderMode('react')}
                            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${
                                props.renderMode === 'react'
                                    ? 'bg-graph-teal text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Cpu size={12} /> REACT
                        </button>
                        <button
                            onClick={() => props.setRenderMode('pixi')}
                            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${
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

                {/* Card Size Section */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Card Scale</label>
                    </div>
                    <PhysicsSlider
                        label="Mini Card"
                        value={cardScale.mini}
                        min={0.5} max={2.0} step={0.1}
                        onChange={(v) => setCardScale({ mini: v })}
                    />
                    <PhysicsSlider
                        label="Full Card"
                        value={cardScale.full}
                        min={0.5} max={2.0} step={0.1}
                        onChange={(v) => setCardScale({ full: v })}
                    />
                </div>

                <div className="h-px bg-white/10" />

                {/* Grouping Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Grouping</label>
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
                                    className={`px-3 py-2.5 rounded-lg border text-[10px] uppercase tracking-wide transition-all text-left flex items-center justify-between ${
                                        props.groupingField === field
                                            ? 'bg-graph-teal/10 border-graph-teal/50 text-graph-teal'
                                            : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'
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
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Physics Engine</label>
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

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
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

export interface CardScaleConfig {
  mini: number;
  full: number;
}

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}
```

## File: src/engine/systems/GroupSystem.ts
```typescript
import { GraphData, NodeData, PhysicsConfig, GroupingField } from '../../types';
import { COLORS } from '../../utils/constants';
import { getHashColor } from '../../utils/helpers';

export interface ComputedGroup {
    id: string;
    label: string;
    color: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    visible: boolean;
    nodes: NodeData[];
}

export class GroupSystem {
    computedGroups: Map<string, ComputedGroup> = new Map();
    visualGroupBounds: Map<string, { x: number, y: number, radius: number }> = new Map();

    recomputeGroups(data: GraphData, groupingField: GroupingField, isGroupingEnabled: boolean, collisionRadius: number) {
        this.computedGroups.clear();
        this.visualGroupBounds.clear();

        if (!isGroupingEnabled) return;

        // 1. Determine all potential groups from the full dataset (ignoring visibility)
        // This ensures the macro-layout (circle slots) remains stable during filtering
        const allKeys = new Set<string>();
        data.nodes.forEach(node => {
            const val = node[groupingField];
            if (val === undefined || val === null || val === '' || String(val) === 'undefined') return;
            allKeys.add(String(val));
        });
        const sortedKeys = Array.from(allKeys).sort();

        // 2. Group *visible* nodes by the selected field
        const tempGroups = new Map<string, NodeData[]>();
        sortedKeys.forEach(k => tempGroups.set(k, []));

        data.nodes.forEach(node => {
            if ((node as any)._isHidden) return;

            const val = node[groupingField];
            if (val === undefined || val === null || val === '' || String(val) === 'undefined') return;
            const key = String(val);
            
            tempGroups.get(key)?.push(node);
        });

        // 3. Calculate Group Centers based on the stable keys
        const groupCount = sortedKeys.length;
        // Increased layout radius to ensure non-overlapping groups with large cards
        const layoutRadius = groupCount > 1 ? Math.max(600, groupCount * 300) : 0;

        sortedKeys.forEach((key, i) => {
            const nodes = tempGroups.get(key)!;

            // Determine Color
            let color = COLORS.project;
            if (groupingField === 'groupId') {
                const def = data.groups.find(g => g.id === key);
                if (def) color = def.color;
            } else if (groupingField === 'type') {
                color = (COLORS as any)[key] || COLORS.task;
            } else {
                color = getHashColor(key);
            }

            // Calculate Group Position (Circular Layout)
            const angle = (i / groupCount) * Math.PI * 2;
            const cx = groupCount === 1 ? 0 : Math.cos(angle) * layoutRadius;
            const cy = groupCount === 1 ? 0 : Math.sin(angle) * layoutRadius;

            // Use current collision radius to determine group size
            const nodeRadius = collisionRadius || 80;
            // Keep a minimal radius for empty groups to maintain the force graph structure
            // This prevents "collapse" of the slot
            const requiredRadius = nodes.length > 0 
                ? Math.max(250, Math.sqrt(nodes.length) * nodeRadius * 1.1) 
                : 100;

            this.computedGroups.set(key, {
                id: key,
                label: key,
                color,
                x: cx,
                y: cy,
                vx: 0,
                vy: 0,
                radius: requiredRadius,
                visible: nodes.length > 0,
                nodes
            });
        });
    }

    applyGroupForces(physicsConfig: PhysicsConfig) {
        const groups = Array.from(this.computedGroups.values());
        // Stronger center pull (0.005 base), scaled by gravity to allow warmup boost
        const centerStrength = 0.005 * (physicsConfig.gravity || 1);
        const spacingPadding = physicsConfig.groupDistance ?? 100;

        // 1. Apply Forces
        groups.forEach(g1 => {
            let fx = 0;
            let fy = 0;

            // Solar Gravity (Attract to World Center 0,0)
            fx -= g1.x * centerStrength;
            fy -= g1.y * centerStrength;

            // Gentle Orbital Motion
            const distFromCenter = Math.hypot(g1.x, g1.y);
            if (distFromCenter > 50) {
                const orbitSpeed = 0.0005 * (physicsConfig.gravity || 0.5) * (physicsConfig.orbitSpeed ?? 1);
                fx += -g1.y * orbitSpeed;
                fy += g1.x * orbitSpeed;
            }

            const friction = physicsConfig.friction ?? 0.9;
            g1.vx = (g1.vx * friction) + fx;
            g1.vy = (g1.vy * friction) + fy;

            g1.x += g1.vx;
            g1.y += g1.vy;
        });

        // 2. Resolve Hard Collisions (Groups never overlap)
        const iterations = 3;
        for (let k = 0; k < iterations; k++) {
            for (let i = 0; i < groups.length; i++) {
                const g1 = groups[i];
                for (let j = i + 1; j < groups.length; j++) {
                    const g2 = groups[j];

                    const dx = g1.x - g2.x;
                    const dy = g1.y - g2.y;
                    const distSq = dx * dx + dy * dy;
                    const dist = Math.sqrt(distSq);

                    const r1 = this.visualGroupBounds.get(g1.id)?.radius || g1.radius;
                    const r2 = this.visualGroupBounds.get(g2.id)?.radius || g2.radius;

                    const minDist = r1 + r2 + spacingPadding;

                    if (dist < minDist) {
                        const penetration = minDist - dist;
                        const nx = dist > 0 ? dx / dist : 1;
                        const ny = dist > 0 ? dy / dist : 0;

                        const moveFactor = 0.5 * 0.8;
                        const tx = nx * penetration * moveFactor;
                        const ty = ny * penetration * moveFactor;

                        g1.x += tx;
                        g1.y += ty;
                        g2.x -= tx;
                        g2.y -= ty;

                        g1.vx *= 0.9;
                        g1.vy *= 0.9;
                        g2.vx *= 0.9;
                        g2.vy *= 0.9;
                    }
                }
            }
        }
    }
}
```

## File: src/engine/systems/CameraSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { ZoomLevelDef } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';

export class CameraSystem {
    public worldContainer: PIXI.Container;
    private app: PIXI.Application;

    currentZoom: number = 0.5;
    lastLevelName = '';

    trackingNodeId: string | number | null = null;
    trackingBounds: { nodeIds: (string | number)[], edges: any[] } | null = null;

    // GSAP Ticker reference for tracking
    private tickListener: ((time: number, deltaTime: number, frame: number) => void) | null = null;
    private getNodePos: ((id: string | number) => {x: number, y: number} | undefined) | null = null;
    private getAllNodes: (() => any[]) | null = null;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
    }

    init() {
        // Initial set
        this.worldContainer.scale.set(0.5);
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        this.currentZoom = 0.5;
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        const newZoom = Math.max(0.1, Math.min(5, zoom));
        if (Math.abs(newZoom - this.currentZoom) < 0.001) return;

        // Determine pivot point in world space
        const worldPointX = (centerX - this.worldContainer.x) / this.currentZoom;
        const worldPointY = (centerY - this.worldContainer.y) / this.currentZoom;

        // Stop tracking if manually zooming (optional preference, but cleaner)
        this.stopTracking();

        // Kill any existing zoom tweens to avoid conflicts
        gsap.killTweensOf(this, 'currentZoom');

        gsap.to(this, {
            currentZoom: newZoom,
            duration: 0.6,
            ease: "power2.out",
            onUpdate: () => {
                this.worldContainer.scale.set(this.currentZoom);
                this.worldContainer.x = centerX - worldPointX * this.currentZoom;
                this.worldContainer.y = centerY - worldPointY * this.currentZoom;
                this.syncZoomLevel();
            }
        });
    }

    zoomIn() { this.setZoom(this.currentZoom * 1.5); }
    zoomOut() { this.setZoom(this.currentZoom * 0.7); }

    fitView() {
        // Reset zoom and center at (0,0) world coordinates
        this.stopTracking();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        // Parallel animations for zoom and position
        gsap.to(this, {
            currentZoom: 0.5,
            duration: 0.8,
            ease: "power2.inOut",
            onUpdate: () => {
                this.worldContainer.scale.set(this.currentZoom);
                this.syncZoomLevel();
            }
        });

        gsap.to(this.worldContainer, {
            x: centerX,
            y: centerY,
            duration: 0.8,
            ease: "power2.inOut"
        });
    }

    fitToFocusedNode(nodeId: string | number, nodes: any[], edges: any[]) {
        // Find the focused node
        const focusedNode = nodes.find(n => n.id === nodeId);
        if (!focusedNode) return;

        this.stopTracking();

        // Find all connected node indices and IDs
        const connectedIndices = new Set<number>();
        const focusedIndex = nodes.findIndex(n => n.id === nodeId);
        
        edges.forEach(edge => {
            if (edge.source === focusedIndex) {
                connectedIndices.add(edge.target);
            }
            if (edge.target === focusedIndex) {
                connectedIndices.add(edge.source);
            }
        });

        // Collect all node IDs to track (focused + connected)
        const nodeIdsToTrack: (string | number)[] = [nodeId];
        connectedIndices.forEach(idx => {
            const node = nodes[idx];
            if (node) {
                nodeIdsToTrack.push(node.id);
            }
        });

        // Set up bounds tracking with the node IDs
        this.trackingBounds = {
            nodeIds: nodeIdsToTrack,
            edges: edges
        };

        // Start the tracking ticker if not already running
        if (!this.tickListener) {
            this.tickListener = this.updateTracking.bind(this);
            gsap.ticker.add(this.tickListener);
        }
    }

    panTo(x: number, y: number) {
        this.stopTracking();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        const targetX = centerX - x * this.currentZoom;
        const targetY = centerY - y * this.currentZoom;

        gsap.to(this.worldContainer, {
            x: targetX,
            y: targetY,
            duration: 0.8,
            ease: "power2.out"
        });
    }

    trackNode(nodeId: string | number | null) {
        if (nodeId !== null) {
            // Kill manual pan tweens
            gsap.killTweensOf(this.worldContainer);
            
            this.trackingNodeId = nodeId;
            
            // Start ticker if not running
            if (!this.tickListener) {
                this.tickListener = this.updateTracking.bind(this);
                gsap.ticker.add(this.tickListener);
            }
        } else {
            this.stopTracking();
        }
    }

    stopTracking() {
        this.trackingNodeId = null;
        this.trackingBounds = null;
        if (this.tickListener) {
            gsap.ticker.remove(this.tickListener);
            this.tickListener = null;
        }
    }

    registerNodePositionGetter(fn: (id: string | number) => {x: number, y: number} | undefined) {
        this.getNodePos = fn;
    }

    registerAllNodesGetter(fn: () => any[]) {
        this.getAllNodes = fn;
    }

    private updateTracking() {
        // Track bounds (fit to area with connected nodes)
        if (this.trackingBounds && this.getAllNodes) {
            const allNodes = this.getAllNodes();
            const { nodeIds } = this.trackingBounds;

            // Calculate current bounds
            let minX = Infinity, maxX = -Infinity;
            let minY = Infinity, maxY = -Infinity;
            let foundAny = false;

            nodeIds.forEach(id => {
                const node = allNodes.find(n => n.id === id);
                if (node) {
                    foundAny = true;
                    minX = Math.min(minX, node.x);
                    maxX = Math.max(maxX, node.x);
                    minY = Math.min(minY, node.y);
                    maxY = Math.max(maxY, node.y);
                }
            });

            if (!foundAny) return;

            // Add padding
            const padding = 200;
            minX -= padding;
            maxX += padding;
            minY -= padding;
            maxY += padding;

            const boundsWidth = maxX - minX;
            const boundsHeight = maxY - minY;
            const centerWorldX = (minX + maxX) / 2;
            const centerWorldY = (minY + maxY) / 2;

            // Calculate target zoom
            const screenW = this.app.screen.width;
            const screenH = this.app.screen.height;
            const viewportMargin = 0.8;
            const targetZoomX = (screenW * viewportMargin) / boundsWidth;
            const targetZoomY = (screenH * viewportMargin) / boundsHeight;
            const targetZoom = Math.max(0.1, Math.min(5, Math.min(targetZoomX, targetZoomY)));

            // Calculate target position
            const centerX = screenW / 2;
            const centerY = screenH / 2;
            const targetWCX = centerX - centerWorldX * targetZoom;
            const targetWCY = centerY - centerWorldY * targetZoom;

            // Smooth lerp for both position and zoom
            const lerp = 0.08;
            this.currentZoom += (targetZoom - this.currentZoom) * lerp;
            this.worldContainer.scale.set(this.currentZoom);
            this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
            this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;
            this.syncZoomLevel();
            
            return;
        }

        // Track single node (original behavior)
        if (this.trackingNodeId && this.getNodePos) {
            const pos = this.getNodePos(this.trackingNodeId);
            if (pos) {
                const screenW = this.app.screen.width;
                const screenH = this.app.screen.height;
                const targetWCX = (screenW / 2) - pos.x * this.currentZoom;
                const targetWCY = (screenH / 2) - pos.y * this.currentZoom;

                const lerp = 0.1;
                this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
                this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;
            }
        }
    }

    pan(dx: number, dy: number) {
        if (dx === 0 && dy === 0) return;
        this.stopTracking();
        // Kill automated movements
        gsap.killTweensOf(this.worldContainer);
        this.worldContainer.x += dx;
        this.worldContainer.y += dy;
    }

    throwMomentum(vx: number, vy: number) {
        this.stopTracking();
        gsap.to(this.worldContainer, {
            x: `+=${vx * 10}`,
            y: `+=${vy * 10}`,
            duration: 0.8,
            ease: "power2.out"
        });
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

    isBoundsTrackingActive(): boolean {
        return this.trackingBounds !== null;
    }
}
```

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, RenderMode, CardScaleConfig } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';

export class RenderSystem {
    // Containers & Graphics
    app: PIXI.Application;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    guidesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;

    // Visual State
    nodeSprites: PIXI.Container[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';
    cardScale: CardScaleConfig = { mini: 1.0, full: 1.0 };

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, { 
        x: number, 
        y: number, 
        radius: number,
        scale: number, // 0 to 1 multiplier for entrance/exit
        isExiting: boolean
    }> = new Map();

    // Guide/Navigation State
    private activeGuides: PIXI.Container[] = [];
    private guidePool: PIXI.Container[] = [];
    private onNavigate: ((targetId: string | number) => void) | null = null;

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;

        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.guidesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();

        this.edgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();

        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.guidesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.groupLabels);

        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
    }

    setNavigationHandler(handler: (targetId: string | number) => void) {
        this.onNavigate = handler;
    }

    private getGuideFromPool(): PIXI.Container {
        let guide = this.guidePool.pop();
        if (!guide) {
            guide = new PIXI.Container();
            guide.eventMode = 'static';
            guide.cursor = 'pointer';

            // Hit Area / Background
            const bg = new PIXI.Graphics();
            bg.circle(0, 0, 11);
            bg.fill({ color: COLORS.bgLight, alpha: 1 });
            bg.stroke({ color: COLORS.edgeActive, width: 2 });
            guide.addChild(bg);

            // Arrow Icon
            const arrow = new PIXI.Graphics();
            arrow.moveTo(-3, -4);
            arrow.lineTo(5, 0);
            arrow.lineTo(-3, 4);
            arrow.stroke({ color: COLORS.guide, width: 2, cap: 'round', join: 'round' });
            guide.addChild(arrow);

            // Use pointertap for reliable click detection
            guide.on('pointertap', (e) => {
                e.stopPropagation();
                const targetId = (guide as any).targetId;
                if (this.onNavigate && targetId !== undefined) {
                    this.onNavigate(targetId);
                }
            });
        }
        guide.visible = true;
        guide.alpha = 0; // Fade in
        return guide;
    }

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupVisuals.clear();
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        data.nodes.forEach((node, index) => {
            const sprite = this.createNodeSprite(node, index, onHover);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });
    }

    createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void) {
        const container = new PIXI.Container();
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Start invisible/small for entrance animation
        container.scale.set(0);

        (container as any).nodeData = node;
        (container as any).nodeIndex = index;

        // Level 1: Heat dot
        const heatDot = new PIXI.Graphics();
        const heatColor = lerpColor(COLORS.heatLow, COLORS.heatHigh, node.heat);
        heatDot.circle(0, 0, 8);
        heatDot.fill({ color: heatColor, alpha: 0.8 });
        heatDot.label = 'heatDot';
        container.addChild(heatDot);

        // Level 2: Glow dot
        const glowDot = new PIXI.Graphics();
        glowDot.circle(0, 0, 16);
        glowDot.fill({ color: (COLORS as any)[node.type], alpha: 0.6 });
        glowDot.circle(0, 0, 12);
        glowDot.fill({ color: (COLORS as any)[node.type], alpha: 0.9 });
        glowDot.label = 'glowDot';
        glowDot.visible = false;
        container.addChild(glowDot);

        // Level 3: Badge
        const badge = new PIXI.Container();
        const badgeGfx = new PIXI.Graphics();
        const badgeRadius = 24;
        const badgeColor = (COLORS as any)[node.type];

        // Background Circle
        badgeGfx.circle(0, 0, badgeRadius);
        badgeGfx.fill({ color: COLORS.bgLight });

        // Progress Track (Dimmed) & Value (Active)
        badgeGfx.stroke({ color: badgeColor, width: 3, alpha: 0.2 }); // Track

        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + ((Math.PI * 2) * (node.progress / 100));

        if (node.progress > 0) {
            badgeGfx.beginPath();
            badgeGfx.arc(0, 0, badgeRadius, startAngle, endAngle);
            badgeGfx.stroke({ color: badgeColor, width: 3, cap: 'round' });
        }

        badge.addChild(badgeGfx);

        const badgeIcon = new PIXI.Text({
            text: getTypeIcon(node.type),
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 22,
                fill: badgeColor,
            },
            resolution: window.devicePixelRatio * 2
        });
        badgeIcon.anchor.set(0.5);
        badge.addChild(badgeIcon); // Add text on top of graphics

        badge.label = 'badge';
        badge.visible = false;
        container.addChild(badge);

        // Selection ring (Moved before cards so it renders behind them)
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

        // Level 4: Pixi Mini Card (Hidden by default)
        const miniCard = createPixiMiniCard(node);
        miniCard.label = 'miniCard';
        miniCard.scale.set(this.cardScale.mini);
        miniCard.visible = false;
        container.addChild(miniCard);

        // Level 5: Pixi Full Card (Hidden by default)
        const fullCard = createPixiFullCard(node);
        fullCard.label = 'fullCard';
        fullCard.scale.set(this.cardScale.full);
        fullCard.visible = false;
        container.addChild(fullCard);

        container.on('pointerover', () => {
            onHover(node.id);
            this.animateHover(container, true);
        });
        container.on('pointerout', () => {
            onHover(null);
            this.animateHover(container, false);
        });

        // Entrance Animation
        gsap.to(container.scale, {
            x: 1, y: 1,
            duration: 0.6,
            ease: "back.out(1.7)",
            delay: Math.random() * 0.3 // Stagger slightly
        });

        return container;
    }

    animateHover(container: PIXI.Container, isHovered: boolean) {
        // Don't animate hidden/hiding nodes
        if ((container as any).isHiding) return;
        if (container.scale.x < 0.01) return;

        gsap.to(container.scale, {
            x: isHovered ? 1.2 : 1.0,
            y: isHovered ? 1.2 : 1.0,
            duration: 0.3,
            ease: "back.out(2)"
        });
    }

    setRenderMode(mode: RenderMode, cameraSystem?: CameraSystem) {
        this.renderMode = mode;
        // Force refresh if we have a camera (either passed or cached)
        const cam = cameraSystem || this.lastCameraSystem;
        if (cam) {
            // Reset cache to force update
            this.lastDetailLevel = -1;
            this.updateDetailLevel(cam, true);
        }
    }

    syncSprites(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];
                sprite.x = node.x;
                sprite.y = node.y;
            }
        });
    }

    updateVisibility(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            const sprite = this.nodeSprites[i];
            if (!sprite) return;

            const shouldBeVisible = !(node as any)._isHidden;
            
            if (shouldBeVisible) {
                if (!sprite.visible || (sprite as any).isHiding) {
                    sprite.visible = true;
                    (sprite as any).isHiding = false;
                    sprite.eventMode = 'static';
                    gsap.to(sprite.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(1.7)", overwrite: 'auto' });
                }
            } else {
                if (sprite.visible && !(sprite as any).isHiding) {
                    (sprite as any).isHiding = true;
                    sprite.eventMode = 'none'; // Disable interactions immediately
                    gsap.to(sprite.scale, { 
                        x: 0, y: 0, 
                        duration: 0.3, 
                        ease: "power2.in", 
                        overwrite: 'auto',
                        onComplete: () => { if ((sprite as any).isHiding) sprite.visible = false; } 
                    });
                }
            }
        });
    }

    updateCardScale(scale: CardScaleConfig) {
        this.cardScale = scale;
        // Update existing sprites
        this.nodeSprites.forEach(sprite => {
            const mini = sprite.getChildByLabel('miniCard');
            const full = sprite.getChildByLabel('fullCard');
            if (mini) mini.scale.set(scale.mini);
            if (full) full.scale.set(scale.full);
        });
        // Re-calculate hit areas immediately
        if (this.lastCameraSystem) this.updateDetailLevel(this.lastCameraSystem, true);
    }

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: any[]) {
        this.connectedNodes.clear();

        // Return old guides to pool
        this.activeGuides.forEach(g => {
            g.visible = false;
            g.removeAllListeners('pointerover');
            this.guidePool.push(g);
        });
        this.activeGuides = [];
        this.guidesContainer.removeChildren();

        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        if (selectedId !== null) {
            const index = nodes.findIndex(n => n.id === selectedId);
            if (index !== -1) {
                this.selectedNodeSprite = this.nodeSprites[index];
                this.connectedNodes.add(index);
                edges.forEach(edge => {
                    if (edge.source === index) this.connectedNodes.add(edge.target);
                    else if (edge.target === index) this.connectedNodes.add(edge.source);
                });

                // Create guides for connected nodes
                edges.forEach(edge => {
                    let targetIndex = -1;
                    if (edge.source === index) targetIndex = edge.target;
                    else if (edge.target === index) targetIndex = edge.source;

                    if (targetIndex !== -1) {
                        const targetNode = nodes[targetIndex];
                        // Don't show guides to hidden nodes
                        if ((targetNode as any)._isHidden) return;

                        const guide = this.getGuideFromPool();
                        (guide as any).targetIndex = targetIndex;
                        (guide as any).targetId = targetNode.id;
                        (guide as any).sourceIndex = index;

                        this.guidesContainer.addChild(guide);
                        this.activeGuides.push(guide);

                        // Fade in animation
                        gsap.to(guide, { alpha: 1, duration: 0.3, delay: 0.1 });
                    }
                });
            }
        }

        if (hoveredId !== null) {
            const index = nodes.findIndex(n => n.id === hoveredId);
            if (index !== -1) {
                this.hoveredNodeSprite = this.nodeSprites[index];
            }
        }

        // Force update detail to refresh dimming state
        if (this.lastCameraSystem) {
            this.updateDetailLevel(this.lastCameraSystem, true);
        }
    }

    render(data: GraphData, groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        this.drawGroups(groupSystem, cameraSystem, isGroupingEnabled);
        this.drawEdges(data, cameraSystem);
        this.syncGuides(data.nodes);
        this.updateDetailLevel(cameraSystem);
    }

    resetNodeVisuals() {
        this.nodeSprites.forEach(sprite => {
            if (!sprite.visible || (sprite as any).isHiding) return;
            
            // Pop effect: Scale to 0 then back to 1
            gsap.killTweensOf(sprite.scale);
            sprite.scale.set(0);
            
            gsap.to(sprite.scale, {
                x: 1, y: 1,
                duration: 0.5,
                delay: Math.random() * 0.15,
                ease: "back.out(1.5)"
            });
        });
    }

    private drawGroups(groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        if (!isGroupingEnabled) {
            this.groupsGraphics.clear();
            this.groupLabels.visible = false;
            this.groupVisuals.clear();
            this.groupTextMap.forEach(l => l.visible = false);
            return;
        }
        this.groupLabels.visible = true;
        this.groupsGraphics.clear();
        const zoomLevel = cameraSystem.getCurrentZoomLevelDef();

        const currentIds = new Set<string>();

        // 1. Sync Computed Groups -> Visuals (Enter & Update)
        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;
            currentIds.add(group.id);

            let visual = this.groupVisuals.get(group.id);
            if (!visual) {
                // ENTER: "Blackhole" open
                visual = { 
                    x: group.x, 
                    y: group.y, 
                    radius: group.radius, 
                    scale: 0, 
                    isExiting: false 
                };
                this.groupVisuals.set(group.id, visual);
            }

            if (visual.isExiting) {
                visual.isExiting = false;
                gsap.killTweensOf(visual);
            }

            // Persist color/label data on visual for exit phase
            (visual as any)._color = group.color;
            (visual as any)._label = group.label;
            (visual as any)._count = group.nodes.length;

            gsap.to(visual, {
                x: group.x,
                y: group.y,
                radius: group.radius,
                scale: 1,
                duration: 0.6,
                overwrite: 'auto',
                ease: "back.out(0.6)"
            });
        });

        // 2. Handle Exits
        this.groupVisuals.forEach((visual, id) => {
            if (!currentIds.has(id) && !visual.isExiting) {
                visual.isExiting = true;
                // EXIT: "Blackhole" close
                gsap.to(visual, {
                    scale: 0,
                    duration: 0.4,
                    ease: "back.in(0.6)",
                    onComplete: () => {
                        this.groupVisuals.delete(id);
                        const label = this.groupTextMap.get(id);
                        if (label) label.visible = false;
                    }
                });
            }
        });

        // 3. Draw Active Visuals
        this.groupVisuals.forEach((visual, id) => {
            if (visual.scale < 0.01) return;

            const color = (visual as any)._color || COLORS.project;
            const labelText = (visual as any)._label || id;
            const count = (visual as any)._count || 0;

            const r = visual.radius * visual.scale;
            const alphaScale = visual.scale;

            const alpha = (zoomLevel.detail >= 4 ? 0.03 : 0.08) * alphaScale;
            const borderAlpha = (zoomLevel.detail >= 4 ? 0.08 : 0.2) * alphaScale;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(visual.x, visual.y, r);
            this.groupsGraphics.fill({ color, alpha });
            this.groupsGraphics.stroke({ color, width: 2, alpha: borderAlpha });
            this.groupsGraphics.stroke({ color, width: r * 0.1, alpha: 0.03 * alphaScale });
            this.groupsGraphics.closePath();

            let label = this.groupTextMap.get(id);
            if (!label) {
                label = new PIXI.Text({
                    text: '',
                    style: {
                        fontFamily: 'SF Mono, monospace',
                        fontSize: 14,
                        fill: color,
                        fontWeight: 'bold',
                        letterSpacing: 1,
                        align: 'center'
                    },
                    resolution: window.devicePixelRatio * 2
                });
                label.anchor.set(0.5);
                this.groupLabels.addChild(label);
                this.groupTextMap.set(id, label);
            }

            label.visible = true;
            label.style.fill = color;
            label.x = visual.x;
            label.y = visual.y - r - 20;
            label.text = `${labelText.toUpperCase()}\n${count}`;
            label.alpha = (zoomLevel.detail === 5 ? 0.15 : 0.9) * alphaScale;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem) {
        this.edgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if ((source as any)._isHidden || (target as any)._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && ((this.selectedNodeSprite as any).nodeIndex === edge.source || (this.selectedNodeSprite as any).nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && ((this.hoveredNodeSprite as any).nodeIndex === edge.source || (this.hoveredNodeSprite as any).nodeIndex === edge.target));

            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;

            this.edgesGraphics.moveTo(source.x, source.y);
            this.edgesGraphics.lineTo(target.x, target.y);
            this.edgesGraphics.stroke({ color, width, alpha });
        });
    }

    private syncGuides(nodes: NodeData[]) {
        if (this.activeGuides.length === 0) return;

        const offsetDist = 90; // Increased distance from center

        this.activeGuides.forEach(guide => {
            const source = nodes[(guide as any).sourceIndex];
            const target = nodes[(guide as any).targetIndex];

            if (!source || !target) return;

            const angle = Math.atan2(target.y - source.y, target.x - source.x);

            guide.x = source.x + Math.cos(angle) * offsetDist;
            guide.y = source.y + Math.sin(angle) * offsetDist;
            guide.rotation = angle;
        });
    }

    private updateDetailLevel(cameraSystem: CameraSystem, forceUpdate = false) {
        this.lastCameraSystem = cameraSystem;
        const level = cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const currentZoom = cameraSystem.currentZoom;
        const usePixiCards = this.renderMode === 'pixi';

        // Check if anything significant changed to warrant a GSAP dispatch
        // We check detail level, render mode, and per-node focus changes
        const detailChanged = detail !== this.lastDetailLevel;
        const modeChanged = this.renderMode !== this.lastRenderMode;

        if (!detailChanged && !modeChanged && !forceUpdate) {
            // Light update: Just selection rings and hit areas if needed (usually cheap)
            this.updateSelectionRings(currentZoom);
            return;
        }

        this.lastDetailLevel = detail;
        this.lastRenderMode = this.renderMode;

        // Determine Hit Area once per level
        let currentHitArea: PIXI.Circle | PIXI.Rectangle;
        if (detail <= 3) {
            const radius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
            currentHitArea = new PIXI.Circle(0, 0, radius);
        } else if (detail === 4) {
            const { w, h } = { w: CARD_DIMENSIONS.MINI.w * this.cardScale.mini, h: CARD_DIMENSIONS.MINI.h * this.cardScale.mini };
            currentHitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
        } else {
            const { w, h } = { w: CARD_DIMENSIONS.FULL.w * this.cardScale.full, h: CARD_DIMENSIONS.FULL.h * this.cardScale.full };
            currentHitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
        }

        this.nodeSprites.forEach((sprite, index) => {
            sprite.hitArea = currentHitArea;

            // Check focus state change
            const isFocused = this.isNodeFocused(index);
            const focusAlpha = isFocused ? 1.0 : 0.15;

            // Only update if focus changed or global level changed
            // For now, since we have GSAP, we can just fire "to" tweens, GSAP handles overwrites efficiently.

            const heatDot = sprite.getChildByLabel('heatDot')!;
            const glowDot = sprite.getChildByLabel('glowDot')!;
            const badge = sprite.getChildByLabel('badge')!;
            const miniCard = sprite.getChildByLabel('miniCard')!;
            const fullCard = sprite.getChildByLabel('fullCard')!;

            // Standard levels
            const targetHeat = detail === 1 ? focusAlpha : 0;
            const targetGlow = detail === 2 ? focusAlpha : 0;
            const targetBadge = detail === 3 ? focusAlpha : 0;

            // Card levels (Only if using Pixi mode)
            const targetMini = (detail === 4 && usePixiCards) ? focusAlpha : 0;
            const targetFull = (detail === 5 && usePixiCards) ? focusAlpha : 0;

            const animateChild = (child: PIXI.Container, target: number) => {
                const isVisible = target > 0.01;

                // If aiming for invisible and already invisible, skip
                if (!isVisible && child.alpha < 0.01) {
                    child.visible = false;
                    return;
                }

                // If appearing, make visible immediately
                if (isVisible) child.visible = true;

                gsap.to(child, {
                    alpha: target,
                    duration: 0.4,
                    overwrite: 'auto',
                    onComplete: () => {
                        if (target < 0.01) child.visible = false;
                    }
                });
            };

            animateChild(heatDot, targetHeat);
            animateChild(glowDot, targetGlow);
            animateChild(badge, targetBadge);
            animateChild(miniCard, targetMini);
            animateChild(fullCard, targetFull);
        });

        this.updateSelectionRings(currentZoom);
    }

    private updateSelectionRings(currentZoom: number) {
        this.nodeSprites.forEach((sprite) => {
            const selectionRing = sprite.getChildByLabel('selectionRing') as PIXI.Graphics;
            if (sprite === this.selectedNodeSprite || sprite === this.hoveredNodeSprite) {
                selectionRing.visible = true;
                const ringSize = this.getInterpolatedRingSize(currentZoom);
                selectionRing.clear();
                selectionRing.circle(0, 0, ringSize);
                selectionRing.stroke({
                    color: sprite === this.selectedNodeSprite ? COLORS.project : COLORS.textMuted,
                    width: 2,
                    alpha: 0.6
                });
            } else {
                selectionRing.visible = false;
            }
        });
    }

    public isNodeFocused(nodeIndex: number): boolean {
        if (!this.selectedNodeSprite) return true;
        return this.connectedNodes.has(nodeIndex);
    }

    private getInterpolatedRingSize(zoom: number): number {
        const zoomPoints = [
            { zoom: 0.1, size: 15 },
            { zoom: 0.25, size: 25 },
            { zoom: 0.5, size: 35 },
            { zoom: 1.0, size: 60 },
            { zoom: 2.0, size: 90 },
            { zoom: 5.0, size: 120 },
        ];

        for (let i = 0; i < zoomPoints.length - 1; i++) {
            if (zoom >= zoomPoints[i].zoom && zoom < zoomPoints[i + 1].zoom) {
                const t = (zoom - zoomPoints[i].zoom) / (zoomPoints[i + 1].zoom - zoomPoints[i].zoom);
                return zoomPoints[i].size + (zoomPoints[i + 1].size - zoomPoints[i].size) * t;
            }
        }
        return zoom < zoomPoints[0].zoom ? zoomPoints[0].size : zoomPoints[zoomPoints.length - 1].size;
    }
}
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig } from '../types';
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
  
  // Visual Sync
  visualVersion: number;
  triggerVisualUpdate: () => void;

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
  activePanel: 'none' | 'settings' | 'filters';
  setActivePanel: (panel: 'none' | 'settings' | 'filters') => void;

  // Physics & Advanced Controls
  physicsConfig: PhysicsConfig;
  groupingField: GroupingField;
  setPhysicsConfig: (config: Partial<PhysicsConfig>) => void;
  setGroupingField: (field: GroupingField) => void;
  
  // Card Settings
  cardScale: CardScaleConfig;
  setCardScale: (scale: Partial<CardScaleConfig>) => void;

  // Engine Actions (Proxies)
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  fitToFocusedNode: () => void;
}

const withEngine = (get: () => GraphState, fn: (engine: GraphEngine) => void) => {
    const engine = get().engine;
    if (engine) fn(engine);
};

export const useGraphStore = create<GraphState>((set, get) => ({
  data: { nodes: [], edges: [], groups: [] },
  
  setData: (data) => {
    set({ data });
    withEngine(get, (e) => e.setData(data));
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

  visualVersion: 0,
  triggerVisualUpdate: () => set((state) => ({ visualVersion: state.visualVersion + 1 })),

  selectedNodeId: null,
  hoveredNodeId: null,
  
  setSelectedNode: (id) => {
    if (get().selectedNodeId === id) return;
    set({ selectedNodeId: id });
    withEngine(get, (e) => e.handleStoreSelectionChange(id));
  },
  
  setHoveredNode: (id) => {
    set({ hoveredNodeId: id });
    withEngine(get, (e) => e.handleStoreHoverChange(id));
  },

  isGroupingEnabled: true,
  toggleGrouping: () => {
    const newState = !get().isGroupingEnabled;
    set({ isGroupingEnabled: newState });
    withEngine(get, (e) => e.setGroupingEnabled(newState));
  },

  isTunnelVisionEnabled: false,
  toggleTunnelVision: () => {
      const nextState = !get().isTunnelVisionEnabled;
      set({ isTunnelVisionEnabled: nextState });
      withEngine(get, (e) => {
          if (nextState && get().selectedNodeId) {
              e.cameraSystem.trackNode(get().selectedNodeId);
          }
      });
  },

  renderMode: 'react',
  setRenderMode: (mode) => {
    set({ renderMode: mode });
    withEngine(get, (e) => e.setRenderMode(mode));
  },

  activePanel: 'none',
  setActivePanel: (panel) => set({ activePanel: panel }),

  physicsConfig: {
    gravity: 0.25,
    friction: 0.85,
    repulsion: 0.8,
    stiffness: 0.05,
    collisionRadius: 80,
    groupingForce: 0.8,
    groupDistance: 100,
    orbitSpeed: 1.0
  },

  groupingField: 'groupId',

  setPhysicsConfig: (config) => {
    set((state) => ({ physicsConfig: { ...state.physicsConfig, ...config } }));
    withEngine(get, (e) => e.updatePhysicsConfig(get().physicsConfig));
  },

  setGroupingField: (field) => {
    set({ groupingField: field });
    withEngine(get, (e) => e.setGroupingField(field));
  },

  cardScale: { mini: 1.0, full: 1.0 },
  
  setCardScale: (scale) => {
    set((state) => ({ cardScale: { ...state.cardScale, ...scale } }));
    withEngine(get, (e) => e.updateCardScale(get().cardScale));
  },

  zoomIn: () => withEngine(get, (e) => e.zoomIn()),
  zoomOut: () => withEngine(get, (e) => e.zoomOut()),
  fitView: () => withEngine(get, (e) => e.fitView()),
  
  fitToFocusedNode: () => {
    const id = get().selectedNodeId;
    if (id) withEngine(get, (e) => e.fitToFocusedNode(id));
  }
}));
```

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig } from '../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { BackgroundSystem } from './systems/BackgroundSystem';
import { FilterEngine } from './FilterEngine';
import { FilterState } from '../types/filter';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;

    // Systems
    groupSystem: GroupSystem;
    physicsSystem: PhysicsSystem;
    backgroundSystem: BackgroundSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    filterEngine: FilterEngine;

    // Data & Config
    graphData: GraphData;
    physicsConfig: PhysicsConfig;
    groupingField: GroupingField = 'groupId';
    isGroupingEnabled: boolean = true;

    // Sync
    public onTick: (() => void) | null = null;
    private unsubscribeFilterStore: (() => void) | null = null;
    private lastFilterState: Partial<FilterState> = {};
    private isInitialized = false;
    private isDestroyed = false;

    // Caching for smart diffing
    private lastVisibleNodeIds: Set<string | number> | null = null;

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
        this.backgroundSystem = new BackgroundSystem(this.app);
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.cameraSystem,
            this.hitTestNode.bind(this)
        );

        // Restore Tunnel Vision state if active
        if (state.isTunnelVisionEnabled) {
            this.setTunnelVision(true);
            if (state.selectedNodeId) {
                this.cameraSystem.trackNode(state.selectedNodeId);
            }
        }

        // Subscribe to Filter Store for automatic updates
        this.unsubscribeFilterStore = useFilterStore.subscribe((state) => {
            if (this.hasFilterStateChanged(state)) {
                this.updateFilters(state);
            }
        });

        // Navigation Handler (Clicking an arrow guide)
        this.renderSystem.setNavigationHandler((targetId) => {
            // Prevent the tap from being registered as a background click
            this.inputSystem.cancelTap();

            // Update Store
            useGraphStore.getState().setSelectedNode(targetId);
        });

        // Register data getter for camera tracking
        this.cameraSystem.registerNodePositionGetter((id) => {
            const n = this.graphData.nodes.find(node => node.id === id);
            return n ? { x: n.x, y: n.y } : undefined;
        });

        // Register all nodes getter for bounds tracking
        this.cameraSystem.registerAllNodesGetter(() => this.graphData.nodes);
    }

    async init(data: GraphData) {
        if (this.isDestroyed) return;

        await this.app.init({
            background: 0x000000,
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
        
        this.backgroundSystem.init(this.app.screen.width, this.app.screen.height);
        this.app.stage.addChildAt(this.backgroundSystem.container, 0);

        // Ensure overlay is always on top
        this.app.stage.addChild(this.overlayContainer);

        // Explicit resize to ensure mobile viewport is caught immediately
        this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);

        this.worldContainer.eventMode = 'static';
        this.overlayContainer.eventMode = 'none'; // Click-through

        this.cameraSystem.init();
        this.setData(data);
        this.inputSystem.bindEvents();
        useGraphStore.getState().setZoomLevel(0.5);

        window.addEventListener('resize', () => {
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
                this.backgroundSystem.resize(this.app.screen.width, this.app.screen.height);
            }
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;

            this.stepPhysics();

            const edgePan = this.inputSystem.getEdgePanVelocity(this.app.screen.width, this.app.screen.height);

            if (edgePan.x !== 0 || edgePan.y !== 0) {
                // Manual pan overrides other movements
                this.cameraSystem.pan(edgePan.x, edgePan.y);
            }

            // 2. Update Background (Parallax)
            const worldTransform = this.cameraSystem.getWorldTransform();
            this.backgroundSystem.update(-worldTransform.x / worldTransform.scale, -worldTransform.y / worldTransform.scale, worldTransform.scale);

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

        // Force an initial render so Minimap has content to grab immediately
        this.app.render();
    }

    setData(data: GraphData) {
        this.graphData = data;
        this.lastVisibleNodeIds = null; // Reset cache on new data
        this.filterEngine.setData(data);
        this.graphData.nodes.forEach(node => {
            if (typeof node.vx === 'undefined') node.vx = 0;
            if (typeof node.vy === 'undefined') node.vy = 0;
            (node as any).isSleeping = false;
            (node as any)._isHidden = false;
        });

        // Apply current filters immediately to ensure consistency
        this.updateFilters(useFilterStore.getState());

        this.renderSystem.setData(data, (id) => {
            if (this.inputSystem.isDragging) return;

            const state = useGraphStore.getState();
            // If Tunnel Vision is ON and a node is selected, ignore hovers on other nodes
            if (state.isTunnelVisionEnabled && state.selectedNodeId) {
                return;
            }
            state.setHoveredNode(id);
        });

        // Note: updateFilters already calls updateGroupStructure, so we don't need to call it explicitly here
        this.warmup();

        // Initialize counts
        useFilterStore.getState().setVisibleCount(data.nodes.length, data.nodes.length);
    }

    warmup() {
        const originalGravity = this.physicsConfig.gravity;
        const originalFriction = this.physicsConfig.friction;
        this.physicsConfig.gravity = 1.0;
        this.physicsConfig.friction = 0.70;

        for (let i = 0; i < 150; i++) {
            this.stepPhysics();
        }

        this.physicsConfig.gravity = originalGravity;
        this.physicsConfig.friction = originalFriction;
    }

    stepPhysics() {
        this.physicsSystem.applyPhysics(this.graphData, this.groupSystem, this.physicsConfig, this.isGroupingEnabled, this.groupingField);
        this.physicsSystem.resolveCollisions(this.graphData, this.physicsConfig);
        this.groupSystem.applyGroupForces(this.physicsConfig);
    }

    updateGroupStructure(shouldResetVisuals: boolean = false) {
        this.groupSystem.recomputeGroups(
            this.graphData,
            this.groupingField,
            this.isGroupingEnabled,
            this.physicsConfig.collisionRadius
        );

        if (shouldResetVisuals && this.isGroupingEnabled) {
            // Teleport nodes to avoid cross-screen flying and trigger pop-in
            this.groupSystem.computedGroups.forEach(group => {
                group.nodes.forEach(node => {
                    // Random scatter within new group
                    const angle = Math.random() * Math.PI * 2;
                    const r = Math.sqrt(Math.random()) * (group.radius * 0.4);
                    node.x = group.x + Math.cos(angle) * r;
                    node.y = group.y + Math.sin(angle) * r;
                    node.vx = 0;
                    node.vy = 0;
                });
            });
            this.renderSystem.resetNodeVisuals();
        }

        this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        useGraphStore.getState().triggerVisualUpdate();
    }

    private hasFilterStateChanged(state: FilterState): boolean {
        const changed = 
            state.nodeFilters !== this.lastFilterState.nodeFilters ||
            state.edgeFilters !== this.lastFilterState.edgeFilters ||
            state.relationshipDepth !== this.lastFilterState.relationshipDepth ||
            state.depthOrigin !== this.lastFilterState.depthOrigin ||
            state.composition !== this.lastFilterState.composition ||
            state.presets !== this.lastFilterState.presets;

        if (changed) {
            this.lastFilterState = {
                nodeFilters: state.nodeFilters,
                edgeFilters: state.edgeFilters,
                relationshipDepth: state.relationshipDepth,
                depthOrigin: state.depthOrigin,
                composition: state.composition,
                presets: state.presets
            };
        }
        return changed;
    }

    setGroupingEnabled(enabled: boolean) {
        this.isGroupingEnabled = enabled;
        this.updateGroupStructure(true);
    }

    setGroupingField(field: GroupingField) {
        if (this.groupingField === field) return;
        this.groupingField = field;
        this.updateGroupStructure(true);
    }

    setTunnelVision(_enabled: boolean) {
        // Logic moved to camera system or not needed if tracking is GSAP based
        // We can adjust tween duration in CameraSystem if we want 'tight' vs 'loose'
    }

    setRenderMode(mode: import('../types').RenderMode) {
        this.renderSystem.setRenderMode(mode, this.cameraSystem);
    }

    updatePhysicsConfig(config: PhysicsConfig) {
        const prevRadius = this.physicsConfig.collisionRadius;
        this.physicsConfig = config;

        // Only recompute structure if collisionRadius changes (affects group size).
        // Other physics changes (orbit, gravity) are applied continuously.
        if (this.isGroupingEnabled && Math.abs(prevRadius - config.collisionRadius) > 0.1) {
            this.updateGroupStructure(false);
        } else {
            this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        }
    }

    updateCardScale(scale: CardScaleConfig) {
        this.renderSystem.updateCardScale(scale);
    }

    updateFilters(state: FilterState) {
        if (this.isDestroyed) return;

        const selectedId = useGraphStore.getState().selectedNodeId;
        const alwaysVisible = selectedId ? new Set([selectedId]) : undefined;
        
        // Compute visibility (incorporating force-shown nodes directly)
        const { visibleNodes } = this.filterEngine.computeVisibleSet(state, alwaysVisible);

        // Smart Diff: If the set of visible nodes hasn't changed, ignore
        if (this.isVisibleSetEqual(visibleNodes)) {
            return;
        }
        this.lastVisibleNodeIds = visibleNodes;

        let visibleCount = 0;
        this.graphData.nodes.forEach(node => {
            const isHidden = !visibleNodes.has(node.id);
            
            (node as any)._isHidden = isHidden;
            if (!isHidden) {
                visibleCount++;
                // Only wake up visible nodes to settle new layout
                (node as any).isSleeping = false;
            }
        });

        // Update count in store for UI
        // The subscription guard prevents infinite loops
        useFilterStore.getState().setVisibleCount(visibleCount, this.graphData.nodes.length);

        // Recompute groups because empty groups should disappear
        // No visual reset needed here (standard filtering animation is handled by updateVisibility)
        this.updateGroupStructure(false);

        // Force visual sync immediately (optional, but good for responsiveness)
        this.renderSystem.syncSprites(this.graphData.nodes);
        
        // Handle exit/enter animations for smoother transitions
        this.renderSystem.updateVisibility(this.graphData.nodes);
    }

    getMinimapData() {
        const nodes = this.graphData.nodes.filter(n => (n as any)._isHidden !== true);
        const groups = Array.from(this.groupSystem.computedGroups.values()).filter(g => g.visible);
        return { nodes, groups };
    }

    private isVisibleSetEqual(newSet: Set<string | number>): boolean {
        if (!this.lastVisibleNodeIds) return false;
        if (this.lastVisibleNodeIds.size !== newSet.size) return false;
        
        for (const id of newSet) {
            if (!this.lastVisibleNodeIds.has(id)) return false;
        }
        
        return true;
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
        const hitPadding = NODE_HIT_RADII.PADDING;
        const scale = useGraphStore.getState().cardScale;

        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            if ((node as any)._isHidden) continue;

            const dx = wx - node.x;
            const dy = wy - node.y;

            let isHit = false;
            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                const { w, h } = CARD_DIMENSIONS.MINI;
                const hw = (w * scale.mini) / 2 + hitPadding;
                const hh = (h * scale.mini) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            } else {
                const { w, h } = CARD_DIMENSIONS.FULL;
                const hw = (w * scale.full) / 2 + hitPadding;
                const hh = (h * scale.full) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            }
            if (isHit) return node.id;
        }
        return null;
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        this.cameraSystem.trackNode(nodeId);

        // Sync Depth Origin to Selection
        // This enables "Focus + Depth" exploration flow
        useFilterStore.getState().setDepthOrigin(nodeId);

        // Selection affects visibility (Force-Show), so we must update filters to ensure selected node is unhidden
        this.updateFilters(useFilterStore.getState());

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
    fitToFocusedNode(nodeId: string | number) {
        this.cameraSystem.fitToFocusedNode(nodeId, this.graphData.nodes, this.graphData.edges);
    }
    panTo(x: number, y: number) { this.cameraSystem.panTo(x, y); }
    getCurrentZoomLevelDef(): ZoomLevelDef { return this.cameraSystem.getCurrentZoomLevelDef(); }
    getWorldTransform() { return this.cameraSystem.getWorldTransform(); }
    get currentZoom() { return this.cameraSystem.currentZoom; }
    get computedGroups() { return this.groupSystem.computedGroups; }
    isNodeFocusedByIndex(index: number) {
        return this.renderSystem.isNodeFocused(index);
    }

    destroy() {
        if (this.unsubscribeFilterStore) {
            this.unsubscribeFilterStore();
        }
        this.isDestroyed = true;
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```
