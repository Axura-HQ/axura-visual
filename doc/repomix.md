# Directory Structure
```
apps/
  web/
    src/
      data.ts
    package.json
packages/
  axura-visual/
    src/
      components/
        AxuraGraph.tsx
      engine/
        systems/
          AgentSystem.ts
          GroupSystem.ts
          PhysicsSystem.ts
          RenderSystem.ts
        FilterEngine.ts
        GraphEngine.ts
      store/
        filterStore.ts
        graphStore.ts
      types/
        agent.ts
        filter.ts
        index.ts
      utils/
        helpers.ts
        mockData.ts
    package.json
    tsconfig.json
package.json
tsconfig.json
```

# Files

## File: apps/web/src/data.ts
```typescript
import { GraphData, NodeData, EdgeData, GroupData } from '@axura/visual';

const COLORS = {
  project: 0x38bdba,
  task: 0xf59e42,
  person: 0xa78bfa,
  milestone: 0x34d399,
  blocker: 0xef4444
};

export const generateGraphData = (): GraphData => {
    const nodes: NodeData[] = [];
    const edges: EdgeData[] = [];
    const groups: GroupData[] = [];
    const types = ['project', 'task', 'person', 'milestone', 'blocker'] as const;
    const statuses = ['active', 'pending', 'completed', 'blocked'] as const;
    const names = [
        'API Integration', 'UI Redesign', 'Database Migration', 'Auth System',
        'Sarah Chen', 'Mike Ross', 'Alex Kim', 'Jordan Lee', 'Casey Brown',
        'Sprint Review', 'Launch v2.0', 'Q4 Goals', 'Security Audit',
        'Performance Fix', 'Bug Triage', 'Code Review', 'Deploy Pipeline'
    ];
    
    const groupDefinitions = [
        { id: 'g1', name: 'Core Platform', color: COLORS.project, x: 0, y: 0 },
        { id: 'g2', name: 'Mobile App', color: COLORS.person, x: 800, y: -400 },
        { id: 'g3', name: 'Analytics', color: COLORS.task, x: -600, y: 400 },
        { id: 'g4', name: 'Security', color: COLORS.blocker, x: 400, y: 600 },
        { id: 'g5', name: 'Design Sys', color: COLORS.milestone, x: -800, y: -300 }
    ];
    
    groups.push(...groupDefinitions.map(({id, name, color}) => ({ id, name, color })));
    
    for (let i = 0; i < 80; i++) {
        const groupIndex = Math.floor(Math.random() * groupDefinitions.length);
        const group = groupDefinitions[groupIndex];
        
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 300 + 50;
        
        nodes.push({
            id: `n-${i}`,
            x: group.x + Math.cos(angle) * dist,
            y: group.y + Math.sin(angle) * dist,
            type: types[Math.floor(Math.random() * types.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            name: names[Math.floor(Math.random() * names.length)],
            priority: Math.floor(Math.random() * 5) + 1,
            progress: Math.floor(Math.random() * 100),
            assignees: Math.floor(Math.random() * 4) + 1,
            heat: Math.random(),
            groupId: group.id
        });
    }
    
    for (let i = 0; i < nodes.length; i++) {
        const numConnections = Math.floor(Math.random() * 3) + 1;
        for (let j = 0; j < numConnections; j++) {
            const target = Math.floor(Math.random() * nodes.length);
            if (target !== i) {
                edges.push({
                    source: i,
                    target: target,
                    strength: Math.random() * 0.5 + 0.5
                });
            }
        }
    }
    
    return { nodes, edges, groups };
};
```

## File: apps/web/package.json
```json
{
  "name": "axura-web",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "lint": "biome check .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@axura/visual": "workspace:*",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react-swc": "^3.5.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "typescript": "^5.2.2",
    "vite": "^5.3.1"
  }
}
```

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

## File: packages/axura-visual/src/store/filterStore.ts
```typescript
import { create } from 'zustand';
import { FilterState, PropertyFilter } from '../types/filter';

interface FilterStoreActions {
    // Filter Management
    addNodeFilter: (filter: Omit<PropertyFilter, 'id' | 'enabled'>) => string; // Returns new ID
    removeNodeFilter: (id: string) => void;
    toggleNodeFilter: (id: string) => void;
    updateNodeFilter: (id: string, updates: Partial<PropertyFilter>) => void;

    addEdgeFilter: (filter: Omit<PropertyFilter, 'id' | 'enabled'>) => string;
    removeEdgeFilter: (id: string) => void;
    toggleEdgeFilter: (id: string) => void; // Fixed: was toggleNodeFilter in comment reference

    // Depth Management
    setRelationshipDepth: (depth: number) => void;
    setDepthOrigin: (nodeId: string | number | null) => void;

    // Global Logic
    setComposition: (composition: 'AND' | 'OR') => void;

    // Presets
    loadPreset: (presetId: string) => void;
    savePreset: (name: string) => void;

    // Reset
    resetFilters: () => void;

    // Counts (set by engine)
    setVisibleCount: (visible: number, total: number) => void;
}

type FilterStore = FilterState & FilterStoreActions;

const generateId = () => Math.random().toString(36).substring(2, 9);

// Generic Reducers
const addItem = <T>(list: T[], item: Omit<T, 'id' | 'enabled'>): { list: T[], id: string } => {
    const id = generateId();
    return { list: [...list, { ...item, id, enabled: true } as unknown as T], id };
};
const removeItem = <T extends { id: string }>(list: T[], id: string) => list.filter(i => i.id !== id);
const toggleItem = <T extends { id: string, enabled: boolean }>(list: T[], id: string) => list.map(i => i.id === id ? { ...i, enabled: !i.enabled } : i);
const updateItem = <T extends { id: string }>(list: T[], id: string, u: Partial<T>) => list.map(i => i.id === id ? { ...i, ...u } : i);

export const useFilterStore = create<FilterStore>((set, get) => ({
    // Initial State
    nodeFilters: [],
    edgeFilters: [],
    relationshipDepth: -1, 
    depthOrigin: null,
    composition: 'AND',
    presets: [],
    visibleCount: 0,
    totalCount: 0,

    // Node Filters Actions
    addNodeFilter: (f) => {
        const { list, id } = addItem(get().nodeFilters, f);
        set({ nodeFilters: list });
        return id;
    },
    removeNodeFilter: (id) => set(s => ({ nodeFilters: removeItem(s.nodeFilters, id) })),
    toggleNodeFilter: (id) => set(s => ({ nodeFilters: toggleItem(s.nodeFilters, id) })),
    updateNodeFilter: (id, u) => set(s => ({ nodeFilters: updateItem(s.nodeFilters, id, u) })),

    // Edge Filters Actions
    addEdgeFilter: (f) => {
        const { list, id } = addItem(get().edgeFilters, f);
        set({ edgeFilters: list });
        return id;
    },
    removeEdgeFilter: (id) => set(s => ({ edgeFilters: removeItem(s.edgeFilters, id) })),
    toggleEdgeFilter: (id) => set(s => ({ edgeFilters: toggleItem(s.edgeFilters, id) })),

    // Depth
    setRelationshipDepth: (depth) => set({ relationshipDepth: depth }),
    setDepthOrigin: (nodeId) => set({ depthOrigin: nodeId }),

    // Logic
    setComposition: (composition) => set({ composition }),

    // Presets
    loadPreset: (presetId) => {
        const preset = get().presets.find(p => p.id === presetId);
        if (preset) {
            set({
                nodeFilters: [...preset.filters], // Clone to avoid ref issues
                relationshipDepth: preset.relationshipDepth,
                composition: preset.composition
            });
        }
    },

    savePreset: (name) => {
        const { nodeFilters, edgeFilters, relationshipDepth, composition } = get();
        const newPreset = {
            id: generateId(),
            name,
            filters: [...nodeFilters, ...edgeFilters],
            relationshipDepth,
            composition
        };
        set((state) => ({
            presets: [...state.presets, newPreset]
        }));
    },

    resetFilters: () => set({
        nodeFilters: [],
        edgeFilters: [],
        relationshipDepth: -1,
        depthOrigin: null
    }),

    setVisibleCount: (visible, total) => set({ visibleCount: visible, totalCount: total })
}));
```

## File: packages/axura-visual/src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig, AgentConfig, ParallaxConfig, GraphLayer, LayerType } from '../types';
import { ZOOM_LEVELS, DEFAULT_CAMERA_CONFIG, DEFAULT_PARALLAX_CONFIG } from '../utils/constants';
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
    activePanel: 'none' | 'settings' | 'filters' | 'group' | 'layers';
    setActivePanel: (panel: 'none' | 'settings' | 'filters' | 'group' | 'layers') => void;

  // Physics & Advanced Controls
  physicsConfig: PhysicsConfig;
  groupingField: GroupingField;
  setPhysicsConfig: (config: Partial<PhysicsConfig>) => void;
  setGroupingField: (field: GroupingField) => void;
  
  // Card Settings
  cardScale: CardScaleConfig;
  setCardScale: (scale: Partial<CardScaleConfig>) => void;

  // Background Settings
  backgroundConfig: BackgroundConfig;
  setBackgroundConfig: (config: Partial<BackgroundConfig>) => void;

  // Camera Settings
  cameraConfig: CameraConfig;
  setCameraConfig: (config: Partial<CameraConfig> | ((prev: CameraConfig) => Partial<CameraConfig>)) => void;

  // Agent Settings
  agentConfig: AgentConfig;
  setAgentConfig: (config: Partial<AgentConfig>) => void;

  // Parallax Settings
  parallaxConfig: ParallaxConfig;
  setParallaxConfig: (config: Partial<ParallaxConfig>) => void;

  // Layer Management
  layers: GraphLayer[];
  toggleLayer: (type: LayerType) => void;
  moveLayer: (type: LayerType, direction: 'up' | 'down') => void;

  // Agent Demo Actions
  assignRandomTargets: () => void;
  clearAllTargets: () => void;
  exitRandomAgents: (count?: number) => void;
  exitAllAgents: () => void;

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

  layers: [
    { type: 'agents', label: 'Agents', visible: true },
    { type: 'nodes', label: 'Nodes', visible: true },
    { type: 'edges', label: 'Connections', visible: true },
    { type: 'groups', label: 'Groups', visible: true },
  ],

  toggleLayer: (type) => {
    set(state => ({
      layers: state.layers.map(l => l.type === type ? { ...l, visible: !l.visible } : l)
    }));
    withEngine(get, (e) => e.updateLayerConfig(get().layers));
  },

  moveLayer: (type, direction) => {
    const state = get();
    const index = state.layers.findIndex(l => l.type === type);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === state.layers.length - 1) return;

    const newLayers = [...state.layers];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newLayers[index], newLayers[swapIndex]] = [newLayers[swapIndex], newLayers[index]];
    
    set({ layers: newLayers });
    withEngine(get, (e) => e.updateLayerConfig(newLayers));
  },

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

  backgroundConfig: {
    enabled: true,
    speed: 1.0,
    opacity: 1.0,
    nebulaDensity: 0.5
  },

  setBackgroundConfig: (config) => {
    set((state) => ({ backgroundConfig: { ...state.backgroundConfig, ...config } }));
    withEngine(get, (e) => e.updateBackgroundConfig(get().backgroundConfig));
  },

  cameraConfig: DEFAULT_CAMERA_CONFIG,

  setCameraConfig: (input) => {
    set((state) => {
      const newConfig = typeof input === 'function' ? input(state.cameraConfig) : input;
      // Deep merge for panning object to prevent overwrites
      let panning = state.cameraConfig.panning;
      if (newConfig.panning) {
          panning = { ...panning, ...newConfig.panning };
      }
      
      const merged = { 
          ...state.cameraConfig, 
          ...newConfig,
          panning 
      };
      return { cameraConfig: merged };
    });
    withEngine(get, (e) => e.updateCameraConfig(get().cameraConfig));
  },

  agentConfig: {
    enabled: true,
    count: 12,

    // === MOVEMENT ===
    speed: 1.5,
    acceleration: 0.8,
    deceleration: 0.9,
    turnSpeed: 0.15,
    orbitSpeed: 1.0,
    orbitRadius: 1.0,
    orbitTilt: 0.3,
    orbitVariation: 0.2,

    // === VISUAL ===
    size: 1.0,
    sizeVariation: 0.2,
    glowIntensity: 1.0,
    glowSize: 1.0,
    trailLength: 8,
    trailWidth: 1.0,
    trailFade: 0.85,
    pulseSpeed: 1.0,

    // === COLLISION AVOIDANCE ===
    avoidanceRadius: 150,
    avoidanceStrength: 1.0,
    avoidanceSmoothing: 0.9,
    separationWeight: 1.5,
    alignmentWeight: 0.5,
    cohesionWeight: 0.3,

    // === LASER BEAMING ===
    beamEnabled: true,
    beamIntensity: 1.0,
    beamWidth: 1.0,
    beamRange: 150,
    beamPulseSpeed: 1.0,
    beamColorShift: 0.3,
    approachSpeed: 2.0,
    approachCurve: 0.5,
    hoverSpeed: 0.8,
    hoverRadius: 60,
    hoverJitter: 0.3,

    // === ENTRANCE/EXIT (WARP) ===
    warpSpeed: 1.0,
    warpCurve: 0.6,
    entranceSpread: 200,
    exitSpread: 200,
    cometTrailLength: 20,
    cometGlowIntensity: 2.0,

    // === IDLE BEHAVIOR ===
    idleTimeout: 300,           // 5 minutes in seconds
    idleOrbitSpeed: 0.5,
    idleOrbitRadius: 120,
    idleWander: 0.2,

    // === AGENT TYPES ===
    humanRatio: 0.5,
    humanSpeedBonus: 1.2,
    aiSpeedBonus: 1.0,
    humanColor: '#3b82f6',
    aiColor: '#10b981',

    // === FORMATION ===
    formationType: 'swarm',
    formationTightness: 0.7,
    formationSpeed: 0.9,

    // === INTERACTION ===
    hoverScale: 1.3,
    selectedScale: 1.5,
    hitRadius: 30
  },

  setAgentConfig: (config) => {
    set((state) => ({ agentConfig: { ...state.agentConfig, ...config } }));
    withEngine(get, (e) => e.updateAgentConfig(get().agentConfig));
  },

  parallaxConfig: DEFAULT_PARALLAX_CONFIG,

  setParallaxConfig: (config) => {
    set((state) => ({ parallaxConfig: { ...state.parallaxConfig, ...config } }));
    withEngine(get, (e) => e.updateParallaxConfig(get().parallaxConfig));
  },

  // Agent Demo Actions
  assignRandomTargets: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.setRandomTargets(e.graphData.nodes);
      }
    });
  },

  clearAllTargets: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.clearAllTargets();
      }
    });
  },

  exitRandomAgents: (count = 3) => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.exitRandomAgents(count);
      }
    });
  },

  exitAllAgents: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.exitAllAgents();
      }
    });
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

## File: packages/axura-visual/src/types/agent.ts
```typescript
export interface AgentData {
  id: string;
  x: number;
  y: number;
  zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
  vx: number;
  vy: number;
  type: 'human' | 'ai';
  name: string;
  energy: number;
  targetNodeId?: string | number | null;
  isBeaming: boolean;
  beamProgress: number;
  color: number;
  size: number;
  pulsePhase: number;
  rotation: number;
  rotationSpeed: number;
  orbitCenterX: number;
  orbitCenterY: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  floatOffset: number;
  floatSpeed: number;
  trail: { x: number; y: number; alpha: number }[];
  // Edge entrance/exit
  isEntering: boolean;
  isExiting: boolean;
  entranceProgress: number;
  exitProgress: number;
  entranceEdge: 'top' | 'bottom' | 'left' | 'right';
  exitEdge: 'top' | 'bottom' | 'left' | 'right';
  // Collision avoidance
  avoidanceVector: { x: number; y: number };
  avoidanceStrength: number;
  // Target approach behavior
  isApproaching: boolean;
  approachProgress: number;
  approachOffset: { x: number; y: number };
  // Beam effects
  beamIntensity: number;
  beamPulsePhase: number;
  // Idle behavior after beaming
  lastTargetNodeId?: string | number | null;
  idleStartTime?: number;
  // Interaction state
  isHovered: boolean;
  isSelected: boolean;
  // Runtime properties
  entranceEdgePosition?: { x: number; y: number } | null;
  exitEdgePosition?: { x: number; y: number } | null;
  exitStartPosition?: { x: number; y: number } | null;
  approachPosition?: { x: number; y: number } | null;
  approachStartPosition?: { x: number; y: number } | null;
  hasReachedApproach?: boolean;
}
```

## File: packages/axura-visual/src/types/filter.ts
```typescript
export type FilterOperator =
    | 'eq'
    | 'neq'
    | 'contains'
    | 'between'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'in'
    | 'notIn';

export type FilterValue = string | number | boolean | Date | [number, number] | [Date, Date] | (string | number)[];

export interface PropertyFilter {
    id: string;
    property: string; // e.g., 'type', 'status', 'heat', 'progress'
    operator: FilterOperator;
    value: FilterValue;
    enabled: boolean;
    label?: string; // Optional custom label
}

export interface FilterPreset {
    id: string;
    name: string;
    filters: PropertyFilter[];
    relationshipDepth: number;
    composition: 'AND' | 'OR';
}

export interface FilterState {
    nodeFilters: PropertyFilter[];
    edgeFilters: PropertyFilter[];

    // Depth settings
    relationshipDepth: number; // -1 for infinite/all, 0 for none, 1, 2, ...
    depthOrigin: string | number | null; // Node ID to calculate depth from

    // Logic
    composition: 'AND' | 'OR';

    // Presets
    presets: FilterPreset[];

    // Counts (managed by engine, read by UI)
    visibleCount: number;
    totalCount: number;
}
```

## File: packages/axura-visual/src/types/index.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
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
  _isHidden?: boolean;
  isSleeping?: boolean;
  [key: string]: string | number | boolean | object | null | undefined;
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
  [key: string]: string | number | boolean | object | null | undefined;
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

export interface BackgroundConfig {
  enabled: boolean;
  speed: number;
  opacity: number;
  nebulaDensity: number;
}

export interface ParallaxConfig {
  enabled: boolean;
  strength: number; // How much z-depth affects visual position (0-10)
  scaleStrength: number; // How much z-depth affects scale (0-10)
  nodeDepthEnabled: boolean; // Enable parallax for nodes
  agentDepthEnabled: boolean; // Enable parallax for agents
  groupDepthEnabled: boolean; // Enable parallax for groups
  edgeDepthEnabled: boolean; // Enable parallax for edges
}

export type LayerType = 'agents' | 'nodes' | 'edges' | 'groups';

export interface GraphLayer {
  type: LayerType;
  label: string;
  visible: boolean;
}

export interface CameraConfig {
  zoomSensitivity: number;
  panMomentum: boolean;
  panFriction: number;     // 0.0 to 1.0 (For drag flinging)
  panning: {
    enabled: boolean;
    mode: 'edge' | 'cursor'; // 'edge' = Classic RTS, 'cursor' = Joystick/Touchpad feel
    activeMode: 'always' | 'keyhold' | 'keytoggle'; // 'always' = always on, 'keyhold' = hold key to pan, 'keytoggle' = press to toggle
    activationKey: 'Control' | 'Shift' | 'Alt' | 'Space' | 'Meta';
    speed: number;        // Max speed
    zoneSize: number;     // Pixel distance for Edge mode
    deadzone: number;     // 0.0-1.0% radius for Cursor mode
    smoothing: number;    // 0.0-1.0, Lower = more momentum/slide
    // Granular speed control
    minSpeed: number;     // Minimum speed (for fine control at edge of deadzone)
    speedCurve: number;   // 1.0 = linear, 2.0+ = exponential curve for precision
    // Edge mode specific
    edgePower: number;    // Easing power for edge panning (1.0 = linear, 2.0+ = ease-in)
    // Cursor mode specific
    cursorResponse: 'linear' | 'exponential' | 'sigmoid'; // Response curve type
    // Invert directions
    invertX: boolean;
    invertY: boolean;
  };
}

export interface AgentConfig {
  enabled: boolean;
  count: number;

  // === MOVEMENT ===
  speed: number;
  acceleration: number;      // How quickly agents reach max speed
  deceleration: number;      // How quickly agents slow down
  turnSpeed: number;         // How quickly agents can change direction
  orbitSpeed: number;
  orbitRadius: number;
  orbitTilt: number;         // Orbit plane tilt (0-1)
  orbitVariation: number;    // Random variation in orbit radius

  // === VISUAL ===
  size: number;
  sizeVariation: number;     // Random size variation
  glowIntensity: number;     // Halo glow strength
  glowSize: number;          // Halo size multiplier
  trailLength: number;
  trailWidth: number;        // Trail thickness
  trailFade: number;         // How quickly trail fades (0-1)
  pulseSpeed: number;        // Pulsing animation speed

  // === COLLISION AVOIDANCE ===
  avoidanceRadius: number;
  avoidanceStrength: number;
  avoidanceSmoothing: number; // Smoothing factor for avoidance vectors
  separationWeight: number;   // How much agents avoid each other
  alignmentWeight: number;    // How much agents align with neighbors
  cohesionWeight: number;     // How much agents group together

  // === LASER BEAMING ===
  beamEnabled: boolean;
  beamIntensity: number;
  beamWidth: number;
  beamRange: number;
  beamPulseSpeed: number;     // Beam pulsing animation speed
  beamColorShift: number;     // Color variation in beam (0-1)
  approachSpeed: number;      // Speed when approaching target
  approachCurve: number;      // Curvature of approach path (0-1)
  hoverSpeed: number;         // Speed when hovering around target
  hoverRadius: number;        // Hover orbit radius
  hoverJitter: number;        // Random movement when hovering

  // === ENTRANCE/EXIT (WARP) ===
  warpSpeed: number;
  warpCurve: number;          // Curvature of warp path
  entranceSpread: number;     // How spread out entrance positions are
  exitSpread: number;         // How spread out exit positions are
  cometTrailLength: number;   // Trail length during warp
  cometGlowIntensity: number; // Glow intensity during warp

  // === IDLE BEHAVIOR ===
  idleTimeout: number;        // Seconds before auto-exit (0 = disabled)
  idleOrbitSpeed: number;     // Orbit speed when idle
  idleOrbitRadius: number;    // Orbit radius when idle
  idleWander: number;         // Random wandering when idle

  // === AGENT TYPES ===
  humanRatio: number;
  humanSpeedBonus: number;    // Speed multiplier for human agents
  aiSpeedBonus: number;       // Speed multiplier for AI agents
  humanColor: string;         // Human agent color (hex)
  aiColor: string;            // AI agent color (hex)

  // === FORMATION ===
  formationType: 'swarm' | 'v' | 'line' | 'circle' | 'random';
  formationTightness: number;  // How tight the formation is
  formationSpeed: number;     // Speed when in formation

  // === INTERACTION ===
  hoverScale: number;         // Scale multiplier on hover
  selectedScale: number;      // Scale multiplier when selected
  hitRadius: number;          // Hit test radius for interaction
}
```

## File: packages/axura-visual/src/utils/helpers.ts
```typescript
import { COLORS } from './constants';
import { NodeData } from '../types';

export function getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
        project: '◆',
        task: '▣',
        person: '●',
        milestone: '★',
        blocker: '⚠'
    };
    return icons[type] || '●';
}

export function truncate(str: string, len: number): string {
    return str.length > len ? str.slice(0, len) + '…' : str;
}

export function lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}

export function getHashColor(str: string, colors: number[] = [COLORS.project, COLORS.task, COLORS.person, COLORS.milestone, COLORS.blocker]): number {
    let hash = 0;
    for (let j = 0; j < str.length; j++) hash = str.charCodeAt(j) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

// Monotone Chain Convex Hull Algorithm
export function getConvexHull(points: {x: number, y: number}[]): {x: number, y: number}[] {
    points.sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);

    const cross = (o: {x: number, y: number}, a: {x: number, y: number}, b: {x: number, y: number}) => {
        return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    };

    const lower: {x: number, y: number}[] = [];
    for (const p of points) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper: {x: number, y: number}[] = [];
    for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }

    upper.pop();
    lower.pop();
    return lower.concat(upper);
}

export function getColorHex(type: string): number {
    return (COLORS as Record<string, number>)[type] || COLORS.task;
}

export function getColorString(type: string): string {
    const hex = getColorHex(type);
    return `#${hex.toString(16).padStart(6, '0')}`;
}

export function searchNodes(nodes: NodeData[], query: string): NodeData[] {
    if (!query || query.length < 2) return [];
    
    const lowerQuery = query.toLowerCase();
    
    return nodes
        .filter(n => {
            const nameMatch = n.name.toLowerCase().includes(lowerQuery);
            const typeMatch = n.type.toLowerCase().includes(lowerQuery);
            return nameMatch || typeMatch;
        })
        .sort((a, b) => {
            // Prioritize Exact Matches or "Starts With"
            const aName = a.name.toLowerCase();
            const bName = b.name.toLowerCase();
            const aStarts = aName.startsWith(lowerQuery);
            const bStarts = bName.startsWith(lowerQuery);
            
            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return 0;
        })
        .slice(0, 8); // Max 8 results
}
```

## File: packages/axura-visual/src/utils/mockData.ts
```typescript
import { GraphData, NodeData, EdgeData, GroupData } from '../types';
import { COLORS } from './constants';

export const generateGraphData = (): GraphData => {
    const nodes: NodeData[] = [];
    const edges: EdgeData[] = [];
    const groups: GroupData[] = [];
    const types = ['project', 'task', 'person', 'milestone', 'blocker'] as const;
    const statuses = ['active', 'pending', 'completed', 'blocked'] as const;
    const names = [
        'API Integration', 'UI Redesign', 'Database Migration', 'Auth System',
        'Sarah Chen', 'Mike Ross', 'Alex Kim', 'Jordan Lee', 'Casey Brown',
        'Sprint Review', 'Launch v2.0', 'Q4 Goals', 'Security Audit',
        'Performance Fix', 'Bug Triage', 'Code Review', 'Deploy Pipeline'
    ];
    
    const groupDefinitions = [
        { id: 'g1', name: 'Core Platform', color: COLORS.project, x: 0, y: 0 },
        { id: 'g2', name: 'Mobile App', color: COLORS.person, x: 800, y: -400 },
        { id: 'g3', name: 'Analytics', color: COLORS.task, x: -600, y: 400 },
        { id: 'g4', name: 'Security', color: COLORS.blocker, x: 400, y: 600 },
        { id: 'g5', name: 'Design Sys', color: COLORS.milestone, x: -800, y: -300 }
    ];
    
    groups.push(...groupDefinitions.map(({id, name, color}) => ({ id, name, color })));
    
    for (let i = 0; i < 80; i++) {
        const groupIndex = Math.floor(Math.random() * groupDefinitions.length);
        const group = groupDefinitions[groupIndex];
        
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 300 + 50;
        
        nodes.push({
            id: `n-${i}`,
            x: group.x + Math.cos(angle) * dist,
            y: group.y + Math.sin(angle) * dist,
            type: types[Math.floor(Math.random() * types.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            name: names[Math.floor(Math.random() * names.length)],
            priority: Math.floor(Math.random() * 5) + 1,
            progress: Math.floor(Math.random() * 100),
            assignees: Math.floor(Math.random() * 4) + 1,
            heat: Math.random(),
            groupId: group.id
        });
    }
    
    for (let i = 0; i < nodes.length; i++) {
        const numConnections = Math.floor(Math.random() * 3) + 1;
        for (let j = 0; j < numConnections; j++) {
            const target = Math.floor(Math.random() * nodes.length);
            if (target !== i) {
                edges.push({
                    source: i,
                    target: target,
                    strength: Math.random() * 0.5 + 0.5
                });
            }
        }
    }
    
    return { nodes, edges, groups };
};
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

## File: packages/axura-visual/tsconfig.json
```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },
    "outDir": "./dist",
    "noEmit": false,
    "emitDeclarationOnly": true
  },
  "include": ["src"]
}
```

## File: tsconfig.json
```json
{
  "files": [],
  "references": [
    { "path": "./packages/axura-visual" },
    { "path": "./apps/web" }
  ],
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "composite": true,
    "declaration": true,
    "declarationMap": true,
    "forceConsistentCasingInFileNames": true
  },
  "exclude": ["node_modules", "dist", "build"]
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
