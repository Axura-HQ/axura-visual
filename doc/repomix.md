# Directory Structure
```
packages/
  axura-visual/
    src/
      components/
        AxuraGraph.tsx
      engine/
        core/
          events.ts
          SignalBus.ts
          System.ts
        systems/
          agent/
            AgentLogic.ts
            AgentRenderer.ts
          AgentSystem.ts
          BackgroundSystem.ts
          CameraSystem.ts
          GroupSystem.ts
          InputSystem.ts
          ParallaxSystem.ts
          PhysicsSystem.ts
          RenderSystem.ts
        visuals/
          PixiFullCard.ts
          PixiMiniCard.ts
          shared.ts
        FilterEngine.ts
        GraphEngine.ts
      index.ts
    package.json
package.json
```

# Files

## File: packages/axura-visual/src/components/AxuraGraph.tsx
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
import { SearchBar } from './SearchBar';

export interface AxuraGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export const AxuraGraph: React.FC<AxuraGraphProps> = ({ data, className, showUI = true }) => {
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

    // Reactive State for Vignette Stability
    // We subscribe here so the component reacts immediately to UI changes
    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

    useEffect(() => {
        setData(data);
    }, [data, setData]);

    // Engine reference is managed via store subscription
    // Filter syncing is now managed internally by the GraphEngine via store subscription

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
                        !n._isHidden &&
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
            const tickState = useGraphStore.getState();
            const isTunnel = tickState.isTunnelVisionEnabled;
            const selectedId = tickState.selectedNodeId;
            // Get current scales from state to apply during animation loop
            const { mini: miniScale, full: fullScale } = tickState.cardScale;

            if (vignetteRef.current) {
                if (isTunnel && selectedId) {
                    // The active class is now managed by useEffect, but we still update position here
                    const selectedNode = currentNodes.find(n => n.id === selectedId);
                    if (selectedNode) {
                        const screenX = selectedNode.x * t.scale + t.x;
                        const screenY = selectedNode.y * t.scale + t.y;
                        vignetteRef.current.style.setProperty('--focus-x', `${screenX}px`);
                        vignetteRef.current.style.setProperty('--focus-y', `${screenY}px`);
                    }
                }
            }

            // Sync positions for visible nodes
            currentNodes.forEach((node, index) => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs && (refs.mini || refs.full)) {
                    // Calculate parallax offset for 3D effect
                    const parallaxOffset = engine.renderSystem.calculateParallaxOffset(node, engine.cameraSystem);
                    const parallaxScale = engine.renderSystem.calculateParallaxScale(node);

                    // Base position with parallax offset
                    const baseX = node.x + parallaxOffset.x;
                    const baseY = node.y + parallaxOffset.y;
                    const baseTransform = `translate(${baseX}px, ${baseY}px)`;

                    let opacity = '0.15';
                    // Base visibility logic: Highlight connected nodes, dim others
                    const isFocused = engine.isNodeFocusedByIndex(index);
                    opacity = isFocused ? '1' : '0.2'; // Slightly brighter dim to allow vignette to do the work

                    if (refs.mini) {
                        refs.mini.style.transform = `${baseTransform} scale(${miniScale * parallaxScale})`;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = `${baseTransform} scale(${fullScale * parallaxScale})`;
                        refs.full.style.opacity = opacity;
                    }
                }
            });
        };

        const hint = document.getElementById('focus-hint');
        if (hint) {
            hint.style.opacity = '1';
            setTimeout(() => { if (hint) hint.style.opacity = '0'; }, 3000);
        }

        return () => {
            engine.onTick = null;
            setEngine(null);
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    // Dedicated Effect for Vignette State Stability
    // This ensures that even if the engine tick is busy or delayed, the UI state is respected immediately.
    // Vignette is temporarily deactivated during bounds tracking (when viewing focused node + connections)
    useEffect(() => {
        if (!vignetteRef.current || !engineRef.current) return;

        const isBoundsTracking = engineRef.current.cameraSystem.isBoundsTrackingActive();

        // Deactivate vignette if bounds tracking is active, otherwise respect tunnel vision state
        if (isBoundsTracking) {
            vignetteRef.current.classList.remove('active');
        } else if (isTunnelVisionEnabled && selectedNodeId) {
            vignetteRef.current.classList.add('active');
        } else {
            vignetteRef.current.classList.remove('active');
        }
    }, [isTunnelVisionEnabled, selectedNodeId]);

    // Poll for bounds tracking state changes (since it's not in store)
    useEffect(() => {
        if (!vignetteRef.current || !engineRef.current) return;

        const checkBoundsTracking = () => {
            if (!vignetteRef.current || !engineRef.current) return;

            const isBoundsTracking = engineRef.current.cameraSystem.isBoundsTrackingActive();

            // Update vignette state based on bounds tracking
            if (isBoundsTracking) {
                vignetteRef.current.classList.remove('active');
            } else if (isTunnelVisionEnabled && selectedNodeId) {
                vignetteRef.current.classList.add('active');
            } else {
                vignetteRef.current.classList.remove('active');
            }
        };

        // Check periodically for bounds tracking state
        const interval = setInterval(checkBoundsTracking, 100);

        return () => clearInterval(interval);
    }, [isTunnelVisionEnabled, selectedNodeId]);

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
                    {/* Search Bar - Top Left (Desktop) / Top Center (Mobile) */}
                    <SearchBar />

                    {/* Main Dock and Panels (Highest Priority) */}
                    <GraphControls />

                    {/* Navigation Layer (Fade out when panels open on mobile) */}
                    <ZoomControls />

                    <div className="fixed top-0 right-0 p-4 z-50 pointer-events-auto">
                        <DevTools />
                    </div>

                    {/* Minimap Wrapper */}
                    <div className="fixed z-[100] top-6 right-6 pointer-events-auto">
                        <Minimap />
                    </div>
                </>
            )}
        </div>
    );
};
```

## File: packages/axura-visual/src/engine/core/events.ts
```typescript
export const EVENTS = {
    APP: {
        INIT: 'APP:INIT',
        RESIZE: 'APP:RESIZE',
        DESTROY: 'APP:DESTROY',
        TICK: 'APP:TICK'
    },
    GRAPH: {
        DATA_SET: 'GRAPH:DATA_SET',
        DATA_UPDATED: 'GRAPH:DATA_UPDATED',
        NODE_SELECTED: 'GRAPH:NODE_SELECTED',
        NODE_HOVERED: 'GRAPH:NODE_HOVERED',
        FILTERS_UPDATED: 'GRAPH:FILTERS_UPDATED'
    },
    INPUT: {
        TAP: 'INPUT:TAP',
        DRAG_START: 'INPUT:DRAG_START',
        DRAG_END: 'INPUT:DRAG_END',
        ZOOM: 'INPUT:ZOOM',
        PAN: 'INPUT:PAN'
    },
    CAMERA: {
        PAN: 'CAMERA:PAN',
        ZOOM_SET: 'CAMERA:ZOOM_SET',
        ZOOM_SCALE: 'CAMERA:ZOOM_SCALE',
        ZOOM_STEP: 'CAMERA:ZOOM_STEP',
        MOMENTUM: 'CAMERA:MOMENTUM',
        STOP_TRACKING: 'CAMERA:STOP_TRACKING'
    },
    SYSTEM: {
        PHYSICS_CONFIG_UPDATE: 'SYSTEM:PHYSICS_CONFIG_UPDATE',
        RENDER_CONFIG_UPDATE: 'SYSTEM:RENDER_CONFIG_UPDATE',
        INPUT_CONFIG_UPDATE: 'SYSTEM:INPUT_CONFIG_UPDATE',
        AGENT_CONFIG_UPDATE: 'SYSTEM:AGENT_CONFIG_UPDATE',
        BACKGROUND_CONFIG_UPDATE: 'SYSTEM:BACKGROUND_CONFIG_UPDATE'
    }
} as const;

export type EventType = typeof EVENTS[keyof typeof EVENTS][keyof typeof EVENTS[keyof typeof EVENTS]];
```

## File: packages/axura-visual/src/engine/core/SignalBus.ts
```typescript
type Listener = (...args: any[]) => void;

export class SignalBus {
    private listeners: Map<string, Listener[]> = new Map();

    on(event: string, fn: Listener): this {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)!.push(fn);
        return this;
    }

    off(event: string, fn: Listener): this {
        const list = this.listeners.get(event);
        if (!list) return this;
        
        const index = list.indexOf(fn);
        if (index !== -1) {
            list.splice(index, 1);
        }
        return this;
    }

    emit(event: string, ...args: any[]): boolean {
        const list = this.listeners.get(event);
        if (list && list.length > 0) {
            // Copy list to ensure safety if listeners are removed during emit
            [...list].forEach(fn => fn(...args));
            return true;
        }
        return false;
    }

    removeAllListeners(event?: string): this {
        if (event) {
            this.listeners.delete(event);
        } else {
            this.listeners.clear();
        }
        return this;
    }
}
```

## File: packages/axura-visual/src/engine/core/System.ts
```typescript
import { SignalBus } from './SignalBus';

export interface ISystem {
    init?(): void;
    update?(delta: number, time: number): void;
    resize?(width: number, height: number): void;
    destroy?(): void;
}

export abstract class BaseSystem implements ISystem {
    protected bus: SignalBus;

    constructor(bus: SignalBus) {
        this.bus = bus;
    }

    init(): void {}
    update(_delta: number, _time: number): void {}
    resize(_width: number, _height: number): void {}
    destroy(): void {}
}
```

## File: packages/axura-visual/src/engine/systems/agent/AgentLogic.ts
```typescript
import { AgentData } from '../../../types/agent';
import { NodeData } from '../../../types';

export interface AgentLogicConfig {
    humanRatio: number;
    orbitSpeedBase: number;
    floatSpeedBase: number;
    speedMultiplier: number;
    orbitRadiusMultiplier: number;
    worldBounds: { width: number; height: number };
    nodeAvoidanceRadius: number;
    avoidanceStrength: number;
    entranceDuration: number;
    exitDuration: number;
    edgeMargin: number;
    beamApproachDistance: number;
    beamApproachDuration: number;
    hoverDistance: number;
    hoverOrbitSpeed: number;
    trailLength: number;
    warpTrailLength: number; // Longer trails for entrance/exit comet effect
    beamEnabled: boolean;
    beamIntensity: number;
    beamPulseSpeed: number;
}

export class AgentLogic {
    constructor(private config: AgentLogicConfig) {}

    updateConfig(config: AgentLogicConfig) {
        this.config = config;
    }

    getEdgePosition(edge: 'top' | 'bottom' | 'left' | 'right'): { x: number; y: number } {
        const margin = this.config.edgeMargin;
        const spread = this.config.worldBounds.width * 0.8;
        const offset = (Math.random() - 0.5) * spread;
        
        switch (edge) {
            case 'top': return { x: offset, y: -this.config.worldBounds.height / 2 - margin };
            case 'bottom': return { x: offset, y: this.config.worldBounds.height / 2 + margin };
            case 'left': return { x: -this.config.worldBounds.width / 2 - margin, y: offset };
            case 'right': return { x: this.config.worldBounds.width / 2 + margin, y: offset };
        }
    }

    update(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        // Entrance
        if (agent.isEntering) {
            this.handleEntrance(agent, delta);
            return;
        }

        // Exit
        if (agent.isExiting) {
            this.handleExit(agent, delta);
            return;
        }

        // Approach
        if (agent.isApproaching && agent.targetNodeId) {
            this.handleApproach(agent, delta, nodes);
            return;
        }

        // Hover & Beam
        if (agent.isBeaming && agent.targetNodeId && !agent.isApproaching) {
            this.handleHover(agent, delta, time, nodes);
            return;
        }

        // Idle near last target (after beaming ends but no new target assigned)
        if (agent.lastTargetNodeId && !agent.targetNodeId) {
            this.handleIdle(agent, delta, time, nodes);
            return;
        }

        // Standard Orbit
        this.handleOrbit(agent, delta, time, nodes);
    }

    private handleEntrance(agent: AgentData, delta: number) {
        agent.entranceProgress += delta * 16.67;
        const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);

        // Easing for more fluid movement - ease out cubic
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
        const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;

        const edgePos = agent.entranceEdgePosition || { x: agent.x, y: agent.y };

        // Add some curve to the entrance path for more fleet-like movement
        const midOffsetX = Math.sin(progress * Math.PI) * 50 * Math.cos(agent.orbitAngle);
        const midOffsetY = Math.sin(progress * Math.PI) * 30 * Math.sin(agent.orbitAngle);

        const dx = targetX - edgePos.x;
        const dy = targetY - edgePos.y;

        agent.x = edgePos.x + dx * easedProgress + midOffsetX;
        agent.y = edgePos.y + dy * easedProgress + midOffsetY;

        // Fleet formation rotation - face movement direction
        const moveAngle = Math.atan2(dy, dx);
        agent.rotation = moveAngle + Math.PI / 2;

        // Add velocity for trail effect
        agent.vx = (dx / this.config.entranceDuration) * 16.67;
        agent.vy = (dy / this.config.entranceDuration) * 16.67;

        // Update trail for comet effect during entrance
        this.updateTrail(agent);

        if (progress >= 1) {
            agent.isEntering = false;
            agent.entranceEdgePosition = null;
        }
    }

    private handleExit(agent: AgentData, delta: number) {
        agent.exitProgress += delta * 16.67;
        const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);

        // Easing for more fluid movement - ease in cubic
        const easedProgress = progress * progress * progress;

        const edgePos = agent.exitEdgePosition || this.getEdgePosition(agent.exitEdge);
        const startPos = agent.exitStartPosition || { x: agent.x, y: agent.y };

        // Add some curve to the exit path for more fleet-like movement
        const midOffsetX = Math.sin(progress * Math.PI) * 40 * Math.cos(agent.orbitAngle + Math.PI);
        const midOffsetY = Math.sin(progress * Math.PI) * 25 * Math.sin(agent.orbitAngle + Math.PI);

        const dx = edgePos.x - startPos.x;
        const dy = edgePos.y - startPos.y;

        agent.x = startPos.x + dx * easedProgress + midOffsetX;
        agent.y = startPos.y + dy * easedProgress + midOffsetY;

        // Fleet formation rotation - face movement direction
        const moveAngle = Math.atan2(dy, dx);
        agent.rotation = moveAngle + Math.PI / 2;

        // Add velocity for trail effect
        agent.vx = (dx / this.config.exitDuration) * 16.67;
        agent.vy = (dy / this.config.exitDuration) * 16.67;

        // Update trail for comet effect during exit
        this.updateTrail(agent);

        if (progress >= 1) {
            agent.isExiting = false;
            agent.exitProgress = 0;
            agent.isEntering = true;
            agent.entranceProgress = 0;
            agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as 'top' | 'bottom' | 'left' | 'right';
            agent.exitStartPosition = null;
            agent.exitEdgePosition = null;
        }
    }

    private handleApproach(agent: AgentData, delta: number, nodes: NodeData[]) {
        const targetNode = nodes.find(n => n.id === agent.targetNodeId);
        if (!targetNode) return;

        agent.approachProgress += delta * 16.67;
        const progress = Math.min(1, agent.approachProgress / this.config.beamApproachDuration);
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const approachAngle = (parseInt(agent.id.split('-')[1]) || 0) * 0.8;
        const approachX = targetNode.x + Math.cos(approachAngle) * this.config.beamApproachDistance;
        const approachY = targetNode.y + Math.sin(approachAngle) * this.config.beamApproachDistance * 0.6;

        agent.approachPosition = { x: approachX, y: approachY };

        // Initialize approach start position on first frame to prevent jump
        if (!agent.approachStartPosition) {
            agent.approachStartPosition = { x: agent.x, y: agent.y };
        }

        const startPos = agent.approachStartPosition;

        agent.x = startPos.x + (approachX - startPos.x) * easedProgress;
        agent.y = startPos.y + (approachY - startPos.y) * easedProgress;

        // Clear trail during approach to prevent line artifacts from position jumps
        agent.trail = [];

        if (progress >= 0.7) agent.isBeaming = true;

        if (progress >= 1) {
            agent.isApproaching = false;
            agent.hasReachedApproach = true;
            agent.approachStartPosition = null;
        }
    }

    private handleHover(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        const targetNode = nodes.find(n => n.id === agent.targetNodeId);
        if (targetNode && this.config.beamEnabled) {
            const hoverAngle = time * this.config.hoverOrbitSpeed + (parseInt(agent.id.split('-')[1]) || 0);
            const hoverX = targetNode.x + Math.cos(hoverAngle) * this.config.hoverDistance;
            const hoverY = targetNode.y + Math.sin(hoverAngle) * this.config.hoverDistance * 0.6;
            
            const dx = hoverX - agent.x;
            const dy = hoverY - agent.y;
            agent.vx = dx * 0.05;
            agent.vy = dy * 0.05;
            
            agent.x += agent.vx * delta;
            agent.y += agent.vy * delta;
            
            const faceAngle = Math.atan2(targetNode.y - agent.y, targetNode.x - agent.x);
            agent.rotation = faceAngle;
            
            this.updateTrail(agent);
            
            agent.beamProgress = Math.min(1, agent.beamProgress + 0.02 * delta);
            agent.beamIntensity = Math.min(this.config.beamIntensity, agent.beamIntensity + 0.03 * delta);
            agent.beamPulsePhase += this.config.beamPulseSpeed * delta;
        }
    }

    private handleOrbit(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        agent.orbitAngle += agent.orbitSpeed * this.config.speedMultiplier * delta;
        
        const floatY = Math.sin(time * agent.floatSpeed * this.config.speedMultiplier + agent.floatOffset) * 15;
        const floatX = Math.cos(time * agent.floatSpeed * 0.7 * this.config.speedMultiplier + agent.floatOffset) * 8;
        
        const currentOrbitRadius = agent.orbitRadius * this.config.orbitRadiusMultiplier;
        let targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * currentOrbitRadius + floatX;
        let targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * currentOrbitRadius * 0.6 + floatY;
        
        const avoidance = this.calculateNodeAvoidance(agent, nodes);
        targetX += avoidance.x;
        targetY += avoidance.y;
        
        const dx = targetX - agent.x;
        const dy = targetY - agent.y;
        agent.vx = dx * 0.05;
        agent.vy = dy * 0.05;
        
        agent.x += agent.vx * delta;
        agent.y += agent.vy * delta;
        
        agent.rotation += agent.rotationSpeed * delta;
        agent.pulsePhase += 0.05 * delta;
        agent.energy = 0.7 + Math.sin(time * 0.001 + agent.pulsePhase) * 0.2;

        this.updateTrail(agent);
        this.fadeBeam(agent, delta);
    }

    private handleIdle(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        const lastTargetNode = nodes.find(n => n.id === agent.lastTargetNodeId);

        if (lastTargetNode) {
            // Orbit around the last target node position
            const idleAngle = time * this.config.hoverOrbitSpeed * 0.5 + (parseInt(agent.id.split('-')[1]) || 0);
            const idleX = lastTargetNode.x + Math.cos(idleAngle) * this.config.hoverDistance * 1.5;
            const idleY = lastTargetNode.y + Math.sin(idleAngle) * this.config.hoverDistance * 0.9;

            const dx = idleX - agent.x;
            const dy = idleY - agent.y;
            agent.vx = dx * 0.03;
            agent.vy = dy * 0.03;

            agent.x += agent.vx * delta;
            agent.y += agent.vy * delta;

            agent.rotation += agent.rotationSpeed * delta;
            agent.pulsePhase += 0.05 * delta;
            agent.energy = 0.5 + Math.sin(time * 0.001 + agent.pulsePhase) * 0.15;

            this.updateTrail(agent);
            this.fadeBeam(agent, delta);
        } else {
            // Fallback to standard orbit if last target no longer exists
            this.handleOrbit(agent, delta, time, nodes);
        }
    }

    private updateTrail(agent: AgentData) {
        agent.trail.unshift({ x: agent.x, y: agent.y, alpha: 1 });

        // Use longer trail length during warp (entrance/exit) for comet effect
        const isWarping = agent.isEntering || agent.isExiting;
        const maxTrailLength = isWarping ? this.config.warpTrailLength : this.config.trailLength;

        while (agent.trail.length > maxTrailLength) {
            agent.trail.pop();
        }

        agent.trail.forEach((t, i) => {
            t.alpha = 1 - (i / agent.trail.length);
        });
    }

    private fadeBeam(agent: AgentData, delta: number) {
         agent.beamProgress = Math.max(0, agent.beamProgress - 0.05 * delta);
         agent.beamIntensity = Math.max(0, agent.beamIntensity - 0.05 * delta);
         if (agent.beamProgress <= 0) {
             agent.isBeaming = false;
         }
    }

    private calculateNodeAvoidance(agent: AgentData, nodes: NodeData[]): { x: number; y: number } {
        let avoidanceX = 0;
        let avoidanceY = 0;
        const radius = this.config.nodeAvoidanceRadius;
        
        for (const node of nodes) {
            const dx = agent.x - node.x;
            const dy = agent.y - node.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < radius && dist > 0) {
                const force = Math.pow(1 - dist / radius, 2) * this.config.avoidanceStrength * 250;
                avoidanceX += (dx / dist) * force;
                avoidanceY += (dy / dist) * force;
            }
        }
        return { x: avoidanceX, y: avoidanceY };
    }
}
```

## File: packages/axura-visual/src/engine/systems/AgentSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { NodeData, AgentConfig } from '../../types';
import { AgentData } from '../../types/agent';
import { AgentLogic } from './agent/AgentLogic';
import { AgentRenderer } from './agent/AgentRenderer';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

export class AgentSystem extends BaseSystem {
  app: PIXI.Application;
  container: PIXI.Container;
  agents: AgentData[] = [];
  agentSprites: Map<string, PIXI.Container> = new Map();
  beamGraphics: PIXI.Graphics;
  trailGraphics: PIXI.Graphics;
  
  private logic: AgentLogic;
  private renderer: AgentRenderer;
  
  public get agentRenderer(): AgentRenderer { return this.renderer; }
  
  private config = {
    // Defaults matching logic config
    humanRatio: 0.5,
    colors: {
      human: 0x38bdf8,
      ai: 0xa855f7,
      beamHuman: 0x7dd3fc,
      beamAI: 0xd8b4fe,
      beamCore: 0xffffff,
      impactGlow: 0xffd700
    },
    // ...other base defaults used for initialization
    orbitSpeedBase: 0.0003,
    floatSpeedBase: 0.002,
    worldBounds: { width: 2000, height: 2000 },
    edgeMargin: 100
  };

  private time = 0;

  constructor(app: PIXI.Application, bus: SignalBus, worldBounds?: { width: number; height: number }) {
    super(bus);
    this.app = app;
    this.container = new PIXI.Container();
    this.container.eventMode = 'none';
    
    if (worldBounds) this.config.worldBounds = worldBounds;

    this.trailGraphics = new PIXI.Graphics();
    this.beamGraphics = new PIXI.Graphics();
    this.container.addChild(this.trailGraphics);
    this.container.addChild(this.beamGraphics);

    // Initialize Logic & Renderer with defaults
    this.logic = new AgentLogic(this.createLogicConfig({}));
    this.renderer = new AgentRenderer(this.createRendererConfig({}));

    this.initializeAgents();
  }

  public updateConfig(newConfig: AgentConfig) {
      // Map store config to internal config objects
      this.logic.updateConfig(this.createLogicConfig(newConfig));
      this.renderer.updateConfig(this.createRendererConfig(newConfig));

      if (newConfig.count !== undefined && newConfig.count !== this.agents.length) {
          this.reinitializeAgents(newConfig.count);
      }
      
      // Force update of sprite visuals immediately
      this.agents.forEach(agent => {
          const sprite = this.agentSprites.get(agent.id);
          if (sprite) this.renderer.updateVisual(agent, sprite, this.time);
      });
  }

  private createLogicConfig(overrides: Partial<AgentConfig>) {
      // Mapping logic... simplified for brevity, assumes defaults are managed
      return {
          humanRatio: overrides.humanRatio ?? 0.5,
          orbitSpeedBase: 0.0003 * (overrides.orbitSpeed ?? 1),
          floatSpeedBase: 0.002,
          speedMultiplier: overrides.speed ?? 1,
          orbitRadiusMultiplier: overrides.orbitRadius ?? 1,
          worldBounds: this.config.worldBounds,
          nodeAvoidanceRadius: overrides.avoidanceRadius ?? 120,
          avoidanceStrength: overrides.avoidanceStrength ?? 0.5,
          entranceDuration: 2000 / (overrides.warpSpeed ?? 1),
          exitDuration: 1500 / (overrides.warpSpeed ?? 1),
          edgeMargin: 100,
          beamApproachDistance: overrides.hoverRadius ?? 80,
          beamApproachDuration: 1500,
          hoverDistance: overrides.hoverRadius ?? 60,
          hoverOrbitSpeed: 0.001,
          trailLength: overrides.trailLength ?? 8,
          warpTrailLength: 20, // Longer trails for comet effect during warp
          beamEnabled: overrides.beamEnabled ?? true,
          beamIntensity: overrides.beamIntensity ?? 1.0,
          beamPulseSpeed: 0.008
      };
  }

  private createRendererConfig(overrides: Partial<AgentConfig>) {
      return {
          colors: this.config.colors,
          sizeMultiplier: overrides.size ?? 1,
          entranceDuration: 2000 / (overrides.warpSpeed ?? 1),
          exitDuration: 1500 / (overrides.warpSpeed ?? 1),
          beamEnabled: overrides.beamEnabled ?? true,
          beamWidthBase: 4 * (overrides.beamWidth ?? 1),
          beamCoreWidth: 1.5,
          impactRippleCount: 3,
          impactRippleSpeed: 0.02
      };
  }

  private reinitializeAgents(count: number) {
      this.agents.forEach(agent => {
          const sprite = this.agentSprites.get(agent.id);
          if (sprite) {
              gsap.killTweensOf(sprite);
              sprite.destroy({ children: true });
          }
      });
      this.agentSprites.clear();
      this.agents = [];
      this.initializeAgents(count);
  }

  private initializeAgents(count: number = 12) {
    const edges: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right'];
    for (let i = 0; i < count; i++) {
      const isHuman = i < count * this.config.humanRatio;
      const angle = (i / count) * Math.PI * 2;
      const radius = 300 + Math.random() * 400;
      const entranceEdge = edges[i % edges.length];
      const edgePos = this.logic.getEdgePosition(entranceEdge);
      
      const agent: AgentData = {
        id: `agent-${i}`,
        x: edgePos.x,
        y: edgePos.y,
        vx: 0,
        vy: 0,
        type: isHuman ? 'human' : 'ai',
        name: isHuman ? `Operator ${i + 1}` : `AI Unit ${i + 1}`,
        energy: 0.7 + Math.random() * 0.3,
        targetNodeId: null,
        isBeaming: false,
        beamProgress: 0,
        color: isHuman ? this.config.colors.human : this.config.colors.ai,
        size: isHuman ? 12 : 10,
        pulsePhase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        orbitCenterX: 0,
        orbitCenterY: 0,
        orbitRadius: radius,
        orbitAngle: angle,
        orbitSpeed: 0.0003 * (0.5 + Math.random()),
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: 0.002 * (0.8 + Math.random() * 0.4),
        trail: [],
        isEntering: true,
        isExiting: false,
        entranceProgress: 0,
        exitProgress: 0,
        entranceEdge,
        exitEdge: 'right',
        avoidanceVector: { x: 0, y: 0 },
        avoidanceStrength: 0,
        isApproaching: false,
        approachProgress: 0,
        approachOffset: { x: 0, y: 0 },
        beamIntensity: 0,
        beamPulsePhase: Math.random() * Math.PI * 2,
        isHovered: false,
        isSelected: false
      };

      agent.entranceEdgePosition = edgePos;
      this.agents.push(agent);
      this.agentSprites.set(agent.id, this.renderer.createVisual(agent));
      this.container.addChild(this.agentSprites.get(agent.id)!);
    }
  }

  updateAgents(delta: number, nodes: NodeData[]) {
    this.time += delta;

    // Check for idle timeout (5 minutes = 300000ms) and auto-exit
    const now = Date.now();
    this.agents.forEach(agent => {
        if (agent.idleStartTime && !agent.isEntering && !agent.isExiting) {
            const idleDuration = now - agent.idleStartTime;
            if (idleDuration >= 300000) { // 5 minutes
                this.exitAgent(agent);
            }
        }
    });

    // Get screen center and world scale for parallax calculation
    const screenCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
    const worldScale = this.container.worldTransform.a;

    this.agents.forEach(agent => {
        this.logic.update(agent, delta, this.time, nodes);
        const sprite = this.agentSprites.get(agent.id);
        if (sprite) this.renderer.updateVisual(agent, sprite, this.time, screenCenter, worldScale);
    });
    this.renderer.renderTrails(this.trailGraphics, this.agents, screenCenter, worldScale);
    this.renderer.renderBeams(this.beamGraphics, this.agents, nodes, this.time, screenCenter, worldScale);
  }

  private exitAgent(agent: AgentData) {
      agent.isExiting = true;
      agent.exitProgress = 0;
      agent.exitStartPosition = { x: agent.x, y: agent.y };
      agent.exitEdgePosition = this.logic.getEdgePosition(agent.exitEdge);
      // Clear idle state
      agent.idleStartTime = undefined;
      agent.lastTargetNodeId = undefined;
      this.setAgentTarget(agent.id, null);
  }

  // Public Control API
  setAgentTarget(agentId: string, nodeId: string | number | null) {
      const agent = this.agents.find(a => a.id === agentId);
      if (!agent || agent.isEntering || agent.isExiting) return;

      // If clearing target and agent was beaming, save the last target for idle behavior
      if (!nodeId && agent.targetNodeId && agent.isBeaming) {
          agent.lastTargetNodeId = agent.targetNodeId;
          agent.idleStartTime = Date.now();
      }

      agent.targetNodeId = nodeId;

      if (nodeId) {
          agent.isApproaching = true;
          agent.approachProgress = 0;
          agent.isBeaming = false;
          agent.beamProgress = 0;
          agent.beamIntensity = 0;
          // Clear idle state when getting a new target
          agent.idleStartTime = undefined;
          // Clear trail to prevent artifacts when starting approach
          agent.trail = [];
          agent.approachStartPosition = null;
          agent.hasReachedApproach = false;
      } else {
          agent.isApproaching = false;
          agent.isBeaming = false;
          agent.beamProgress = 0;
          agent.beamIntensity = 0;
          agent.approachStartPosition = null;
      }
  }

  setRandomTargets(nodes: NodeData[]) {
      const available = nodes.filter(n => n.type === 'task' || n.type === 'project');
      if (available.length === 0) return;
      this.agents.forEach(agent => {
          if (!agent.isEntering && !agent.isExiting) {
              this.setAgentTarget(agent.id, Math.random() > 0.3 ? available[Math.floor(Math.random() * available.length)].id : null);
          }
      });
  }

  clearAllTargets() {
      this.agents.forEach(a => this.setAgentTarget(a.id, null));
  }

  exitRandomAgents(count: number = 3) {
      const available = this.agents.filter(a => !a.isEntering && !a.isExiting).sort(() => Math.random() - 0.5);
      available.slice(0, count).forEach(a => this.exitAgent(a));
  }

  exitAllAgents() {
    this.exitRandomAgents(this.agents.length);
  }

  // Agent interaction methods
  hitTestAgent(screenX: number, screenY: number): string | null {
    // Convert screen coordinates to world coordinates using the container's world transform
    const worldTransform = this.container.worldTransform;
    const worldX = (screenX - worldTransform.tx) / worldTransform.a;
    const worldY = (screenY - worldTransform.ty) / worldTransform.d;

    // Get screen center and world scale for parallax calculation
    const screenCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
    const worldScale = worldTransform.a;

    const hitRadius = 30; // Slightly larger than visual size for better UX
    let closestAgent: AgentData | null = null;
    let closestDist = Infinity;
    
    for (const agent of this.agents) {
      // Calculate parallax offset for hit testing
      const parallaxOffset = this.renderer.calculateParallaxOffset(agent, screenCenter, worldScale);
      const agentX = agent.x + parallaxOffset.x;
      const agentY = agent.y + parallaxOffset.y;

      const dx = agentX - worldX;
      const dy = agentY - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < hitRadius && dist < closestDist) {
        closestDist = dist;
        closestAgent = agent;
      }
    }
    
    return closestAgent ? closestAgent.id : null;
  }

  setAgentHovered(agentId: string | null) {
    this.agents.forEach(agent => {
      agent.isHovered = agent.id === agentId;
    });
  }

  setAgentSelected(agentId: string | null) {
    this.agents.forEach(agent => {
      agent.isSelected = agent.id === agentId;
    });
  }

  getHoveredAgent(): AgentData | null {
    return this.agents.find(a => a.isHovered) || null;
  }

  getSelectedAgent(): AgentData | null {
    return this.agents.find(a => a.isSelected) || null;
  }

  destroy() {
      this.agentSprites.forEach(s => { gsap.killTweensOf(s); s.destroy(); });
      this.agentSprites.clear();
      this.container.destroy({ children: true });
  }
}
```

## File: packages/axura-visual/src/engine/systems/BackgroundSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { NEBULA_COLORS } from '../../utils/constants';
import { BackgroundConfig } from '../../types';

interface Layer {
    sprite: PIXI.TilingSprite;
    speed: number;
    scaleBase: number;
    alphaBase: number;
    mode: 'nebula' | 'stars' | 'dust';
}

export class BackgroundSystem {
    container: PIXI.Container;
    app: PIXI.Application;

    private layers: Layer[] = [];
    private generatedTextures: PIXI.Texture[] = [];

    // Config State
    private config: BackgroundConfig = {
        enabled: true,
        speed: 1.0,
        opacity: 1.0,
        nebulaDensity: 0.5
    };

    constructor(app: PIXI.Application) {
        this.app = app;
        this.container = new PIXI.Container();
        this.container.eventMode = 'none';
    }

    init(width: number, height: number) {
        this.createLayers(width, height);
    }

    resize(width: number, height: number) {
        this.layers.forEach(l => {
            l.sprite.width = width;
            l.sprite.height = height;
        });
    }

    updateConfig(config: BackgroundConfig) {
        this.config = config;
        this.container.visible = config.enabled;

        // Immediate visual updates
        this.layers.forEach(layer => {
            if (layer.mode === 'nebula') {
                // Density affects alpha of nebula layers mainly
                // We map density 0-1 to a multiplier for the base alpha
                const densityMult = 0.5 + (config.nebulaDensity * 1.0);
                layer.sprite.alpha = layer.alphaBase * config.opacity * densityMult;
            } else {
                layer.sprite.alpha = layer.alphaBase * config.opacity;
            }
        });
    }

    /**
     * Creates a soft radial gradient texture (a "puff") to be used as a stamp.
     */
    private createBrushTexture(radius: number, color: number): PIXI.Texture {
        const canvas = document.createElement('canvas');
        const size = radius * 2;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return PIXI.Texture.EMPTY;

        const cx = radius;
        const cy = radius;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);

        // Convert hex color to string
        const r = (color >> 16) & 0xFF;
        const g = (color >> 8) & 0xFF;
        const b = color & 0xFF;

        grad.addColorStop(0, `rgba(${r},${g},${b}, 1)`);
        grad.addColorStop(0.4, `rgba(${r},${g},${b}, 0.5)`);
        grad.addColorStop(1, `rgba(${r},${g},${b}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        return PIXI.Texture.from(canvas);
    }

    /**
     * Generates a seamless cloud texture by stamping soft brushes randomly.
     */
    private createCloudTexture(color: number, count: number, scaleRange: [number, number]): PIXI.Texture {
        const renderSize = 1024;
        // Create a brush for this cloud set
        const brushTex = this.createBrushTexture(128, color); // Base radius 128

        const tempContainer = new PIXI.Container();

        // We need to draw multiple times to handle wrapping manually for seamless tiling
        const wrapDraw = (x: number, y: number, scale: number, alpha: number) => {
            const sprite = new PIXI.Sprite(brushTex);
            sprite.anchor.set(0.5);
            sprite.x = x;
            sprite.y = y;
            sprite.scale.set(scale);
            sprite.alpha = alpha;
            sprite.blendMode = 'add'; // Additive blending for gas effect
            tempContainer.addChild(sprite);
        };

        for (let i = 0; i < count; i++) {
            const x = Math.random() * renderSize;
            const y = Math.random() * renderSize;
            const scale = scaleRange[0] + Math.random() * (scaleRange[1] - scaleRange[0]);
            const alpha = 0.05 + Math.random() * 0.1;

            // Draw center
            wrapDraw(x, y, scale, alpha);

            // Check wrapping
            const r = 128 * scale; // Approx visual radius
            if (x < r) wrapDraw(x + renderSize, y, scale, alpha);
            if (x > renderSize - r) wrapDraw(x - renderSize, y, scale, alpha);
            if (y < r) wrapDraw(x, y + renderSize, scale, alpha);
            if (y > renderSize - r) wrapDraw(x, y - renderSize, scale, alpha);

            // Corners
            if (x < r && y < r) wrapDraw(x + renderSize, y + renderSize, scale, alpha);
            if (x > renderSize - r && y > renderSize - r) wrapDraw(x - renderSize, y - renderSize, scale, alpha);
            if (x < r && y > renderSize - r) wrapDraw(x + renderSize, y - renderSize, scale, alpha);
            if (x > renderSize - r && y < r) wrapDraw(x - renderSize, y + renderSize, scale, alpha);
        }

        const texture = this.app.renderer.generateTexture({
            target: tempContainer,
            resolution: 0.5, // Lower resolution for soft blurry clouds is fine and performs better
            frame: new PIXI.Rectangle(0, 0, renderSize, renderSize)
        });

        // Cleanup
        brushTex.destroy(true);
        tempContainer.destroy({ children: true });

        this.generatedTextures.push(texture);
        return texture;
    }

    private createLayers(w: number, h: number) {
        // Background Fill
        const bg = new PIXI.Graphics();
        bg.rect(0, 0, w, h);
        bg.fill(NEBULA_COLORS.void);
        this.container.addChild(bg);

        this.app.renderer.on('resize', () => {
            bg.clear();
            bg.rect(0, 0, this.app.screen.width, this.app.screen.height);
            bg.fill(NEBULA_COLORS.void);
        });

        // 1. Deep Primary Nebula (Indigo/Blue)
        // Large, slow moving, forms the "body"
        this.addLayer(this.createCloudTexture(NEBULA_COLORS.nebulaPrimary, 40, [1.5, 3.0]), {
            speed: 0.05, scaleBase: 2.0, alphaBase: 0.5, mode: 'nebula'
        }, w, h);

        // 2. Secondary Highlights (Teal/Green)
        // Smaller details, slightly faster
        this.addLayer(this.createCloudTexture(NEBULA_COLORS.nebulaSecondary, 60, [1.0, 2.0]), {
            speed: 0.08, scaleBase: 1.5, alphaBase: 0.4, mode: 'nebula'
        }, w, h);

        // 3. Dust / Noise (Subtle grit)
        // Uses simple noise for texture
        const dustGfx = new PIXI.Graphics();
        dustGfx.rect(0, 0, 512, 512).fill({ alpha: 0 });
        for (let i = 0; i < 300; i++) {
            dustGfx.circle(Math.random() * 512, Math.random() * 512, Math.random()).fill({ color: 0xffffff, alpha: 0.1 });
        }
        const dustTex = this.app.renderer.generateTexture({ target: dustGfx });
        this.generatedTextures.push(dustTex);

        this.addLayer(dustTex, {
            speed: 0.15, scaleBase: 1.0, alphaBase: 0.3, mode: 'dust'
        }, w, h);

        // 4. Stars
        const starGfx = new PIXI.Graphics();
        starGfx.rect(0, 0, 1024, 1024).fill({ alpha: 0 });
        for (let i = 0; i < 150; i++) {
            const r = Math.random();
            const alpha = Math.random() * 0.8 + 0.2;
            starGfx.circle(Math.random() * 1024, Math.random() * 1024, r * 1.5).fill({ color: 0xffffff, alpha });
        }
        const starTex = this.app.renderer.generateTexture({ target: starGfx });
        this.generatedTextures.push(starTex);

        this.addLayer(starTex, {
            speed: 0.02, scaleBase: 1.0, alphaBase: 0.9, mode: 'stars'
        }, w, h);
    }

    private addLayer(texture: PIXI.Texture, config: Omit<Layer, 'sprite'>, w: number, h: number) {
        const sprite = new PIXI.TilingSprite({ texture, width: w, height: h });
        sprite.tileScale.set(config.scaleBase);

        if (config.mode === 'nebula') {
            sprite.blendMode = 'add'; // Additive blending for that glowing look
        }

        sprite.alpha = config.alphaBase; // Initial alpha
        this.container.addChild(sprite);
        this.layers.push({ ...config, sprite });
    }

    update(worldX: number, worldY: number, zoom: number) {
        if (!this.config.enabled) return;

        const globalSpeed = this.config.speed;

        this.layers.forEach(layer => {
            // Parallax movement
            const speed = layer.speed * globalSpeed;
            layer.sprite.tilePosition.x = -(worldX * speed);
            layer.sprite.tilePosition.y = -(worldY * speed);

            // Depth Zoom effect:
            // As we zoom in, the layers should scale up slightly to feel like we are moving "into" them.
            // But we limit it so it doesn't get too blurry.
            // Pivot around 0.5 zoom
            const depthFactor = (zoom - 0.5) * (layer.speed * 0.8);
            layer.sprite.tileScale.set(layer.scaleBase * (1 + depthFactor));

            // Dynamic Alpha based on zoom (fade out stars when zoomed in too much to focus on data)
            let targetAlpha = layer.alphaBase * this.config.opacity;

            if (layer.mode === 'nebula') {
                targetAlpha *= (0.5 + this.config.nebulaDensity);
            }

            // Fade out background layers when very deep to avoid visual noise behind cards
            if (zoom > 2.0) {
                targetAlpha *= Math.max(0.2, 1 - (zoom - 2.0) * 0.5);
            }

            layer.sprite.alpha = targetAlpha;
        });
    }

    destroy() {
        this.generatedTextures.forEach(t => t.destroy(true));
        this.container.destroy({ children: true });
    }
}
```

## File: packages/axura-visual/src/engine/systems/CameraSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { ZoomLevelDef, NodeData, EdgeData } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { EVENTS } from '../core/events';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

export class CameraSystem extends BaseSystem {
    public worldContainer: PIXI.Container;
    private app: PIXI.Application;

    currentZoom: number = 0.5;
    lastLevelName = '';

    trackingNodeId: string | number | null = null;
    trackingBounds: { nodeIds: (string | number)[], edges: EdgeData[] } | null = null;

    // Store the zoom level before focusing for restoration on defocus
    private preFocusZoom: number | null = null;

    // GSAP Ticker reference for tracking
    private tickListener: ((time: number, deltaTime: number, frame: number) => void) | null = null;
    private getNodePos: ((id: string | number) => {x: number, y: number} | undefined) | null = null;
    private getAllNodes: (() => NodeData[]) | null = null;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, bus: SignalBus) {
        super(bus);
        this.app = app;
        this.worldContainer = worldContainer;
        this.bindEvents();
    }

    private bindEvents() {
        this.bus.on(EVENTS.CAMERA.PAN, (dx: number, dy: number) => {
            this.worldContainer.x += dx;
            this.worldContainer.y += dy;
        });

        this.bus.on(EVENTS.CAMERA.ZOOM_SET, (zoom: number, x: number, y: number, immediate: boolean) => {
            if (immediate) {
                this.setZoomImmediate(zoom, x, y);
            } else {
                this.setZoom(zoom, x, y);
            }
        });

        this.bus.on(EVENTS.CAMERA.ZOOM_SCALE, (factor: number, x: number, y: number) => {
            this.setZoom(this.currentZoom * factor, x, y);
        });

        this.bus.on(EVENTS.CAMERA.ZOOM_STEP, (x: number, y: number, dir: 1 | -1) => {
            this.handleZoomStep(x, y, dir);
        });

        this.bus.on(EVENTS.CAMERA.MOMENTUM, (vx: number, vy: number) => {
            const friction = useGraphStore.getState().cameraConfig?.panFriction || 0.92;
            this.throwMomentum(vx, vy, friction);
        });

        this.bus.on(EVENTS.CAMERA.STOP_TRACKING, () => {
            this.stopTracking();
        });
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
                this.updateWorldTransform(centerX, centerY, worldPointX, worldPointY);
                this.syncZoomLevel();
            }
        });
    }

    // Optimized for direct manipulation (pinch)
    setZoomImmediate(zoom: number, centerX: number, centerY: number) {
        const newZoom = Math.max(0.1, Math.min(5, zoom));
        // Calculate pivot based on current transform
        const worldPointX = (centerX - this.worldContainer.x) / this.currentZoom;
        const worldPointY = (centerY - this.worldContainer.y) / this.currentZoom;
        
        this.currentZoom = newZoom;
        this.updateWorldTransform(centerX, centerY, worldPointX, worldPointY);
        this.syncZoomLevel();
    }

    private updateWorldTransform(centerX: number, centerY: number, worldPointX: number, worldPointY: number) {
        this.worldContainer.scale.set(this.currentZoom);
        this.worldContainer.x = centerX - worldPointX * this.currentZoom;
        this.worldContainer.y = centerY - worldPointY * this.currentZoom;
    }

    private handleZoomStep(x: number, y: number, dir: 1 | -1) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        let targetZoom = this.currentZoom;
        
        if (dir === 1) {
            if (idx < levels.length - 1) {
                const next = levels[idx + 1];
                targetZoom = (next.min + next.max) / 2;
            } else {
                targetZoom = this.currentZoom * 1.5;
            }
        } else {
            if (idx > 0) {
                const prev = levels[idx - 1];
                targetZoom = (prev.min + prev.max) / 2;
            } else {
                targetZoom = this.currentZoom * 0.7;
            }
        }
        this.setZoom(targetZoom, x, y);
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

    fitToFocusedNode(nodeId: string | number, nodes: NodeData[], edges: EdgeData[]) {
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
            
            // Store current zoom before focusing (only if not already tracking)
            if (this.trackingNodeId === null) {
                this.preFocusZoom = this.currentZoom;
            }
            
            // CINEMATIC ZOOM IN: Slight zoom in (8%) with smooth easing
            const focusZoom = (this.preFocusZoom || this.currentZoom) * 1.08;
            this.animateCameraZoom(focusZoom, 0.8, "power3.out");
            
            this.trackingNodeId = nodeId;
            
            // Start ticker if not running
            if (!this.tickListener) {
                this.tickListener = this.updateTracking.bind(this);
                gsap.ticker.add(this.tickListener);
            }
        } else {
            // On defocus: restore to pre-focus zoom level with smooth easing
            if (this.preFocusZoom !== null) {
                this.animateCameraZoom(this.preFocusZoom, 0.6, "power3.inOut");
                this.preFocusZoom = null;
            }
            this.stopTracking();
        }
    }
    
    /**
     * Animate camera zoom with specified duration and easing
     * Creates a smooth, cinematic zoom effect
     */
    private animateCameraZoom(targetZoom: number, duration: number, ease: string) {
        // Stop any existing zoom tweens to avoid conflicts
        gsap.killTweensOf(this, 'currentZoom');
        gsap.killTweensOf(this.worldContainer, 'x');
        gsap.killTweensOf(this.worldContainer, 'y');
        
        gsap.to(this, {
            currentZoom: targetZoom,
            duration: duration,
            ease: ease,
            onUpdate: () => {
                this.worldContainer.scale.set(this.currentZoom);
                this.syncZoomLevel();
            }
        });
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

    registerAllNodesGetter(fn: () => NodeData[]) {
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

    throwMomentum(vx: number, vy: number, friction: number = 0.92) {
        this.stopTracking();
        const decay = Math.max(0.01, Math.min(0.99, friction));
        const distanceMult = 1 / (1 - decay);
        const duration = Math.log(0.01) / Math.log(decay) / 60;
        gsap.to(this.worldContainer, {
            x: `+=${vx * distanceMult}`,
            y: `+=${vy * distanceMult}`,
            duration: Math.min(duration, 2.0),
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

    /**
     * Converts world coordinates to screen coordinates
     */
    worldToScreen(worldX: number, worldY: number): { x: number, y: number } {
        const scale = this.worldContainer.scale.x;
        return {
            x: worldX * scale + this.worldContainer.x,
            y: worldY * scale + this.worldContainer.y
        };
    }

    /**
     * Converts world coordinates to Normalized Device Coordinates (-1 to 1) relative to screen center.
     * Used for parallax calculations.
     */
    worldToNDC(worldX: number, worldY: number): { x: number, y: number } {
        const screen = this.worldToScreen(worldX, worldY);
        const cx = this.app.screen.width / 2;
        const cy = this.app.screen.height / 2;
        return {
            x: (screen.x - cx) / cx,
            y: (screen.y - cy) / cy
        };
    }

    isBoundsTrackingActive(): boolean {
        return this.trackingBounds !== null;
    }

    setPosition(worldX: number, worldY: number) {
        this.stopTracking();
        const screenW = this.app.screen.width;
        const screenH = this.app.screen.height;
        
        // Center the world coordinate: T = Center - World * Scale
        const targetX = (screenW / 2) - worldX * this.currentZoom;
        const targetY = (screenH / 2) - worldY * this.currentZoom;
        
        gsap.to(this.worldContainer, {
            x: targetX,
            y: targetY,
            duration: 0.5,
            ease: "power2.out"
        });
    }
}
```

## File: packages/axura-visual/src/engine/systems/GroupSystem.ts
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
    zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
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
            if (node._isHidden) return;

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
                color = (COLORS as Record<string, number>)[key] || COLORS.task;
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

    /**
     * Calculate z-depth for a group based on its properties
     * Groups with more nodes or larger radius appear closer to camera
     */
    calculateGroupZDepth(group: ComputedGroup): number {
        // Base depth on node count (more nodes = closer)
        const nodeCountFactor = Math.min(group.nodes.length / 20, 1) * 0.4;
        
        // Base depth on radius (larger groups = closer)
        const radiusFactor = Math.min(group.radius / 500, 1) * 0.3;
        
        // Base depth on distance from center (center groups = closer)
        const distFromCenter = Math.hypot(group.x, group.y);
        const centerFactor = Math.max(0, 1 - distFromCenter / 1000) * 0.3;
        
        // Combine factors (0-1 range)
        return Math.min(1, Math.max(0, nodeCountFactor + radiusFactor + centerFactor + 0.2));
    }
}
```

## File: packages/axura-visual/src/engine/systems/InputSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { DEFAULT_CAMERA_CONFIG } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { CameraConfig } from '../../types';
import { SignalBus } from '../core/SignalBus';
import { BaseSystem } from '../core/System';
import { EVENTS } from '../core/events';

export interface HitTestCallback {
    (x: number, y: number): string | number | null;
}

export interface HitTestAgentCallback {
    (x: number, y: number): string | null;
}

export interface ViewportState {
    x: number;
    y: number;
    zoom: number;
}

export class InputSystem extends BaseSystem {
    private app: PIXI.Application;
    private getViewport: () => ViewportState;
    private hitTestNode: HitTestCallback;
    private hitTestAgent: HitTestAgentCallback | null = null;

    private config: CameraConfig = DEFAULT_CAMERA_CONFIG;
    
    // Interaction State
    isDragging: boolean = false;
    private hasMoved: boolean = false;
    private dragThreshold: number = 5;

    // Edge Panning
    private lastMouseX: number | null = null;
    private lastMouseY: number | null = null;

    // Pointer State
    private activePointers = new Map<number, { x: number, y: number }>();
    private startPointerPos = new Map<number, { x: number, y: number }>();
    private lastCentroid = { x: 0, y: 0 };

    // Velocity Tracking
    private dragVelocity = { x: 0, y: 0 };
    private cursorPanVelocity = { x: 0, y: 0 }; // State for joystick momentum
    private lastDragTime = 0;
    
    // Hit Testing State
    private pressedNodeId: string | number | null = null;
    private pressedAgentId: string | null = null;
    private hoveredAgentId: string | null = null;

    // Pinch State
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    
    // Double Tap State
    private lastTapTime = 0;
    private lastTapPos = { x: 0, y: 0 };
    private tapCount = 0;
    private tapTimer: NodeJS.Timeout | null = null;
    private shouldIgnoreNextTap = false;

    // Keyboard State
    private pressedKeys = new Set<string>();
    private toggleActive = false;  // For keytoggle mode

    constructor(app: PIXI.Application, bus: SignalBus, hitTestNode: HitTestCallback, getViewport: () => ViewportState, hitTestAgent?: HitTestAgentCallback) {
        super(bus);
        this.app = app;
        this.getViewport = getViewport;
        this.hitTestNode = hitTestNode;
        this.hitTestAgent = hitTestAgent || null;
    }

    setAgentHitTest(hitTestAgent: HitTestAgentCallback) {
        this.hitTestAgent = hitTestAgent;
    }

    updateConfig(config: CameraConfig) {
        this.config = config;
    }

    bindEvents() {
        const canvas = this.app.canvas;

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const factor = 1 + (this.config.zoomSensitivity || 0.15);
            const delta = e.deltaY > 0 ? (1 / factor) : factor;
            this.bus.emit(EVENTS.CAMERA.ZOOM_SCALE, delta, x, y);
        }, { passive: false });
        
        canvas.addEventListener('pointerdown', (e) => {
            canvas.setPointerCapture(e.pointerId);
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            this.activePointers.set(e.pointerId, { x, y });
            this.startPointerPos.set(e.pointerId, { x, y });
            this.hasMoved = false;
            this.handlePointerDown();
        });
        
        canvas.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse') {
                const rect = canvas.getBoundingClientRect();
                this.lastMouseX = e.clientX - rect.left;
                this.lastMouseY = e.clientY - rect.top;
                
                // Handle agent hover when not dragging
                if (!this.isDragging && this.hitTestAgent) {
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const hoveredAgentId = this.hitTestAgent(x, y);
                    
                    if (hoveredAgentId !== this.hoveredAgentId) {
                        this.hoveredAgentId = hoveredAgentId;
                        // Update store with hovered agent
                        const store = useGraphStore.getState();
                        if (store.engine && store.engine.agentSystem) {
                            store.engine.agentSystem.setAgentHovered(hoveredAgentId);
                        }
                        // Change cursor if hovering an agent
                        this.app.canvas.style.cursor = hoveredAgentId ? 'pointer' : 'grab';
                    }
                }
            }

            if (!this.activePointers.has(e.pointerId)) return;
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            this.activePointers.set(e.pointerId, { x, y });
            
            const start = this.startPointerPos.get(e.pointerId);
            if (start && Math.hypot(x - start.x, y - start.y) > this.dragThreshold) {
                this.hasMoved = true;
            }
            this.handlePointerMove();
        });
        
        const onPointerUp = (e: PointerEvent) => {
            canvas.releasePointerCapture(e.pointerId);
            if (this.activePointers.size === 1 && !this.hasMoved) {
                const rect = canvas.getBoundingClientRect();
                this.handleTap(e.clientX - rect.left, e.clientY - rect.top);
            }
            this.activePointers.delete(e.pointerId);
            this.startPointerPos.delete(e.pointerId);
            this.handlePointerUp();
        };

        const onPointerLeave = (e: PointerEvent) => {
            if (e.pointerType === 'mouse') {
                this.lastMouseX = null;
                this.lastMouseY = null;
            }
            onPointerUp(e);
        };

        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerLeave);

        // Keyboard events for modifiers
        window.addEventListener('keydown', (e) => {
            const key = e.key;
            const prevSize = this.pressedKeys.size;
            this.pressedKeys.add(key);
            
            // Handle keytoggle mode - toggle on key press (not hold)
            const conf = this.config.panning;
            if (conf.activeMode === 'keytoggle' && conf.enabled) {
                const activationKey = conf.activationKey === 'Meta' ? 'Meta' :
                                      conf.activationKey === 'Control' ? 'Control' :
                                      conf.activationKey === 'Shift' ? 'Shift' :
                                      conf.activationKey === 'Alt' ? 'Alt' :
                                      conf.activationKey === 'Space' ? ' ' : 'Control';
                
                if (key === activationKey && prevSize === this.pressedKeys.size - 1) {
                    // Key was just pressed (not already held)
                    this.toggleActive = !this.toggleActive;
                }
            }
        });
        window.addEventListener('keyup', (e) => {
            this.pressedKeys.delete(e.key);
        });
        // Clear keys on blur to avoid stuck keys
        window.addEventListener('blur', () => {
            this.pressedKeys.clear();
            this.toggleActive = false;
        });
    }

    handlePointerDown() {
        // Immediate hit test on interaction start (crucial for moving nodes)
        if (this.activePointers.size === 1) {
            const p = this.activePointers.values().next().value;
            if (p) {
                this.pressedNodeId = this.hitTestNode(p.x, p.y);
                // Also check for agent hit if no node was pressed
                if (this.hitTestAgent && !this.pressedNodeId) {
                    this.pressedAgentId = this.hitTestAgent(p.x, p.y);
                }
            }
        }

        if (this.activePointers.size === 0) return;
        this.isDragging = true;
        this.bus.emit(EVENTS.CAMERA.STOP_TRACKING);
        this.app.canvas.style.cursor = 'grabbing';
        this.dragVelocity = { x: 0, y: 0 };
        this.lastCentroid = this.getCentroid();
        
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.getViewport().zoom;
        }
    }

    handlePointerMove() {
        if (this.activePointers.size === 0) return;
        const currentCentroid = this.getCentroid();

        if (this.activePointers.size >= 2) {
            const points = Array.from(this.activePointers.values());
            const dist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            
            if (this.pinchStartDist > 0) {
                const scale = dist / this.pinchStartDist;
                const newZoom = Math.max(0.1, Math.min(5, this.pinchStartZoom * scale));
                
                // Emit direct zoom set for smooth pinch
                this.bus.emit(EVENTS.CAMERA.ZOOM_SET, newZoom, currentCentroid.x, currentCentroid.y, true);
            }
        } else {
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;
            this.bus.emit(EVENTS.CAMERA.PAN, dx, dy);
            this.dragVelocity = { x: dx, y: dy };
            this.lastDragTime = Date.now();
        }
        this.lastCentroid = currentCentroid;
    }

    handlePointerUp() {
        if (this.activePointers.size === 0) {
            this.isDragging = false;
            this.app.canvas.style.cursor = 'grab';
            
            // Apply momentum if the fling was recent (within 50ms)
            if (this.config.panMomentum && Date.now() - this.lastDragTime < 50) {
                this.bus.emit(EVENTS.CAMERA.MOMENTUM,
                    this.dragVelocity.x,
                    this.dragVelocity.y
                );
            }
        } else {
            this.lastCentroid = this.getCentroid();
        }
    }

    cancelTap() {
        this.tapCount = 0;
        this.shouldIgnoreNextTap = true;
        if (this.tapTimer) {
            clearTimeout(this.tapTimer);
            this.tapTimer = null;
        }
    }

    handleTap(x: number, y: number) {
        if (this.shouldIgnoreNextTap) {
            this.shouldIgnoreNextTap = false;
            return;
        }

        const now = Date.now();
        if (now - this.lastTapTime > 400 || Math.hypot(x - this.lastTapPos.x, y - this.lastTapPos.y) > 40) {
            this.tapCount = 0;
        }
        
        this.tapCount++;
        this.lastTapTime = now;
        this.lastTapPos = { x, y };
        
        if (this.tapTimer) {
            clearTimeout(this.tapTimer);
            this.tapTimer = null;
        }
        
        if (this.tapCount === 3) {
            this.zoomStep(x, y, -1);
            this.tapCount = 0;
        } else {
            this.tapTimer = setTimeout(() => {
                if (this.tapCount === 1) this.handleSingleTap(x, y);
                else if (this.tapCount === 2) this.handleDoubleTap(x, y);
                this.tapCount = 0;
                this.tapTimer = null;
            }, 300);
        }
    }

    handleSingleTap(x: number, y: number) {
        // Use the node we pressed on, OR check if we clicked a new one (rare, but if node moved INTO cursor)
        // Prioritize pressedNodeId to solve "fast moving node" issue
        let targetId = this.pressedNodeId;
        if (targetId === null) {
             targetId = this.hitTestNode(x, y);
        }

        const currentSelected = useGraphStore.getState().selectedNodeId;
        const store = useGraphStore.getState();

        if (targetId !== null) {
            if (currentSelected !== targetId) {
                useGraphStore.getState().setSelectedNode(targetId);
            } else {
                useGraphStore.getState().setSelectedNode(null);
            }
        } else if (currentSelected !== null) {
            useGraphStore.getState().setSelectedNode(null);
        }
        
        // Handle agent selection
        if (this.hitTestAgent) {
            const agentId = this.pressedAgentId || this.hitTestAgent(x, y);
            if (store.engine && store.engine.agentSystem) {
                const currentSelectedAgent = store.engine.agentSystem.getSelectedAgent();
                if (agentId) {
                    if (currentSelectedAgent?.id !== agentId) {
                        store.engine.agentSystem.setAgentSelected(agentId);
                    } else {
                        store.engine.agentSystem.setAgentSelected(null);
                    }
                } else if (currentSelectedAgent) {
                    store.engine.agentSystem.setAgentSelected(null);
                }
            }
        }
    }

    handleDoubleTap(x: number, y: number) {
        // Logic same as single tap for target resolution
        let targetId = this.pressedNodeId;
        if (targetId === null) targetId = this.hitTestNode(x, y);

        if (targetId !== null) {
            this.zoomStep(x, y, 1);
            useGraphStore.getState().setSelectedNode(targetId);
            return;
        }
        this.zoomStep(x, y, 1);
    }

    zoomStep(x: number, y: number, dir: 1 | -1) {
        this.bus.emit(EVENTS.CAMERA.ZOOM_STEP, x, y, dir);
    }

    getCentroid() {
        let x = 0, y = 0;
        this.activePointers.forEach(p => { x += p.x; y += p.y; });
        const size = this.activePointers.size || 1;
        return { x: x / size, y: y / size };
    }

    processAutoPan(width: number, height: number): { x: number, y: number } {
        // Check if enabled
        const conf = this.config.panning;
        if (!conf.enabled) {
            return { x: 0, y: 0 };
        }

        // Check activation mode
        const isKeyActive = this.pressedKeys.has(conf.activationKey || 'Control') ||
                          (conf.activationKey === 'Space' && this.pressedKeys.has(' ')) ||
                          (conf.activationKey === 'Meta' && (this.pressedKeys.has('Meta') || this.pressedKeys.has('OS')));
        
        if (conf.activeMode === 'keyhold') {
            // Keyhold: must hold key to pan
            if (!isKeyActive) {
                // Decelerate if in cursor mode with momentum
                if (conf.mode === 'cursor') {
                    this.cursorPanVelocity.x *= (1 - (conf.smoothing || 0.08));
                    this.cursorPanVelocity.y *= (1 - (conf.smoothing || 0.08));
                    if (Math.abs(this.cursorPanVelocity.x) < 0.1 && Math.abs(this.cursorPanVelocity.y) < 0.1) {
                        return { x: 0, y: 0 };
                    }
                    return { ...this.cursorPanVelocity };
                }
                return { x: 0, y: 0 };
            }
        } else if (conf.activeMode === 'keytoggle') {
            // Keytoggle: press key once to toggle on/off
            if (!this.toggleActive) {
                // Decelerate if in cursor mode with momentum
                if (conf.mode === 'cursor') {
                    this.cursorPanVelocity.x *= (1 - (conf.smoothing || 0.08));
                    this.cursorPanVelocity.y *= (1 - (conf.smoothing || 0.08));
                    if (Math.abs(this.cursorPanVelocity.x) < 0.1 && Math.abs(this.cursorPanVelocity.y) < 0.1) {
                        return { x: 0, y: 0 };
                    }
                    return { ...this.cursorPanVelocity };
                }
                return { x: 0, y: 0 };
            }
        }

        // Disable if dragging camera or if mouse is not over canvas
        if (this.isDragging || this.lastMouseX === null || this.lastMouseY === null) {
             // Quick decay to stop
             this.cursorPanVelocity.x = 0;
             this.cursorPanVelocity.y = 0;
             return { x: 0, y: 0 };
        }

        let targetVx = 0;
        let targetVy = 0;

        // --- CURSOR / JOYSTICK MODE ---
        if (conf.mode === 'cursor') {
            const cx = width / 2;
            const cy = height / 2;
            const dx = this.lastMouseX - cx;
            const dy = this.lastMouseY - cy;

            // Normalize distance relative to screen size (using smallest dimension for consistent circular deadzone)
            const maxDist = Math.min(width, height) / 2;
            const dist = Math.hypot(dx, dy);
            const normDist = Math.min(dist / maxDist, 1.0);

            if (normDist > conf.deadzone) {
                // Re-map 0..1 from deadzone edge to screen edge
                const activeT = (normDist - conf.deadzone) / (1.0 - conf.deadzone);
                
                // Apply response curve
                let intensity: number;
                const curve = conf.speedCurve || 2.5;
                const response = conf.cursorResponse || 'exponential';
                
                switch (response) {
                    case 'linear':
                        intensity = activeT;
                        break;
                    case 'sigmoid':
                        // S-curve for smooth acceleration/deceleration
                        intensity = 1 / (1 + Math.exp(-6 * (activeT - 0.5)));
                        break;
                    case 'exponential':
                    default:
                        // Power curve: Small movements = very slow precision. Large movements = fast.
                        intensity = Math.pow(activeT, curve);
                        break;
                }
                
                // Interpolate between min and max speed
                const minSpeed = conf.minSpeed || 1;
                const maxSpeed = conf.speed;
                const speed = minSpeed + (maxSpeed - minSpeed) * intensity;
                
                // Calculate direction
                let dirX = dx / dist;
                let dirY = dy / dist;
                
                // Apply inversion if enabled
                if (conf.invertX) dirX = -dirX;
                if (conf.invertY) dirY = -dirY;
                
                // Opposite direction: Negate the offset to pull the world toward the cursor
                targetVx = -dirX * speed;
                targetVy = -dirY * speed;
            }
            
            // Apply Momentum (Smoothing)
            const alpha = conf.smoothing; // e.g. 0.1
            this.cursorPanVelocity.x += (targetVx - this.cursorPanVelocity.x) * alpha;
            this.cursorPanVelocity.y += (targetVy - this.cursorPanVelocity.y) * alpha;

            return { ...this.cursorPanVelocity };
        }

        // --- EDGE MODE (Classic) ---
        const margin = conf.zoneSize;
        const minSpeed = conf.minSpeed || 1;
        const maxSpeed = conf.speed;
        const power = conf.edgePower || 2;
        const invertX = conf.invertX || false;
        const invertY = conf.invertY || false;
        const ease = (t: number) => Math.pow(t, power);

        let vx = 0;
        let vy = 0;

        // X axis
        if (this.lastMouseX < margin) {
            const t = (margin - this.lastMouseX) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vx = speed * (invertX ? -1 : 1);
        } else if (this.lastMouseX > width - margin) {
            const t = (this.lastMouseX - (width - margin)) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vx = -speed * (invertX ? -1 : 1);
        }

        // Y axis
        if (this.lastMouseY < margin) {
            const t = (margin - this.lastMouseY) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vy = speed * (invertY ? -1 : 1);
        } else if (this.lastMouseY > height - margin) {
            const t = (this.lastMouseY - (height - margin)) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vy = -speed * (invertY ? -1 : 1);
        }

        // No momentum state for edge panning (usually preferred snappy)
        return { x: vx, y: vy };
    }
}
```

## File: packages/axura-visual/src/engine/systems/ParallaxSystem.ts
```typescript
import { ParallaxConfig } from '../../types';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

const DEFAULT_CONFIG: ParallaxConfig = {
    enabled: true,
    strength: 3.5,
    scaleStrength: 2.5,
    nodeDepthEnabled: true,
    agentDepthEnabled: true,
    groupDepthEnabled: true,
    edgeDepthEnabled: true
};

export class ParallaxSystem extends BaseSystem {
    config: ParallaxConfig = { ...DEFAULT_CONFIG };

    constructor(bus: SignalBus) {
        super(bus);
    }

    /**
     * Centralized utility to calculate parallax offset from world coordinates.
     * Handles the World -> Screen -> NDC pipeline.
     */
    getWorldOffset(
        worldX: number,
        worldY: number,
        zDepth: number,
        cameraTransform: { x: number, y: number, scale: number },
        screen: { width: number, height: number }
    ): { x: number, y: number } {
        if (!this.config.enabled) return { x: 0, y: 0 };

        // World to Screen
        const sx = worldX * cameraTransform.scale + cameraTransform.x;
        const sy = worldY * cameraTransform.scale + cameraTransform.y;

        // Screen to NDC (-1 to 1)
        const distX = (sx - screen.width / 2) / (screen.width / 2);
        const distY = (sy - screen.height / 2) / (screen.height / 2);

        return this.getOffset(distX, distY, zDepth);
    }

    updateConfig(config: Partial<ParallaxConfig>) {
        this.config = { ...this.config, ...config };
    }

    /**
     * Standard parallax offset calculation
     * @param distX Normalized distance from center X (-1 to 1)
     * @param distY Normalized distance from center Y (-1 to 1)
     * @param zDepth Z-Depth (0 to 1)
     */
    getOffset(distX: number, distY: number, zDepth: number): { x: number, y: number } {
        if (!this.config.enabled) return { x: 0, y: 0 };
        // Base multiplier 100 matches the previous standard in systems
        const factor = zDepth * this.config.strength * 100;
        return {
            x: distX * factor,
            y: distY * factor
        };
    }

    /**
     * Standard parallax scale calculation
     * @param zDepth Z-Depth (0 to 1)
     * @param strengthMultiplier Optional multiplier for specific elements (default 4)
     */
    getScale(zDepth: number, strengthMultiplier: number = 4): number {
        if (!this.config.enabled) return 1;
        return Math.max(0.3, 1 + (zDepth - 0.5) * this.config.scaleStrength * strengthMultiplier);
    }
}
```

## File: packages/axura-visual/src/engine/systems/PhysicsSystem.ts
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
                if (n1._isHidden || n2._isHidden) continue;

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
            if (node.isSleeping || node._isHidden) return;

            // Aggressive sleep threshold
            if (speedSq < 0.002 && speedSq > 0) {
                node.isSleeping = true;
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
                        const avoidR = g.radius + 150; // Soft buffer (Increased to prevent visual crowding)

                        if (distSq < avoidR * avoidR) {
                             const dist = Math.sqrt(distSq);
                             const force = (avoidR - dist) * 0.05; // Stronger repulsion force
                             const nx = dist > 0 ? dx / dist : 1;
                             const ny = dist > 0 ? dy / dist : 0;
                             fx += nx * force;
                             fy += ny * force;
                        }
                    }
                }
            }

            const appliedFriction = isGroupingEnabled ? friction * 0.96 : friction;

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
                    const limitR = g.radius + 60; // Hard buffer (Strict visual separation)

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
                if (node.isSleeping || node._isHidden) continue;

                const key = `${Math.floor(node.x / gridSize)},${Math.floor(node.y / gridSize)}`;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key)!.push(i);
            }

            const repulsionForce = config.repulsion;

            for (let i = 0; i < nodes.length; i++) {
                const n1 = nodes[i];
                if (n1.isSleeping || n1._isHidden) continue;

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

## File: packages/axura-visual/src/engine/visuals/PixiFullCard.ts
```typescript
import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';

export function createPixiFullCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    const { w, h, r } = CARD_DIMENSIONS.FULL;
    c.pivot.set(w/2, h/2);
    
    const colorHex = getColorHex(node.type);
    
    // Bg
    c.addChild(createCardBg(w, h, r));
    
    // Top Bar
    c.addChild(createMaskedBar(w, h, r, colorHex, false));
    
    // Tag (Type)
    const tagBg = new PIXI.Graphics();
    tagBg.roundRect(12, 14, 55, 16, 4);
    tagBg.fill({ color: colorHex, alpha: 0.2 });
    c.addChild(tagBg);
    
    const tagText = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TEXT_STYLES.TAG, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    tagText.anchor.set(0.5);
    tagText.position.set(12 + 27.5, 14 + 8);
    c.addChild(tagText);
    
    // Status
    const statusText = new PIXI.Text({
        text: node.status.toUpperCase(),
        style: TEXT_STYLES.STATUS,
        resolution: window.devicePixelRatio * 2
    });
    statusText.anchor.set(1, 0.5);
    statusText.position.set(w - 24, 22);
    c.addChild(statusText);
    
    const statusDot = new PIXI.Graphics();
    statusDot.circle(w - 16, 22, 4);
    statusDot.fill({ color: colorHex });
    c.addChild(statusDot);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 22),
        style: TEXT_STYLES.NAME_FULL,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(12, 40);
    c.addChild(name);
    
    // Stats Row
    // Assignees
    const l1 = new PIXI.Text({ text: 'Assignees:', style: TEXT_STYLES.LABEL, resolution: window.devicePixelRatio * 2 });
    l1.position.set(12, 65);
    const v1 = new PIXI.Text({ text: String(node.assignees), style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v1.position.set(l1.x + l1.width + 4, 65);
    c.addChild(l1); c.addChild(v1);
    
    // Priority
    const l2 = new PIXI.Text({ text: 'P', style: TEXT_STYLES.LABEL, resolution: window.devicePixelRatio * 2 });
    l2.position.set(v1.x + v1.width + 12, 65);
    const v2 = new PIXI.Text({ text: String(node.priority), style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v2.position.set(l2.x + l2.width + 2, 65);
    c.addChild(l2); c.addChild(v2);

    // Progress Text
    const v3 = new PIXI.Text({ text: `${node.progress}%`, style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v3.anchor.set(1, 0);
    v3.position.set(w - 12, 65);
    c.addChild(v3);
    
    // Progress Bar
    const barBg = new PIXI.Graphics();
    barBg.roundRect(12, 85, w - 24, 4, 2);
    barBg.fill({ color: 0x374151, alpha: 0.5 });
    c.addChild(barBg);
    
    const barFill = new PIXI.Graphics();
    barFill.roundRect(12, 85, (w - 24) * (node.progress / 100), 4, 2);
    barFill.fill({ color: colorHex });
    c.addChild(barFill);

    return c;
}
```

## File: packages/axura-visual/src/engine/visuals/PixiMiniCard.ts
```typescript
import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { getTypeIcon, truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';

export function createPixiMiniCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    const { w, h, r } = CARD_DIMENSIONS.MINI;
    c.pivot.set(w / 2, h / 2);
    
    const colorHex = getColorHex(node.type);
    
    // Bg
    c.addChild(createCardBg(w, h, r));
    
    // Left Edge
    c.addChild(createMaskedBar(w, h, r, colorHex, true));
    
    // Icon
    const icon = new PIXI.Text({
        text: getTypeIcon(node.type),
        style: { ...TEXT_STYLES.ICON, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    icon.position.set(16, h/2 - 9); // pl-4 (16px) + gap
    c.addChild(icon);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 14),
        style: TEXT_STYLES.NAME_MINI,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(38, 8);
    c.addChild(name);
    
    // Type Label
    const type = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TEXT_STYLES.TYPE_MONO, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    type.position.set(38, 26);
    c.addChild(type);
    
    // Status Dot
    const dot = new PIXI.Graphics();
    dot.circle(w - 12, h/2, 3);
    dot.fill({ color: colorHex });
    c.addChild(dot);
    
    return c;
}
```

## File: packages/axura-visual/src/engine/visuals/shared.ts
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

## File: packages/axura-visual/src/engine/FilterEngine.ts
```typescript
import { GraphData, NodeData } from '../types';
import { FilterState, PropertyFilter } from '../types/filter';

export class FilterEngine {
    private data: GraphData | null = null;
    private nodeIndex: Map<string, NodeData> = new Map();

    constructor() { }

    setData(data: GraphData) {
        this.data = data;
        this.nodeIndex.clear();
        data.nodes.forEach(node => {
            this.nodeIndex.set(String(node.id), node);
        });
    }

    // Main computation method
    computeVisibleSet(state: FilterState, alwaysVisible?: Set<string | number>): { visibleNodes: Set<string | number>, visibleEdges: Set<string> } {
        if (!this.data) return { visibleNodes: new Set(), visibleEdges: new Set() };

        const { nodeFilters, composition, relationshipDepth, depthOrigin } = state;

        // Filter out disabled or filters without valid values
        const activeFilters = nodeFilters.filter(f => f.enabled && this.hasValidValue(f));

        // 1. Apply Node Property Filters
        let matchedNodes: Set<string | number>;

        if (activeFilters.length === 0) {
            // If no active filters, start with all nodes
            matchedNodes = new Set(this.data.nodes.map(n => n.id));
        } else {
            matchedNodes = new Set();
            for (const node of this.data.nodes) {
                let matches: boolean;

                if (composition === 'AND') {
                    matches = activeFilters.every(filter => this.evaluateFilter(node, filter));
                } else {
                    matches = activeFilters.some(filter => this.evaluateFilter(node, filter));
                }

                if (matches) {
                    matchedNodes.add(node.id);
                }
            }
        }

        // 2. Apply Depth Logic (if active)
        if (relationshipDepth > -1 && depthOrigin !== null) {
            const reachable = this.computeReachableNodes(depthOrigin, relationshipDepth);

            // Intersection: Node must be in matched property set AND reachable
            const intersection = new Set<string | number>();
            for (const id of reachable) {
                if (matchedNodes.has(id)) {
                    intersection.add(id);
                }
            }
            matchedNodes = intersection;

            // Always ensure origin is visible
            matchedNodes.add(depthOrigin);
        }

        // 3. Apply Always Visible Overrides (e.g. Selected Nodes)
        if (alwaysVisible && alwaysVisible.size > 0) {
            for (const id of alwaysVisible) {
                matchedNodes.add(id);
            }
        }

        // 4. Compute Edges that connect visible nodes
        const visibleEdges = new Set<string>();
        const visibleNodeIndices = new Set<number>();

        this.data.nodes.forEach((node, index) => {
            if (matchedNodes.has(node.id)) {
                visibleNodeIndices.add(index);
            }
        });

        this.data.edges.forEach((edge) => {
            if (visibleNodeIndices.has(edge.source) && visibleNodeIndices.has(edge.target)) {
                visibleEdges.add(`${edge.source}-${edge.target}`);
            }
        });

        return { visibleNodes: matchedNodes, visibleEdges };
    }

    private evaluateFilter(item: NodeData, filter: PropertyFilter): boolean {
        const value = item[filter.property as keyof NodeData];
        const filterVal = filter.value;

        switch (filter.operator) {
            case 'eq': return value == filterVal;
            case 'neq': return value != filterVal;
            case 'contains':
                return String(value).toLowerCase().includes(String(filterVal).toLowerCase());
            case 'gt': return Number(value) > Number(filterVal);
            case 'gte': return Number(value) >= Number(filterVal);
            case 'lt': return Number(value) < Number(filterVal);
            case 'lte': return Number(value) <= Number(filterVal);
            case 'between': {
                const [min, max] = filterVal as [number, number];
                return Number(value) >= min && Number(value) <= max;
            }
            case 'in':
                return Array.isArray(filterVal) && (filterVal as (string | number)[]).includes(value as string | number);
            case 'notIn':
                return Array.isArray(filterVal) && !(filterVal as (string | number)[]).includes(value as string | number);
            default: return true;
        }
    }

    private hasValidValue(filter: PropertyFilter): boolean {
        const v = filter.value;
        if (v === null || v === undefined) return false;
        if (typeof v === 'string' && v.trim() === '') return false;
        if (Array.isArray(v) && v.length === 0) return false;
        return true;
    }

    private computeReachableNodes(originId: string | number, maxDepth: number): Set<string | number> {
        if (!this.data) return new Set();

        const reachable = new Set<string | number>();
        const queue: { id: string | number, depth: number }[] = [{ id: originId, depth: 0 }];
        const visited = new Set<string | number>();

        // Pre-build adjacency list for BFS
        const idToIndex = new Map<string | number, number>();
        const indexToId = new Map<number, string | number>();
        const adj = new Map<number, number[]>();

        this.data.nodes.forEach((n, i) => {
            idToIndex.set(n.id, i);
            indexToId.set(i, n.id);
            adj.set(i, []);
        });

        this.data.edges.forEach(e => {
            adj.get(e.source)?.push(e.target);
            adj.get(e.target)?.push(e.source);
        });

        // BFS
        while (queue.length > 0) {
            const { id, depth } = queue.shift()!;
            if (depth > maxDepth) continue;

            if (!visited.has(id)) {
                visited.add(id);
                reachable.add(id);

                if (depth < maxDepth) {
                    const index = idToIndex.get(id);
                    if (index !== undefined) {
                        const neighbors = adj.get(index) || [];
                        for (const nIndex of neighbors) {
                            const nId = indexToId.get(nIndex);
                            if (nId !== undefined && !visited.has(nId)) {
                                queue.push({ id: nId, depth: depth + 1 });
                            }
                        }
                    }
                }
            }
        }

        return reachable;
    }
}
```

## File: packages/axura-visual/src/index.ts
```typescript
export { AxuraGraph } from './components/AxuraGraph';
export { ZoomControls } from './components/ZoomControls';
export { GraphCard } from './components/GraphCard';
export { MiniCard } from './components/MiniCard';
export { Minimap } from './components/Minimap';
export { GraphControls } from './components/GraphControls';
export { DevTools } from './components/DevTools';
export { useGraphStore } from './store/graphStore';
export * from './types';
```

## File: packages/axura-visual/src/engine/systems/agent/AgentRenderer.ts
```typescript
import * as PIXI from 'pixi.js';
import { AgentData } from '../../../types/agent';
import { NodeData } from '../../../types';
import { ParallaxSystem } from '../ParallaxSystem';

export interface AgentRendererConfig {
    colors: {
        human: number;
        ai: number;
        beamHuman: number;
        beamAI: number;
        beamCore: number;
        impactGlow: number;
    };
    sizeMultiplier: number;
    entranceDuration: number;
    exitDuration: number;
    beamEnabled: boolean;
    beamWidthBase: number;
    beamCoreWidth: number;
    impactRippleCount: number;
    impactRippleSpeed: number;
}

export class AgentRenderer {
    // Pools
    private haloPool: PIXI.Graphics[] = [];
    private bodyPool: PIXI.Graphics[] = [];
    private corePool: PIXI.Graphics[] = [];
    private ringPool: PIXI.Graphics[] = [];
    private labelPool: PIXI.Text[] = [];

    private parallaxSystem?: ParallaxSystem;

    constructor(private config: AgentRendererConfig) {}

    updateConfig(config: AgentRendererConfig) {
        this.config = config;
    }

    /**
     * Calculate z-depth for an agent based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
    private calculateAgentZDepth(agent: AgentData): number {
        // Base depth from energy (higher energy = closer)
        let depth = agent.energy * 0.5;

        // Type-based depth adjustment (AI agents appear closer)
        const typeDepthBonus = agent.type === 'ai' ? 0.2 : 0.1;
        depth += typeDepthBonus;

        // Size-based depth (larger agents appear closer)
        depth += (agent.size / 15) * 0.2;

        // Interaction state bonus (hovered/selected agents appear closer)
        if (agent.isSelected) depth += 0.15;
        if (agent.isHovered) depth += 0.1;

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, depth));
    }

    /**
     * Calculate parallax offset for an agent based on its z-depth and screen position
     * Returns {x, y} offset in world coordinates
     */
    public calculateParallaxOffset(agent: AgentData, screenCenter: { x: number; y: number }, worldScale: number): { x: number; y: number } {
        if (!this.parallaxSystem?.config.enabled || !this.parallaxSystem?.config.agentDepthEnabled) return { x: 0, y: 0 };

        const zDepth = agent.zDepth ?? this.calculateAgentZDepth(agent);

        // Calculate agent's screen position
        const screenX = agent.x * worldScale + screenCenter.x;
        const screenY = agent.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        return this.parallaxSystem.getOffset(distX, distY, zDepth);
    }

    /**
     * Set parallax system
     */
    setParallaxSystem(system: ParallaxSystem) {
        this.parallaxSystem = system;
    }

    createVisual(agent: AgentData): PIXI.Container {
        const container = new PIXI.Container();
        container.x = agent.x;
        container.y = agent.y;
        container.zIndex = 1000;

        const halo = this.getFromPool(this.haloPool, () => new PIXI.Graphics());
        this.drawHalo(halo, agent);
        halo.name = 'halo';
        container.addChild(halo);

        const body = this.getFromPool(this.bodyPool, () => new PIXI.Graphics());
        this.drawBody(body, agent);
        body.name = 'body';
        container.addChild(body);

        const core = this.getFromPool(this.corePool, () => new PIXI.Graphics());
        this.drawCore(core, agent);
        core.name = 'core';
        container.addChild(core);

        const ring = this.getFromPool(this.ringPool, () => new PIXI.Graphics());
        this.drawRing(ring, agent);
        ring.name = 'ring';
        container.addChild(ring);

        const label = this.getFromPool(this.labelPool, () => new PIXI.Text({
            text: agent.name,
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 10,
                fill: agent.color,
                align: 'center'
            }
        }));
        label.anchor.set(0.5, 0);
        label.y = agent.size + 8;
        label.alpha = 0;
        label.name = 'label';
        container.addChild(label);

        container.scale.set(0);
        container.alpha = 0;
        return container;
    }

    updateVisual(agent: AgentData, sprite: PIXI.Container, time: number, screenCenter?: { x: number; y: number }, worldScale?: number) {
        // Calculate and store z-depth if not already set
        if (agent.zDepth === undefined) {
            agent.zDepth = this.calculateAgentZDepth(agent);
        }

        const { enabled, agentDepthEnabled } = this.parallaxSystem?.config || { enabled: false, agentDepthEnabled: false };

        // Unified parallax offset calculation
        let parallaxOffset = { x: 0, y: 0 };
        if (enabled && agentDepthEnabled && screenCenter && worldScale && this.parallaxSystem) {
            parallaxOffset = this.parallaxSystem.getWorldOffset(
                agent.x, 
                agent.y, 
                agent.zDepth, 
                { x: screenCenter.x, y: screenCenter.y, scale: worldScale }, 
                { width: screenCenter.x * 2, height: screenCenter.y * 2 }
            );
        }

        // Optimized parallax scale calculation (inline for performance)
        const zDepth = agent.zDepth;
        // Increased scale strength for much stronger depth perception
        // Clamp to minimum 0.3 to prevent negative scale (mirroring effect)
        let parallaxScale = 1;
        if (enabled && agentDepthEnabled && this.parallaxSystem) {
            parallaxScale = this.parallaxSystem.getScale(zDepth, 4);
        }

        // Calculate base scale with hover/selection effects
        let targetScale = (agent.isBeaming ? 1.2 : 1) * this.config.sizeMultiplier * parallaxScale;
        if (agent.isHovered) targetScale *= 1.3;
        if (agent.isSelected) targetScale *= 1.5;

        if (agent.isEntering) {
            const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
            sprite.alpha = Math.min(1, progress * 3);
            sprite.scale.set(targetScale * Math.min(1, progress * 2));
        } else if (agent.isExiting) {
            const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
            sprite.alpha = Math.max(0, 1 - progress * 1.5);
            sprite.scale.set(targetScale * (1 - progress * 0.5));
        } else {
            sprite.scale.x += (targetScale - sprite.scale.x) * 0.1;
            sprite.scale.y += (targetScale - sprite.scale.y) * 0.1;
            sprite.alpha += (1 - sprite.alpha) * 0.1;
            sprite.rotation += (agent.rotation - sprite.rotation) * 0.1;
        }

        // Apply parallax offset to position
        sprite.x = agent.x + parallaxOffset.x;
        sprite.y = agent.y + parallaxOffset.y;

        const halo = sprite.getChildByName('halo') as PIXI.Graphics;
        if (halo) {
            // Enhanced halo for hover/selection
            const baseHaloScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
            const hoverMultiplier = agent.isHovered ? 1.5 : 1;
            const selectMultiplier = agent.isSelected ? 2 : 1;
            halo.scale.set(baseHaloScale * hoverMultiplier * selectMultiplier);
            halo.alpha = agent.energy * (agent.isHovered || agent.isSelected ? 0.8 : 0.5);
            
            // Change halo color for selection
            if (agent.isSelected) {
                halo.clear();
                halo.circle(0, 0, agent.size * 3);
                halo.fill({ color: 0xffd700, alpha: 0.3 }); // Gold glow for selected
                const blur = new PIXI.BlurFilter();
                blur.strength = 12;
                halo.filters = [blur];
            } else if (agent.isHovered) {
                halo.clear();
                halo.circle(0, 0, agent.size * 3);
                halo.fill({ color: agent.color, alpha: 0.4 });
                const blur = new PIXI.BlurFilter();
                blur.strength = 10;
                halo.filters = [blur];
            }
        }

        const ring = sprite.getChildByName('ring') as PIXI.Graphics;
        if (ring) {
            ring.rotation = -time * 0.001;
            // Make ring more visible on hover/selection
            ring.alpha = agent.isHovered ? 0.8 : (agent.isSelected ? 1 : 0.4);
        }

        const core = sprite.getChildByName('core') as PIXI.Graphics;
        if (core) {
            core.alpha = 0.7 + agent.energy * 0.3;
            // Brighten core on hover/selection
            if (agent.isHovered || agent.isSelected) {
                core.alpha = 1;
            }
        }

        const label = sprite.getChildByName('label') as PIXI.Text;
        if (label) {
            // Show label on hover or selection
            const targetLabelAlpha = (agent.isHovered || agent.isSelected) ? 1 : 0;
            label.alpha += (targetLabelAlpha - label.alpha) * 0.2;
        }
    }

    renderTrails(graphics: PIXI.Graphics, agents: AgentData[], screenCenter?: { x: number; y: number }, worldScale?: number) {
        graphics.clear();
        agents.forEach(agent => {
            // Render trails for all states including entrance/exit for comet effect
            // Skip only during approach phase to prevent artifacts
            if (!agent.isApproaching && agent.trail.length >= 2) {
                const isWarping = agent.isEntering || agent.isExiting;
                const trailLength = agent.trail.length;

                // Unified parallax offset calculation
                let parallaxOffset = { x: 0, y: 0 };
                if (this.parallaxSystem?.config.enabled && this.parallaxSystem?.config.agentDepthEnabled && screenCenter && worldScale) {
                    parallaxOffset = this.parallaxSystem.getWorldOffset(
                        agent.x, 
                        agent.y, 
                        agent.zDepth ?? this.calculateAgentZDepth(agent),
                        { x: screenCenter.x, y: screenCenter.y, scale: worldScale }, 
                        { width: screenCenter.x * 2, height: screenCenter.y * 2 }
                    );
                }

                for (let i = 0; i < trailLength - 1; i++) {
                    const t1 = agent.trail[i];
                    const t2 = agent.trail[i + 1];
                    // Apply parallax offset to trail positions
                    graphics.moveTo(t1.x + parallaxOffset.x, t1.y + parallaxOffset.y);
                    graphics.lineTo(t2.x + parallaxOffset.x, t2.y + parallaxOffset.y);

                    // Comet effect: longer, more visible trails during warp
                    const progress = i / trailLength;
                    const baseWidth = isWarping ? 6 : 2;
                    const baseAlpha = isWarping ? 0.6 : 0.3;
                    const width = baseWidth * (1 - progress * 0.8);
                    const alpha = baseAlpha * t1.alpha * (1 - progress * 0.5);

                    graphics.stroke({
                        color: agent.color,
                        width: width,
                        alpha: alpha
                    });
                }

                // Add glow effect for comet tail during warp
                if (isWarping && trailLength >= 3) {
                    for (let i = 2; i < trailLength; i += 2) {
                        const t = agent.trail[i];
                        const progress = i / trailLength;
                        const size = 4 * (1 - progress);
                        // Apply parallax offset to glow positions
                        graphics.circle(t.x + parallaxOffset.x, t.y + parallaxOffset.y, size);
                        graphics.fill({ color: agent.color, alpha: 0.2 * (1 - progress) });
                    }
                }
            }
        });
    }

    renderBeams(graphics: PIXI.Graphics, agents: AgentData[], nodes: NodeData[], time: number, screenCenter?: { x: number; y: number }, worldScale?: number) {
        graphics.clear();
        if (!this.config.beamEnabled) return;

        agents.forEach(agent => {
            if (!agent.isBeaming || !agent.targetNodeId || agent.beamProgress <= 0) return;
            const target = nodes.find(n => n.id === agent.targetNodeId);
            if (!target) return;

            const color = agent.type === 'human' ? this.config.colors.beamHuman : this.config.colors.beamAI;
            const progress = agent.beamProgress;
            const intensity = agent.beamIntensity;
            const pulse = Math.sin(agent.beamPulsePhase) * 0.3 + 0.7;

            // Calculate parallax offset for agent
            const agentParallaxOffset = screenCenter && worldScale
                ? this.calculateParallaxOffset(agent, screenCenter, worldScale)
                : { x: 0, y: 0 };

            // Calculate parallax offset for target node (using node's z-depth)
            const targetZDepth = target.zDepth ?? 0.5;
            const targetParallaxOffset = screenCenter && worldScale
                ? this.calculateNodeParallaxOffset(target, screenCenter, worldScale, targetZDepth)
                : { x: 0, y: 0 };

            const agentX = agent.x + agentParallaxOffset.x;
            const agentY = agent.y + agentParallaxOffset.y;
            const targetX = target.x + targetParallaxOffset.x;
            const targetY = target.y + targetParallaxOffset.y;

            const endX = agentX + (targetX - agentX) * progress;
            const endY = agentY + (targetY - agentY) * progress;
            const dx = targetX - agentX;
            const dy = targetY - agentY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Glow
            graphics.moveTo(agentX, agentY);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color, width: this.config.beamWidthBase * 4 * intensity * pulse, alpha: 0.15 * intensity });

            // Core
            graphics.moveTo(agentX, agentY);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color: this.config.colors.beamCore, width: this.config.beamCoreWidth * intensity * pulse, alpha: intensity });

            // Particles
            const count = Math.floor(dist / 50);
            for (let i = 0; i < count; i++) {
                const t = (i / count + time * 0.002) % 1;
                graphics.circle(agentX + dx * t, agentY + dy * t, (2 + Math.sin(time * 0.01 + i)) * intensity);
                graphics.fill({ color: this.config.colors.beamCore, alpha: 0.6 * intensity });
            }

            // Impact
            if (progress > 0.5) {
                const ip = (progress - 0.5) * 2;
                const size = 25 * ip * intensity * pulse;
                graphics.circle(targetX, targetY, size * 1.5);
                graphics.fill({ color, alpha: 0.2 * ip * intensity });

                // Ripples
                for (let i = 0; i < this.config.impactRippleCount; i++) {
                    const rp = (time * this.config.impactRippleSpeed + i / this.config.impactRippleCount) % 1;
                    graphics.circle(targetX, targetY, size * (0.5 + rp * 1.5));
                    graphics.stroke({ color, width: 2, alpha: (1 - rp) * 0.5 * ip * intensity });
                }
            }
        });
    }

    /**
     * Calculate parallax offset for a node (used by beam rendering)
     */
    private calculateNodeParallaxOffset(node: NodeData, screenCenter: { x: number; y: number }, worldScale: number, zDepth: number): { x: number; y: number } {
        if (!this.parallaxSystem?.config.enabled || !this.parallaxSystem?.config.nodeDepthEnabled) return { x: 0, y: 0 };

        // Calculate node's screen position
        const screenX = node.x * worldScale + screenCenter.x;
        const screenY = node.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        return this.parallaxSystem.getOffset(distX, distY, zDepth);
    }

    private getFromPool<T>(pool: T[], factory: () => T): T {
        return pool.length > 0 ? pool.pop()! : factory();
    }

    private drawHalo(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        g.circle(0, 0, agent.size * 3);
        g.fill({ color: agent.color, alpha: 0.15 });
        const blur = new PIXI.BlurFilter();
        blur.strength = 8;
        g.filters = [blur];
    }

    private drawBody(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        if (agent.type === 'human') {
            g.moveTo(0, -agent.size);
            g.lineTo(agent.size * 0.7, 0);
            g.lineTo(0, agent.size);
            g.lineTo(-agent.size * 0.7, 0);
        } else {
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
                const x = Math.cos(angle) * agent.size;
                const y = Math.sin(angle) * agent.size;
                i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
            }
        }
        g.closePath();
        g.fill({ color: agent.color, alpha: 0.3 });
        g.stroke({ color: agent.color, width: 2, alpha: 0.8 });
    }

    private drawCore(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        g.circle(0, 0, agent.size * 0.4);
        g.fill({ color: 0xffffff, alpha: 0.9 });
        g.circle(0, 0, agent.size * 0.25);
        g.fill({ color: agent.color, alpha: 1 });
    }

    private drawRing(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        const r = agent.size * 1.5;
        for (let i = 0; i < 8; i += 2) {
            g.arc(0, 0, r, (i/8)*Math.PI*2, ((i+1)/8)*Math.PI*2);
        }
        g.stroke({ color: agent.color, width: 1, alpha: 0.4 });
    }
}
```

## File: packages/axura-visual/src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, EdgeData, RenderMode, CardScaleConfig, NodeType } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { ParallaxSystem } from './ParallaxSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

// Extended type definitions for PIXI.Container with custom properties
interface NodeSprite extends PIXI.Container {
    nodeData: NodeData;
    nodeIndex: number;
    isHiding?: boolean;
    _lastParallaxScale?: number;
}

interface GuideSprite extends PIXI.Container {
    targetId?: string | number;
    targetIndex?: number;
    sourceIndex?: number;
}

interface GroupVisual {
    x: number;
    y: number;
    radius: number;
    scale: number;
    isExiting: boolean;
    _color?: number;
    _label?: string;
    _count?: number;
}

export class RenderSystem extends BaseSystem {
    // Containers & Graphics
    app: PIXI.Application;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    focusedNodesContainer: PIXI.Container;
    guidesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    focusedEdgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    focusedEdgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;

    // Visual State
    nodeSprites: NodeSprite[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';
    cardScale: CardScaleConfig = { mini: 1.0, full: 1.0 };

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: NodeSprite | null = null;
    private hoveredNodeSprite: NodeSprite | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, GroupVisual> = new Map();

    // Guide/Navigation State
    private activeGuides: GuideSprite[] = [];
    private guidePool: GuideSprite[] = [];
    private onNavigate: ((targetId: string | number) => void) | null = null;

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;

    // 3D Parallax System
    private parallaxSystem: ParallaxSystem;

    // Filters
    private blurFilter: PIXI.BlurFilter;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container, bus: SignalBus, parallaxSystem: ParallaxSystem) {
        super(bus);
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;
        this.parallaxSystem = parallaxSystem;

        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.guidesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.focusedNodesContainer = new PIXI.Container();
        this.focusedEdgesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();

        this.edgesGraphics = new PIXI.Graphics();
        this.focusedEdgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();

        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.guidesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.focusedEdgesContainer);
        this.worldContainer.addChild(this.focusedNodesContainer);
        this.worldContainer.addChild(this.groupLabels);

        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
        this.focusedEdgesContainer.addChild(this.focusedEdgesGraphics);

        this.blurFilter = new PIXI.BlurFilter();
        this.blurFilter.strength = 5;
    }

    /**
     * Calculate z-depth for a node based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
    private calculateNodeZDepth(node: NodeData): number {
        // Base depth from heat (higher heat = closer)
        let depth = node.heat * 0.4;

        // Priority adds depth (higher priority = closer)
        depth += (node.priority / 10) * 0.3;

        // Progress adds depth (more complete = closer)
        depth += (node.progress / 100) * 0.2;

        // Type-based depth adjustment
        const typeDepthBonus: Record<NodeType, number> = {
            project: 0.1,
            task: 0.05,
            person: 0.15,
            milestone: 0.2,
            blocker: 0.25
        };
        depth += typeDepthBonus[node.type] || 0;

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, depth));
    }

    /**
     * Calculate parallax offset for a node based on its z-depth and camera position
     * Returns {x, y} offset in world coordinates
     */
    public calculateParallaxOffset(node: NodeData, cameraSystem: CameraSystem): { x: number; y: number } {
        if (!this.parallaxSystem.config.enabled || !this.parallaxSystem.config.nodeDepthEnabled) return { x: 0, y: 0 };

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        return this.parallaxSystem.getWorldOffset(
            node.x, 
            node.y, 
            zDepth, 
            cameraSystem.getWorldTransform(), 
            this.app.screen
        );
    }

    /**
     * Calculate scale multiplier based on z-depth
     * Nodes closer to camera appear larger
     */
    public calculateParallaxScale(node: NodeData): number {
        if (!this.parallaxSystem.config.enabled || !this.parallaxSystem.config.nodeDepthEnabled) return 1;

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        return this.parallaxSystem.getScale(zDepth, 4);
    }

    setNavigationHandler(handler: (targetId: string | number) => void) {
        this.onNavigate = handler;
    }

    private getGuideFromPool(): GuideSprite {
        let guide = this.guidePool.pop();
        if (!guide) {
            guide = new PIXI.Container() as GuideSprite;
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
                const targetId = guide!.targetId;
                if (this.onNavigate && targetId !== undefined) {
                    this.onNavigate(targetId);
                }
            });
        }
        guide.visible = true;
        guide.alpha = 0; // Fade in
        return guide;
    }

    private pendingNodes: { node: NodeData; index: number }[] = [];
    private isBatchProcessing = false;
    private batchSize = 10; // Process 10 nodes per frame

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.focusedNodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupVisuals.clear();
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        // Store nodes for batch processing instead of creating all at once
        this.pendingNodes = data.nodes.map((node, index) => ({ node, index }));
        this.isBatchProcessing = true;
        this.onHover = onHover;
    }

    private onHover: ((id: string | number | null) => void) | null = null;

    processBatch(): boolean {
        if (!this.isBatchProcessing || this.pendingNodes.length === 0) {
            this.isBatchProcessing = false;
            return false;
        }

        const batch = this.pendingNodes.splice(0, this.batchSize);
        batch.forEach(({ node, index }) => {
            const sprite = this.createNodeSprite(node, index, this.onHover!);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });

        return this.pendingNodes.length > 0;
    }

    createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void): NodeSprite {
        const container = new PIXI.Container() as NodeSprite;
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Start invisible/small for entrance animation
        container.scale.set(0);

        container.nodeData = node;
        container.nodeIndex = index;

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
        glowDot.fill({ color: (COLORS as Record<string, number>)[node.type], alpha: 0.6 });
        glowDot.circle(0, 0, 12);
        glowDot.fill({ color: (COLORS as Record<string, number>)[node.type], alpha: 0.9 });
        glowDot.label = 'glowDot';
        glowDot.visible = false;
        container.addChild(glowDot);

        // Level 3: Badge
        const badge = new PIXI.Container();
        const badgeGfx = new PIXI.Graphics();
        const badgeRadius = 24;
        const badgeColor = (COLORS as Record<string, number>)[node.type];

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

    animateHover(container: NodeSprite, isHovered: boolean) {
        // Don't animate hidden/hiding nodes
        if (container.isHiding) return;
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

    syncSprites(nodes: NodeData[], groupSystem?: GroupSystem) {
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const screen = this.app.screen;
        const { enabled, nodeDepthEnabled } = this.parallaxSystem.config;

        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];

                if (node.zDepth === undefined) {
                    node.zDepth = this.calculateNodeZDepth(node);
                }

                let parallaxX = 0, parallaxY = 0, parallaxScale = 1;

                if (enabled && nodeDepthEnabled) {
                    let zDepth = node.zDepth;
                    if (node.groupId && groupSystem) {
                        const group = groupSystem.computedGroups.get(node.groupId);
                        if (group && group.zDepth !== undefined) zDepth = group.zDepth;
                    }

                    const offset = this.parallaxSystem.getWorldOffset(node.x, node.y, zDepth, transform, screen);
                    parallaxX = offset.x;
                    parallaxY = offset.y;
                    parallaxScale = this.parallaxSystem.getScale(node.zDepth, 2);
                }

                sprite.x = node.x + parallaxX;
                sprite.y = node.y + parallaxY;
                
                // Apply parallax scale to all child elements for depth effect at all levels
                const heatDot = sprite.getChildByLabel('heatDot');
                const glowDot = sprite.getChildByLabel('glowDot');
                const badge = sprite.getChildByLabel('badge');
                const miniCard = sprite.getChildByLabel('miniCard');
                const fullCard = sprite.getChildByLabel('fullCard');

                // Apply scale to individual elements for depth effect at all levels
                if (heatDot) heatDot.scale.set(parallaxScale);
                if (glowDot) glowDot.scale.set(parallaxScale);
                if (badge) badge.scale.set(parallaxScale);
                if (miniCard) miniCard.scale.set(this.cardScale.mini * parallaxScale);
                if (fullCard) fullCard.scale.set(this.cardScale.full * parallaxScale);
            }
        });
    }

    updateVisibility(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            const sprite = this.nodeSprites[i];
            if (!sprite) return;

            const shouldBeVisible = !node._isHidden;

            if (shouldBeVisible) {
                if (!sprite.visible || sprite.isHiding) {
                    sprite.visible = true;
                    sprite.isHiding = false;
                    sprite.eventMode = 'static';
                    gsap.to(sprite.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(1.7)", overwrite: 'auto' });
                }
            } else {
                if (sprite.visible && !sprite.isHiding) {
                    sprite.isHiding = true;
                    sprite.eventMode = 'none'; // Disable interactions immediately
                    gsap.to(sprite.scale, {
                        x: 0, y: 0,
                        duration: 0.3,
                        ease: "power2.in",
                        overwrite: 'auto',
                        onComplete: () => { if (sprite.isHiding) sprite.visible = false; }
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

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: EdgeData[]) {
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

        const isFocusMode = selectedId !== null;
        const blurFilters = isFocusMode ? [this.blurFilter] : null;

        // Apply Blur to Background Layers
        this.groupsContainer.filters = blurFilters;
        this.edgesContainer.filters = blurFilters;
        this.nodesContainer.filters = blurFilters;
        this.groupLabels.filters = blurFilters;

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
                        if (targetNode._isHidden) return;

                        const guide = this.getGuideFromPool();
                        guide.targetIndex = targetIndex;
                        guide.targetId = targetNode.id;
                        guide.sourceIndex = index;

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

        // Sort nodes into focused/unfocused containers
        if (isFocusMode) {
            this.nodeSprites.forEach((sprite, index) => {
                // Keep connected nodes and hovered node sharp
                const isFocused = this.connectedNodes.has(index) || sprite === this.hoveredNodeSprite;
                
                if (isFocused) {
                    if (sprite.parent !== this.focusedNodesContainer) {
                        this.focusedNodesContainer.addChild(sprite);
                    }
                } else {
                    if (sprite.parent !== this.nodesContainer) {
                        this.nodesContainer.addChild(sprite);
                    }
                }
            });
        } else {
            // Reset: Move everything back to nodesContainer
            while (this.focusedNodesContainer.children.length > 0) {
                this.nodesContainer.addChild(this.focusedNodesContainer.children[0]);
            }
        }

        // Force update detail to refresh dimming state
        if (this.lastCameraSystem) {
            this.updateDetailLevel(this.lastCameraSystem, true);
        }
    }

    render(data: GraphData, groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        this.drawGroups(groupSystem, cameraSystem, isGroupingEnabled);
        this.drawEdges(data, cameraSystem, groupSystem); // Pass group system for parallax consistency
        this.syncGuides(data.nodes, groupSystem); // Pass group system for parallax consistency
        this.syncSprites(data.nodes, groupSystem); // Apply parallax effect with group system
        this.updateDetailLevel(cameraSystem);
    }

    resetNodeVisuals() {
        this.nodeSprites.forEach(sprite => {
            if (!sprite.visible || sprite.isHiding) return;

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

        // Cache camera transform for parallax calculations
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        const currentIds = new Set<string>();

        // 1. Sync Computed Groups -> Visuals (Enter & Update)
        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;
            currentIds.add(group.id);

            // Calculate and store z-depth if not already set
            if (group.zDepth === undefined) {
                group.zDepth = groupSystem.calculateGroupZDepth(group);
            }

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
            visual._color = group.color;
            visual._label = group.label;
            visual._count = group.nodes.length;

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

        // 3. Draw Active Visuals with Parallax
        this.groupVisuals.forEach((visual, id) => {
            if (visual.scale < 0.01) return;

            const group = groupSystem.computedGroups.get(id);
            if (!group) return;

            const color = visual._color || COLORS.project;
            const labelText = visual._label || id;
            const count = visual._count || 0;

            // Calculate parallax offset for group
            let parallaxX = 0;
            let parallaxY = 0;
            let parallaxScale = 1;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.groupDepthEnabled) {
                const zDepth = group.zDepth || 0.5;
                const screenX = visual.x * scale + transform.x;
                const screenY = visual.y * scale + transform.y;
                const distX = (screenX - centerX) / centerX;
                const distY = (screenY - centerY) / centerY;
                
                // Parallax offset (groups move differently based on depth)
                const offset = this.parallaxSystem.getOffset(distX, distY, zDepth);
                parallaxX = offset.x;
                parallaxY = offset.y;
                
                // Parallax scale (closer groups appear larger) - LIMITED to prevent overlapping
                // Use smaller multiplier (1 instead of 4) to keep groups from overlapping
                // Clamp to minimum 0.5 to prevent negative scale (mirroring effect)
                parallaxScale = this.parallaxSystem.getScale(zDepth, 1);
            }

            const r = visual.radius * visual.scale * parallaxScale;
            const alphaScale = visual.scale;

            const alpha = (zoomLevel.detail >= 4 ? 0.03 : 0.08) * alphaScale;
            const borderAlpha = (zoomLevel.detail >= 4 ? 0.08 : 0.2) * alphaScale;

            // Apply parallax offset to group position
            const groupX = visual.x + parallaxX;
            const groupY = visual.y + parallaxY;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(groupX, groupY, r);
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
            // Apply parallax offset to label position
            label.x = groupX;
            label.y = groupY - r - 20;
            label.text = `${labelText.toUpperCase()}\n${count}`;
            label.alpha = (zoomLevel.detail === 5 ? 0.15 : 0.9) * alphaScale;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem, groupSystem?: GroupSystem) {
        this.edgesGraphics.clear();
        this.focusedEdgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();
        const isFocusMode = this.selectedNodeSprite !== null;

        // Cache camera transform for performance
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if (source._isHidden || target._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && (this.selectedNodeSprite.nodeIndex === edge.source || this.selectedNodeSprite.nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && (this.hoveredNodeSprite.nodeIndex === edge.source || this.hoveredNodeSprite.nodeIndex === edge.target));

            const targetGraphics = (isHighlighted && isFocusMode) ? this.focusedEdgesGraphics : this.edgesGraphics;

            // Optimized parallax offset calculation (inline for performance)
            let sourceX = source.x;
            let sourceY = source.y;
            let targetX = target.x;
            let targetY = target.y;
            let avgZDepth = 0.5;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.edgeDepthEnabled) {
                // Use group's z-depth for parallax offset if node belongs to a group
                // This ensures edges stay consistent with group parallax
                let sourceZ = source.zDepth ?? this.calculateNodeZDepth(source);
                let targetZ = target.zDepth ?? this.calculateNodeZDepth(target);
                
                if (source.groupId && groupSystem) {
                    const sourceGroup = groupSystem.computedGroups.get(source.groupId);
                    if (sourceGroup && sourceGroup.zDepth !== undefined) {
                        sourceZ = sourceGroup.zDepth;
                    }
                }
                
                if (target.groupId && groupSystem) {
                    const targetGroup = groupSystem.computedGroups.get(target.groupId);
                    if (targetGroup && targetGroup.zDepth !== undefined) {
                        targetZ = targetGroup.zDepth;
                    }
                }
                
                const sourceScreenX = source.x * scale + transform.x;
                const sourceScreenY = source.y * scale + transform.y;
                const targetScreenX = target.x * scale + transform.x;
                const targetScreenY = target.y * scale + transform.y;
                
                const sourceDistX = (sourceScreenX - centerX) / centerX;
                const sourceDistY = (sourceScreenY - centerY) / centerY;
                const targetDistX = (targetScreenX - centerX) / centerX;
                const targetDistY = (targetScreenY - centerY) / centerY;
                
                const sourceOffset = this.parallaxSystem.getOffset(sourceDistX, sourceDistY, sourceZ);
                const targetOffset = this.parallaxSystem.getOffset(targetDistX, targetDistY, targetZ);

                sourceX = source.x + sourceOffset.x;
                sourceY = source.y + sourceOffset.y;
                targetX = target.x + targetOffset.x;
                targetY = target.y + targetOffset.y;

                // Calculate average z-depth for edge styling
                avgZDepth = (sourceZ + targetZ) / 2;
            }

            // Adjust alpha and width based on z-depth (closer = more visible)
            const depthAlpha = 0.5 + avgZDepth * 0.5;
            const depthWidth = 1 + avgZDepth * 0.5;

            const alpha = isHighlighted ? 0.8 * depthAlpha : (level.detail <= 2 ? 0.15 * depthAlpha : 0.3 * depthAlpha);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 * depthWidth : depthWidth;

            targetGraphics.moveTo(sourceX, sourceY);
            targetGraphics.lineTo(targetX, targetY);
            targetGraphics.stroke({ color, width, alpha });
        });
    }

    private syncGuides(nodes: NodeData[], groupSystem?: GroupSystem) {
        if (this.activeGuides.length === 0) return;

        const offsetDist = 90; // Increased distance from center

        // Cache camera transform for performance
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        this.activeGuides.forEach(guide => {
            const source = nodes[guide.sourceIndex!];
            const target = nodes[guide.targetIndex!];

            if (!source || !target) return;

            const angle = Math.atan2(target.y - source.y, target.x - source.x);

            // Calculate parallax offset for source node (guides should stick to the edge line)
            let sourceX = source.x;
            let sourceY = source.y;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.edgeDepthEnabled) {
                // Use group's z-depth for parallax offset if node belongs to a group
                let sourceZ = source.zDepth ?? this.calculateNodeZDepth(source);
                
                if (source.groupId && groupSystem) {
                    const sourceGroup = groupSystem.computedGroups.get(source.groupId);
                    if (sourceGroup && sourceGroup.zDepth !== undefined) {
                        sourceZ = sourceGroup.zDepth;
                    }
                }
                
                const sourceScreenX = source.x * scale + transform.x;
                const sourceScreenY = source.y * scale + transform.y;
                
                const sourceDistX = (sourceScreenX - centerX) / centerX;
                const sourceDistY = (sourceScreenY - centerY) / centerY;
                
                const sourceOffset = this.parallaxSystem.getOffset(sourceDistX, sourceDistY, sourceZ);

                sourceX = source.x + sourceOffset.x;
                sourceY = source.y + sourceOffset.y;
            }

            guide.x = sourceX + Math.cos(angle) * offsetDist;
            guide.y = sourceY + Math.sin(angle) * offsetDist;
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

    /**
     * Perform a hit test against all nodes, accounting for current camera and parallax
     */
    public hitTest(x: number, y: number, nodes: NodeData[], cameraSystem: CameraSystem): string | number | null {
        const t = cameraSystem.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;

        const level = cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const hitPadding = NODE_HIT_RADII.PADDING;

        for (let i = nodes.length - 1; i >= 0; i--) {
            const node = nodes[i];
            if (node._isHidden) continue;

            // Calculate parallax offset for hit testing
            const parallaxOffset = this.calculateParallaxOffset(node, cameraSystem);
            const nodeX = node.x + parallaxOffset.x;
            const nodeY = node.y + parallaxOffset.y;

            const dx = wx - nodeX;
            const dy = wy - nodeY;

            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) return node.id;
            } else {
                const dim = detail === 4 ? CARD_DIMENSIONS.MINI : CARD_DIMENSIONS.FULL;
                const s = detail === 4 ? this.cardScale.mini : this.cardScale.full;
                const hw = (dim.w * s) / 2 + hitPadding;
                const hh = (dim.h * s) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) return node.id;
            }
        }
        return null;
    }
}
```

## File: packages/axura-visual/src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig, AgentConfig, ParallaxConfig, GraphLayer } from '../types';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Core
import { SignalBus } from './core/SignalBus';
import { EVENTS } from './core/events';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { BackgroundSystem } from './systems/BackgroundSystem';
import { AgentSystem } from './systems/AgentSystem';
import { ParallaxSystem } from './systems/ParallaxSystem';
import { FilterEngine } from './FilterEngine';
import { FilterState } from '../types/filter';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    
    // Core
    bus: SignalBus;

    // Systems
    groupSystem: GroupSystem;
    physicsSystem: PhysicsSystem;
    backgroundSystem: BackgroundSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    agentSystem: AgentSystem;
    parallaxSystem: ParallaxSystem;
    filterEngine: FilterEngine;

    // Data & Config
    graphData: GraphData;
    physicsConfig: PhysicsConfig;
    groupingField: GroupingField = 'groupId';
    isGroupingEnabled: boolean = true;
    cameraConfig: CameraConfig;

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
        this.cameraConfig = state.cameraConfig;

        // Initialize Core
        this.bus = new SignalBus();

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.backgroundSystem = new BackgroundSystem(this.app);
        this.parallaxSystem = new ParallaxSystem(this.bus);
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer, this.bus);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer, this.bus, this.parallaxSystem);
        this.agentSystem = new AgentSystem(this.app, this.bus);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);
        this.agentSystem.updateConfig(state.agentConfig);

        if (this.agentSystem.agentRenderer) {
            this.agentSystem.agentRenderer.setParallaxSystem(this.parallaxSystem);
        }

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.bus,
            this.hitTestNode.bind(this),
            () => ({ x: this.worldContainer.x, y: this.worldContainer.y, zoom: this.cameraSystem.currentZoom }),
            this.hitTestAgent.bind(this)
        );
        this.inputSystem.updateConfig(this.cameraConfig);

        // Restore Tunnel Vision state if active
        if (state.isTunnelVisionEnabled) {
            this.setTunnelVision(true);
            if (state.selectedNodeId) {
                this.cameraSystem.trackNode(state.selectedNodeId);
            }
        }

        // Apply initial background config
        this.backgroundSystem.updateConfig(state.backgroundConfig);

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
            resolution: window.devicePixelRatio, // Don't force higher resolution
            autoDensity: true,
            powerPreference: 'high-performance',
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

        // Agent System Setup
        // We want agents to be part of the world (move with camera) but ALWAYS on top of nodes.
        // We enable sorting on worldContainer and give agents a high z-index.
        this.worldContainer.sortableChildren = true;
        this.worldContainer.addChild(this.agentSystem.container);
        
        // Initial Layer Apply
        this.updateLayerConfig(useGraphStore.getState().layers);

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

        // Process initial batch of nodes
        this.renderSystem.processBatch();

        window.addEventListener('resize', () => {
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
                this.backgroundSystem.resize(this.app.screen.width, this.app.screen.height);
            }
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;

            // Process batch node creation if pending
            this.renderSystem.processBatch();

            this.stepPhysics();

            const autoPan = this.inputSystem.processAutoPan(this.app.screen.width, this.app.screen.height);

            if (Math.abs(autoPan.x) > 0.01 || Math.abs(autoPan.y) > 0.01) {
                // Manual pan overrides other movements
                this.cameraSystem.pan(autoPan.x, autoPan.y);
            }

            // 2. Update Background (Parallax)
            const worldTransform = this.cameraSystem.getWorldTransform();
            this.backgroundSystem.update(-worldTransform.x / worldTransform.scale, -worldTransform.y / worldTransform.scale, worldTransform.scale);

            // 3. Update Agents (floating fleet)
            // Use deltaMS for smoother animation regardless of FPS
            const delta = this.app.ticker.deltaMS / 16.67; // Normalize to ~60fps
            this.agentSystem.updateAgents(delta, this.graphData.nodes);

            // 4. Render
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
        this.bus.emit(EVENTS.GRAPH.DATA_SET, data);
        this.lastVisibleNodeIds = null; // Reset cache on new data
        this.filterEngine.setData(data);
        this.graphData.nodes.forEach(node => {
            if (typeof node.vx === 'undefined') node.vx = 0;
            if (typeof node.vy === 'undefined') node.vy = 0;
            node.isSleeping = false;
            node._isHidden = false;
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

        // Reduced from 150 to 10 to prevent startup lag/freezing.
        // The rest of the stabilization will happen visually.
        for (let i = 0; i < 10; i++) {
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

        this.graphData.nodes.forEach(n => n.isSleeping = false);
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
            this.graphData.nodes.forEach(n => n.isSleeping = false);
        }
    }

    updateCameraConfig(config: CameraConfig) {
        this.cameraConfig = config;
        this.inputSystem.updateConfig(config);
    }

    updateCardScale(scale: CardScaleConfig) {
        this.renderSystem.updateCardScale(scale);
    }

    updateAgentConfig(config: AgentConfig) {
        // Handle enabled state change
        if (config.enabled !== undefined) {
            this.agentSystem.container.visible = config.enabled;
        }
        this.agentSystem.updateConfig(config);
    }

    updateBackgroundConfig(config: import('../types').BackgroundConfig) {
        this.backgroundSystem.updateConfig(config);
    }

    updateParallaxConfig(config: ParallaxConfig) {
        this.parallaxSystem.updateConfig(config);
    }

    updateLayerConfig(layers: GraphLayer[]) {
        // Map layer types to their respective containers
        const containerMap: Record<string, PIXI.Container[]> = {
            'agents': [this.agentSystem.container],
            'nodes': [
                this.renderSystem.nodesContainer, 
                this.renderSystem.focusedNodesContainer
            ],
            'edges': [
                this.renderSystem.edgesContainer, 
                this.renderSystem.focusedEdgesContainer
            ],
            'groups': [
                this.renderSystem.groupsContainer, 
                this.renderSystem.groupLabels
            ]
        };

        // Apply z-index and visibility
        // The array is ordered 0 (Top) to N (Bottom) in the UI usually, 
        // but standard zIndex is 0 (Bottom) to N (Top). 
        // If the UI list has index 0 as "Top", we need to reverse the index for zIndex.
        // Let's assume the UI list is [Top, ..., Bottom].
        
        const len = layers.length;
        
        layers.forEach((layer, index) => {
            const containers = containerMap[layer.type];
            if (!containers) return;
            
            // Higher index in array = Lower zIndex (assuming UI list is Top-to-Bottom)
            // OR Lower index in array = Top (standard Layer panel behavior)
            const zIndex = (len - 1 - index) * 100;

            containers.forEach((c, i) => {
                c.zIndex = zIndex + i; // +i ensures sub-containers (like focused nodes) sit slightly above regular
                c.visible = layer.visible;
                
                // Special handling for nodes to manage the hiding state transition properly
                if (layer.type === 'nodes' && !layer.visible) {
                    // If we just hid nodes, we might need to reset hover states
                    useGraphStore.getState().setHoveredNode(null);
                }
            });
        });
        
        this.worldContainer.sortChildren();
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

            node._isHidden = isHidden;
            if (!isHidden) {
                visibleCount++;
                // Only wake up visible nodes to settle new layout
                node.isSleeping = false;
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
        const nodes = this.graphData.nodes.filter(n => n._isHidden !== true);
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
        return this.renderSystem.hitTest(
            x,
            y,
            this.graphData.nodes,
            this.cameraSystem
        );
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        this.cameraSystem.trackNode(nodeId);
        this.bus.emit(EVENTS.GRAPH.NODE_SELECTED, nodeId);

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
        this.bus.emit(EVENTS.GRAPH.NODE_HOVERED, nodeId);
        this.renderSystem.updateSelectionState(
            useGraphStore.getState().selectedNodeId,
            nodeId,
            this.graphData.nodes,
            this.graphData.edges
        );
    }

    hitTestAgent(x: number, y: number): string | null {
        return this.agentSystem.hitTestAgent(x, y);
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
        this.bus.emit(EVENTS.APP.DESTROY);
        this.bus.removeAllListeners();
        if (this.unsubscribeFilterStore) {
            this.unsubscribeFilterStore();
        }
        this.isDestroyed = true;
        if (this.agentSystem) {
            this.agentSystem.destroy();
        }
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```

## File: packages/axura-visual/package.json
```json
{
  "name": "@axura/visual",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/axura-visual.umd.js",
  "module": "./dist/axura-visual.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/axura-visual.es.js",
      "require": "./dist/axura-visual.umd.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": [
    "dist"
  ],
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "check": "tsc --noEmit"
  },
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },
  "dependencies": {
    "@axura/schema": "workspace:*",
    "clsx": "2.1.1",
    "gsap": "^3.12.5",
    "lucide-react": "^0.563.0",
    "pixi.js": "8.15.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@types/react": "18.3.27",
    "@types/react-dom": "18.3.7",
    "@vitejs/plugin-react-swc": "3.11.0",
    "autoprefixer": "10.4.23",
    "tailwindcss": "3.4.19",
    "typescript": "5.9.3",
    "vite": "5.4.21",
    "vite-plugin-dts": "^4.5.4"
  }
}
```

## File: package.json
```json
{
  "name": "axura-visual-monorepo",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "workspaces": [
    "packages/*",
    "apps/*"
  ],
  "scripts": {
    "dev": "bun --filter axura-web dev",
    "build": "bun --filter '*' build",
    "check": "bun --filter '*' check",
    "lint": "biome check .",
    "format": "biome check --write ."
  },
  "dependencies": {
    "clsx": "2.1.1",
    "gsap": "^3.12.5",
    "lucide-react": "^0.563.0",
    "pixi.js": "8.15.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@biomejs/biome": "1.9.4",
    "@types/react": "18.3.27",
    "@types/react-dom": "18.3.7",
    "@types/node": "20.19.30",
    "@vitejs/plugin-react-swc": "3.11.0",
    "autoprefixer": "10.4.23",
    "postcss": "8.5.6",
    "tailwindcss": "3.4.19",
    "typescript": "5.9.3",
    "vite": "5.4.21",
    "react": "18.3.1",
    "react-dom": "18.3.1"
  }
}
```
