# Directory Structure
```
src/
  components/
    GraphControls.tsx
    WorkforceGraph.tsx
  engine/
    systems/
      AgentSystem.ts
      BackgroundSystem.ts
      RenderSystem.ts
    GraphEngine.ts
  store/
    graphStore.ts
  utils/
    constants.ts
  index.css
  types.ts
```

# Files

## File: src/engine/systems/BackgroundSystem.ts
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
  transition: opacity 0.4s ease-out;
  /* Stronger black gradient for clear visibility */
  background: radial-gradient(
      circle at var(--focus-x, 50%) var(--focus-y, 50%),
      transparent 150px,
      rgba(0, 0, 0, 0.6) 300px,
      rgba(5, 5, 10, 0.98) 100%
  );
  will-change: background-position; /* Optimize repaint */
}

.blinders-vignette.active {
  opacity: 1;
}

/* Custom Scrollbar for Search Dropdown */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slide-down {
  animation: slideDown 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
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

export const DEFAULT_CAMERA_CONFIG: import('../types').CameraConfig = {
  zoomSensitivity: 0.15,
  panMomentum: true,
  panFriction: 0.88,
  panning: {
    enabled: true,
    mode: 'cursor',           // Defaulting to the requested "Cursor/Touchpad" feel
    activeMode: 'always',     // 'always', 'keyhold', 'keytoggle'
    activationKey: 'Control', // 'Control', 'Shift', 'Alt', 'Space', 'Meta'
    speed: 12,                // Maximum pan speed
    minSpeed: 1,              // Minimum pan speed (for fine control)
    zoneSize: 100,            // Pixel distance for Edge mode
    deadzone: 0.15,           // 15% center deadzone for cursor mode
    smoothing: 0.08,          // Low value = high momentum/smoothness (0.01 - 0.5)
    speedCurve: 2.5,          // Exponential curve for precision control (1.0 - 5.0)
    edgePower: 2,             // Easing power for edge panning (1.0 - 4.0)
    cursorResponse: 'exponential', // Response curve: 'linear', 'exponential', 'sigmoid'
    invertX: false,
    invertY: false
  }
};

export const DEFAULT_PARALLAX_CONFIG: import('../types').ParallaxConfig = {
  enabled: true,
  strength: 3.0,              // How much z-depth affects visual position (0-10)
  scaleStrength: 2.0,         // How much z-depth affects scale (0-10)
  nodeDepthEnabled: true,     // Enable parallax for nodes
  agentDepthEnabled: true,    // Enable parallax for agents
  groupDepthEnabled: true,    // Enable parallax for groups
  edgeDepthEnabled: true      // Enable parallax for edges
};
```

## File: src/components/GraphControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';
import { Settings, Group, Filter } from 'lucide-react';
import { PhysicsConfig } from '../types';
import { GraphInspector } from './controls/GraphInspector';
import { FilterPanel } from './controls/FilterPanel';
import { GroupPanel } from './controls/GroupPanel';

export const GraphControls: React.FC = () => {
    // Global State
    const activePanel = useGraphStore(state => state.activePanel);
    const setActivePanel = useGraphStore(state => state.setActivePanel);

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

    const togglePanel = (panel: 'settings' | 'filters' | 'group') => {
        setActivePanel(activePanel === panel ? 'none' : panel);
    };

    return (
        <>
            {/* 
              DOCK / TOOLBAR 
              Desktop: Vertical on Left
              Mobile: Horizontal on Bottom
              z-index: 40 (Below Panels, Above Canvas)
            */}
            <div className="pointer-events-auto fixed z-40 transition-all duration-300
                /* Mobile: Bottom Dock */
                bottom-6 left-1/2 -translate-x-1/2 flex-row gap-4
                /* Desktop: Left Sidebar Dock */
                md:bottom-auto md:left-6 md:top-1/2 md:-translate-y-1/2 md:flex-col md:translate-x-0
                
                flex bg-[#0f1217]/80 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl
            ">
                
                <button
                    onClick={() => togglePanel('settings')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'settings'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Settings size={20} strokeWidth={1.5} />
                    {/* Tooltip (Desktop Only) */}
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Inspector
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('group')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'group'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Group size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Grouping
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('filters')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'filters'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Filter size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Data Filter
                    </div>
                </button>
            </div>

            {/* Panels Container - z-index 50 (Highest) */}
            <GraphInspector
                isOpen={activePanel === 'settings'}
                onClose={() => setActivePanel('none')}
                isTunnelVisionEnabled={isTunnelVisionEnabled}
                toggleTunnelVision={toggleTunnelVision}
                renderMode={renderMode}
                setRenderMode={setRenderMode}
                physics={physics}
                handlePhysicsChange={handlePhysicsChange}
                resetPhysics={resetPhysics}
            />

            <GroupPanel
                isOpen={activePanel === 'group'}
                onClose={() => setActivePanel('none')}
                isGroupingEnabled={isGroupingEnabled}
                toggleGrouping={toggleGrouping}
                groupingField={groupingField}
                setGroupingField={setGroupingField}
            />

            <FilterPanel
                isOpen={activePanel === 'filters'}
                onClose={() => setActivePanel('none')}
            />
        </>
    );
};
```

## File: src/engine/systems/AgentSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { NodeData, AgentConfig } from '../../types';
import { AgentData } from '../../types/agent';
import { AgentLogic } from './agent/AgentLogic';
import { AgentRenderer } from './agent/AgentRenderer';

export class AgentSystem {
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

  constructor(app: PIXI.Application, worldBounds?: { width: number; height: number }) {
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

  update(delta: number, nodes: NodeData[]) {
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

## File: src/types.ts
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

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, EdgeData, RenderMode, CardScaleConfig, NodeType, ParallaxConfig } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';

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

export class RenderSystem {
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

    // 3D Parallax Configuration
    private parallaxConfig: ParallaxConfig = {
        enabled: true,
        strength: 3.0, // How much z-depth affects visual position (dramatically increased for strong parallax effect)
        scaleStrength: 2.0, // How much z-depth affects scale (dramatically increased for strong depth perception)
        nodeDepthEnabled: true,
        agentDepthEnabled: true,
        groupDepthEnabled: true,
        edgeDepthEnabled: true
    };

    // Filters
    private blurFilter: PIXI.BlurFilter;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;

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
        if (!this.parallaxConfig.enabled || !this.parallaxConfig.nodeDepthEnabled) return { x: 0, y: 0 };

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        const transform = cameraSystem.getWorldTransform();

        // Calculate offset from center of screen
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        // Node's screen position
        const screenX = node.x * transform.scale + transform.x;
        const screenY = node.y * transform.scale + transform.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - centerX) / centerX;
        const distY = (screenY - centerY) / centerY;

        // Parallax offset: nodes closer to camera (higher zDepth) move more
        const parallaxX = distX * zDepth * this.parallaxConfig.strength * 100;
        const parallaxY = distY * zDepth * this.parallaxConfig.strength * 100;

        return { x: parallaxX, y: parallaxY };
    }

    /**
     * Calculate scale multiplier based on z-depth
     * Nodes closer to camera appear larger
     */
    public calculateParallaxScale(node: NodeData): number {
        if (!this.parallaxConfig.enabled || !this.parallaxConfig.nodeDepthEnabled) return 1;

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        // Scale range: 0.7 (farthest) to 1.3 (closest) - increased for stronger depth perception
        return 1 + (zDepth - 0.5) * this.parallaxConfig.scaleStrength * 4;
    }

    /**
     * Set parallax configuration
     */
    setParallaxConfig(config: Partial<ParallaxConfig>) {
        this.parallaxConfig = { ...this.parallaxConfig, ...config };
    }

    /**
     * Get current parallax configuration
     */
    getParallaxConfig(): ParallaxConfig {
        return { ...this.parallaxConfig };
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
        // Cache camera transform for performance
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];

                // Calculate and store z-depth if not already set
                if (node.zDepth === undefined) {
                    node.zDepth = this.calculateNodeZDepth(node);
                }

                // Optimized parallax offset calculation (inline for performance)
                let parallaxX = 0;
                let parallaxY = 0;
                let parallaxScale = 1;

                if (this.parallaxConfig.enabled && this.parallaxConfig.nodeDepthEnabled) {
                    // Use group's z-depth for parallax offset if node belongs to a group
                    // This ensures nodes stay within their group circle during parallax
                    let zDepth = node.zDepth;
                    if (node.groupId && groupSystem) {
                        const group = groupSystem.computedGroups.get(node.groupId);
                        if (group && group.zDepth !== undefined) {
                            zDepth = group.zDepth;
                        }
                    }

                    const screenX = node.x * scale + transform.x;
                    const screenY = node.y * scale + transform.y;
                    const distX = (screenX - centerX) / centerX;
                    const distY = (screenY - centerY) / centerY;
                    parallaxX = distX * zDepth * this.parallaxConfig.strength * 100;
                    parallaxY = distY * zDepth * this.parallaxConfig.strength * 100;
                    
                    // Use node's own z-depth for scale effect (individual depth perception)
                    // Clamp to minimum 0.3 to prevent negative scale (mirroring effect)
                    parallaxScale = Math.max(0.3, 1 + (node.zDepth - 0.5) * this.parallaxConfig.scaleStrength * 2);
                }

                // Apply parallax offset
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

            if (this.parallaxConfig.enabled && this.parallaxConfig.groupDepthEnabled) {
                const zDepth = group.zDepth || 0.5;
                const screenX = visual.x * scale + transform.x;
                const screenY = visual.y * scale + transform.y;
                const distX = (screenX - centerX) / centerX;
                const distY = (screenY - centerY) / centerY;
                
                // Parallax offset (groups move differently based on depth)
                parallaxX = distX * zDepth * this.parallaxConfig.strength * 100;
                parallaxY = distY * zDepth * this.parallaxConfig.strength * 100;
                
                // Parallax scale (closer groups appear larger) - LIMITED to prevent overlapping
                // Use smaller multiplier (1 instead of 4) to keep groups from overlapping
                // Clamp to minimum 0.5 to prevent negative scale (mirroring effect)
                parallaxScale = Math.max(0.5, 1 + (zDepth - 0.5) * this.parallaxConfig.scaleStrength * 1);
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

            if (this.parallaxConfig.enabled && this.parallaxConfig.edgeDepthEnabled) {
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
                
                const sourceParallaxX = sourceDistX * sourceZ * this.parallaxConfig.strength * 100;
                const sourceParallaxY = sourceDistY * sourceZ * this.parallaxConfig.strength * 100;
                const targetParallaxX = targetDistX * targetZ * this.parallaxConfig.strength * 100;
                const targetParallaxY = targetDistY * targetZ * this.parallaxConfig.strength * 100;

                sourceX = source.x + sourceParallaxX;
                sourceY = source.y + sourceParallaxY;
                targetX = target.x + targetParallaxX;
                targetY = target.y + targetParallaxY;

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

            if (this.parallaxConfig.enabled && this.parallaxConfig.edgeDepthEnabled) {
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
                
                const sourceParallaxX = sourceDistX * sourceZ * this.parallaxConfig.strength * 100;
                const sourceParallaxY = sourceDistY * sourceZ * this.parallaxConfig.strength * 100;

                sourceX = source.x + sourceParallaxX;
                sourceY = source.y + sourceParallaxY;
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
}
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
import { SearchBar } from './SearchBar';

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

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig, AgentConfig, ParallaxConfig } from '../types';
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
    activePanel: 'none' | 'settings' | 'filters' | 'group';
    setActivePanel: (panel: 'none' | 'settings' | 'filters' | 'group') => void;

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

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig, AgentConfig, ParallaxConfig } from '../types';
import { CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { BackgroundSystem } from './systems/BackgroundSystem';
import { AgentSystem } from './systems/AgentSystem';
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
    agentSystem: AgentSystem;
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

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.backgroundSystem = new BackgroundSystem(this.app);
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer);
        this.agentSystem = new AgentSystem(this.app);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);
        this.agentSystem.updateConfig(state.agentConfig);

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.cameraSystem,
            this.hitTestNode.bind(this),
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
        this.agentSystem.container.zIndex = 9999; // Very high z-index
        this.worldContainer.addChild(this.agentSystem.container);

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
            this.agentSystem.update(delta, this.graphData.nodes);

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
        this.renderSystem.setParallaxConfig(config);
        if (this.agentSystem.agentRenderer) {
            this.agentSystem.agentRenderer.setParallaxConfig(config);
        }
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
            if (node._isHidden) continue;

            // Calculate parallax offset for hit testing
            const parallaxOffset = this.renderSystem.calculateParallaxOffset(node, this.cameraSystem);
            const nodeX = node.x + parallaxOffset.x;
            const nodeY = node.y + parallaxOffset.y;

            const dx = wx - nodeX;
            const dy = wy - nodeY;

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
