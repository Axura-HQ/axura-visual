# Directory Structure
```
src/
  engine/
    systems/
      GroupSystem.ts
      PhysicsSystem.ts
    GraphEngine.ts
  types.ts
```

# Files

## File: src/engine/systems/PhysicsSystem.ts
```typescript
import { GraphData, PhysicsConfig, GroupingField } from '../../types';
import { GroupSystem } from './GroupSystem';

export class PhysicsSystem {

    applyPhysics(
        data: GraphData,
        groupSystem: GroupSystem,
        config: PhysicsConfig,
        isGroupingEnabled: boolean,
        groupingField: GroupingField
    ) {
        const { gravity, friction, stiffness } = config;

        // 1. Apply Edge Springs (Intra-group only)
        if (isGroupingEnabled) {
            const springLength = 100;
            const springStrength = 0.005 * (stiffness || 1);

            for (const edge of data.edges) {
                const n1 = data.nodes[edge.source];
                const n2 = data.nodes[edge.target];
                if (!n1 || !n2) continue;
                if ((n1 as any)._isHidden || (n2 as any)._isHidden) continue;

                const v1 = n1[groupingField];
                const v2 = n2[groupingField];
                
                const isValid1 = v1 !== undefined && v1 !== null && v1 !== '' && String(v1) !== 'undefined';
                const isValid2 = v2 !== undefined && v2 !== null && v2 !== '' && String(v2) !== 'undefined';

                // Only apply edge forces within the same valid group
                if (isValid1 && isValid2 && String(v1) === String(v2)) {
                    const dx = n1.x - n2.x;
                    const dy = n1.y - n2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist === 0) continue;

                    const displacement = dist - springLength;
                    const force = displacement * springStrength;

                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;

                    n1.vx = (n1.vx || 0) - fx;
                    n1.vy = (n1.vy || 0) - fy;
                    n2.vx = (n2.vx || 0) + fx;
                    n2.vy = (n2.vy || 0) + fy;
                }
            }
        }

        // 2. Node Forces
        data.nodes.forEach(node => {
            const speedSq = (node.vx || 0) ** 2 + (node.vy || 0) ** 2;

            // Sleep check or Filter check
            if ((node as any).isSleeping || (node as any)._isHidden) return;

            // Aggressive sleep threshold
            if (speedSq < 0.002 && speedSq > 0) {
                (node as any).isSleeping = true;
                node.vx = 0;
                node.vy = 0;
                return;
            }

            let fx = 0;
            let fy = 0;

            let group = null;
            if (isGroupingEnabled) {
                const val = node[groupingField];
                if (val !== undefined && val !== null && val !== '' && String(val) !== 'undefined') {
                    group = groupSystem.computedGroups.get(String(val));
                }
            }

            if (group) {
                const dx = group.x - node.x;
                const dy = group.y - node.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Centripetal: Pull to group center
                const gForce = gravity * (config.groupingForce ?? 0.2);
                fx += dx * gForce;
                fy += dy * gForce;

                // Tangential: Orbital Rotation
                if (dist > 10) {
                    const orbitSpeed = 0.003 * (config.orbitSpeed ?? 1);
                    fx += -dy * orbitSpeed;
                    fy += dx * orbitSpeed;
                }
            } else {
                // Loose center drift if grouping off OR node is ungrouped
                fx += -node.x * 0.001;
                fy += -node.y * 0.001;

                // Repel from all groups if grouping is enabled to keep space clear
                if (isGroupingEnabled) {
                    for (const g of groupSystem.computedGroups.values()) {
                        if (!g.visible) continue;
                        const dx = node.x - g.x;
                        const dy = node.y - g.y;
                        const distSq = dx * dx + dy * dy;
                        const avoidR = g.radius + 50; // Soft buffer

                        if (distSq < avoidR * avoidR) {
                             const dist = Math.sqrt(distSq);
                             const force = (avoidR - dist) * 0.01;
                             const nx = dist > 0 ? dx / dist : 1;
                             const ny = dist > 0 ? dy / dist : 0;
                             fx += nx * force;
                             fy += ny * force;
                        }
                    }
                }
            }

            const appliedFriction = isGroupingEnabled ? friction * 0.9 : friction;

            node.vx = (node.vx || 0) * appliedFriction + fx;
            node.vy = (node.vy || 0) * appliedFriction + fy;

            // Speed Limit
            const speed = Math.hypot(node.vx, node.vy);
            const maxSpeed = 15;
            if (speed > maxSpeed) {
                node.vx = (node.vx / speed) * maxSpeed;
                node.vy = (node.vy / speed) * maxSpeed;
            }

            node.x += node.vx;
            node.y += node.vy;

            // Hard Group Boundary Constraint
            if (group) {
                const dx = node.x - group.x;
                const dy = node.y - group.y;
                const distSq = dx * dx + dy * dy;
                const limitRadius = group.radius;

                if (distSq > limitRadius * limitRadius) {
                    const angle = Math.atan2(dy, dx);
                    node.x = group.x + Math.cos(angle) * limitRadius;
                    node.y = group.y + Math.sin(angle) * limitRadius;

                    const nx = Math.cos(angle);
                    const ny = Math.sin(angle);
                    const nodeVX: number = node.vx || 0;
                    const nodeVY: number = node.vy || 0;
                    const vRadial: number = nodeVX * nx + nodeVY * ny;

                    if (vRadial > 0) {
                        node.vx = nodeVX - vRadial * nx;
                        node.vy = nodeVY - vRadial * ny;
                    }
                }
            } else if (isGroupingEnabled) {
                // Hard keep-out for ungrouped nodes
                 for (const g of groupSystem.computedGroups.values()) {
                    if (!g.visible) continue;
                    const dx = node.x - g.x;
                    const dy = node.y - g.y;
                    const distSq = dx * dx + dy * dy;
                    const limitR = g.radius + 20; // Hard buffer

                    if (distSq < limitR * limitR) {
                        const dist = Math.sqrt(distSq);
                        const penetration = limitR - dist;
                        const nx = dist > 0 ? dx / dist : 1;
                        const ny = dist > 0 ? dy / dist : 0;
                        
                        node.x += nx * penetration;
                        node.y += ny * penetration;
                        
                        const nodeVX: number = node.vx || 0;
                        const nodeVY: number = node.vy || 0;
                        const vRadial: number = nodeVX * nx + nodeVY * ny;
                        if (vRadial < 0) {
                            node.vx = nodeVX - vRadial * nx;
                            node.vy = nodeVY - vRadial * ny;
                        }
                    }
                 }
            }
        });
    }

    resolveCollisions(data: GraphData, config: PhysicsConfig) {
        const r = config.collisionRadius;
        const nodes = data.nodes;
        const gridSize = r * 2;
        const iterations = 3;

        for (let iter = 0; iter < iterations; iter++) {
            const grid = new Map<string, number[]>();

            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if ((node as any).isSleeping || (node as any)._isHidden) continue;

                const key = `${Math.floor(node.x / gridSize)},${Math.floor(node.y / gridSize)}`;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key)!.push(i);
            }

            const repulsionForce = config.repulsion;

            for (let i = 0; i < nodes.length; i++) {
                const n1 = nodes[i];
                if ((n1 as any).isSleeping || (n1 as any)._isHidden) continue;

                const gx = Math.floor(n1.x / gridSize);
                const gy = Math.floor(n1.y / gridSize);

                for (let x = -1; x <= 1; x++) {
                    for (let y = -1; y <= 1; y++) {
                        const key = `${gx + x},${gy + y}`;
                        const cell = grid.get(key);
                        if (!cell) continue;

                        for (const j of cell) {
                            if (i === j) continue;
                            const n2 = nodes[j];

                            const dx = n1.x - n2.x;
                            const dy = n1.y - n2.y;
                            const distSq = dx * dx + dy * dy;
                            const minDist = r * 2;

                            if (distSq > 0 && distSq < minDist * minDist) {
                                const dist = Math.sqrt(distSq);
                                const overlap = minDist - dist;
                                const nx = dx / dist;
                                const ny = dy / dist;

                                const move = overlap * 0.5 * repulsionForce;
                                n1.x += nx * move;
                                n1.y += ny * move;
                                n2.x -= nx * move;
                                n2.y -= ny * move;

                                n1.vx = (n1.vx || 0) + nx * move * 0.1;
                                n1.vy = (n1.vy || 0) + ny * move * 0.1;
                            }
                        }
                    }
                }
            }
        }
    }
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
        const layoutRadius = groupCount > 1 ? Math.max(1200, groupCount * 500) : 0;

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
        const centerStrength = 0.0002;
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

            g1.vx = (g1.vx * 0.85) + fx;
            g1.vy = (g1.vy * 0.85) + fy;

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

        // Explicit resize to ensure mobile viewport is caught immediately
        this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);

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

            this.stepPhysics();

            const edgePan = this.inputSystem.getEdgePanVelocity(this.app.screen.width, this.app.screen.height);

            if (edgePan.x !== 0 || edgePan.y !== 0) {
                // Manual pan overrides other movements
                this.cameraSystem.pan(edgePan.x, edgePan.y);
            }

            // 2. Camera (Now handled via GSAP internal ticker, just sync if needed)
            // Nothing to do here explicitly for camera update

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
        this.physicsConfig.friction = 0.5;

        for (let i = 0; i < 120; i++) {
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

    updateGroupStructure() {
        this.groupSystem.recomputeGroups(
            this.graphData,
            this.groupingField,
            this.isGroupingEnabled,
            this.physicsConfig.collisionRadius
        );
        this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        useGraphStore.getState().triggerVisualUpdate();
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
            this.updateGroupStructure();
        } else {
            this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        }
    }

    updateCardScale(scale: CardScaleConfig) {
        this.renderSystem.updateCardScale(scale);
    }

    updateFilters(state: FilterState) {
        const { visibleNodes } = this.filterEngine.computeVisibleSet(state);
        const selectedId = useGraphStore.getState().selectedNodeId;
        
        // 1. Construct the Effective Visible Set (Filters + Force-Show Selected)
        const effectiveVisibleSet = new Set(visibleNodes);
        if (selectedId !== null) {
            effectiveVisibleSet.add(selectedId);
        }

        // 2. Smart Diff: If the set of visible nodes hasn't changed, 
        // don't wake up physics or re-compute groups.
        if (this.isVisibleSetEqual(effectiveVisibleSet)) {
            return;
        }
        this.lastVisibleNodeIds = effectiveVisibleSet;

        let visibleCount = 0;
        this.graphData.nodes.forEach(node => {
            // Use the effective set which already includes the selected node logic
            const isHidden = !effectiveVisibleSet.has(node.id);
            
            (node as any)._isHidden = isHidden;
            if (!isHidden) {
                visibleCount++;
                // Only wake up visible nodes to settle new layout
                (node as any).isSleeping = false;
            }
        });

        // Update count in store for UI
        useFilterStore.getState().setVisibleCount(visibleCount, this.graphData.nodes.length);

        // Recompute groups because empty groups should disappear
        this.updateGroupStructure();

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
        this.isDestroyed = true;
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```
