# Directory Structure
```
src/
  components/
    WorkforceGraph.tsx
  engine/
    systems/
      CameraSystem.ts
      InputSystem.ts
      PhysicsSystem.ts
      RenderSystem.ts
    visuals/
      PixiFullCard.ts
      PixiMiniCard.ts
    GraphEngine.ts
  store/
    graphStore.ts
  types.ts
package.json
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

                const g1 = String(n1[groupingField] || 'Unassigned');
                const g2 = String(n2[groupingField] || 'Unassigned');

                // Only apply edge forces within the same group
                if (g1 === g2) {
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
            
            // Sleep check
            if ((node as any).isSleeping) return;

            // Aggressive sleep threshold
            if (speedSq < 0.002 && speedSq > 0) {
                (node as any).isSleeping = true;
                node.vx = 0;
                node.vy = 0;
                return;
            }

            let fx = 0;
            let fy = 0;

            if (isGroupingEnabled) {
                const groupKey = String(node[groupingField] || 'Unassigned');
                const group = groupSystem.computedGroups.get(groupKey);

                if (group) {
                    const dx = group.x - node.x;
                    const dy = group.y - node.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    // Centripetal: Pull to group center
                    const gForce = gravity * 0.2; 
                    fx += dx * gForce;
                    fy += dy * gForce;

                    // Tangential: Orbital Rotation
                    if (dist > 10) {
                        const orbitSpeed = 0.003 * (config.orbitSpeed ?? 1);
                        fx += -dy * orbitSpeed;
                        fy += dx * orbitSpeed;
                    }
                }
            } else {
                // Loose center drift if grouping off
                fx += -node.x * 0.001;
                fy += -node.y * 0.001;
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
            if (isGroupingEnabled) {
                const groupKey = String(node[groupingField] || 'Unassigned');
                const group = groupSystem.computedGroups.get(groupKey);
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
                        const vRadial = node.vx * nx + node.vy * ny;
                        
                        if (vRadial > 0) {
                            node.vx -= vRadial * nx;
                            node.vy -= vRadial * ny;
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
                if ((node as any).isSleeping) continue;

                const key = `${Math.floor(node.x / gridSize)},${Math.floor(node.y / gridSize)}`;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key)!.push(i);
            }

            const repulsionForce = config.repulsion;

            for (let i = 0; i < nodes.length; i++) {
                const n1 = nodes[i];
                if ((n1 as any).isSleeping) continue;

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

## File: package.json
```json
{
  "name": "workforce-graph-visual",
  "version": "1.0.0",
  "type": "module",
  "files": ["dist"],
  "main": "./dist/workforce-graph.umd.js",
  "module": "./dist/workforce-graph.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/workforce-graph.es.js",
      "require": "./dist/workforce-graph.umd.js"
    }
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "peerDependencies": {
    "react": "18.3.1",
    "react-dom": "18.3.1"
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

## File: src/engine/visuals/PixiFullCard.ts
```typescript
import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { COLORS } from '../../utils/constants';
import { truncate } from '../../utils/helpers';

const BASE_STYLE = { fontFamily: 'Inter, system-ui, sans-serif' };
const TAG_STYLE = { ...BASE_STYLE, fontSize: 9, fontWeight: 'bold' as const, letterSpacing: 1 };
const STATUS_STYLE = { ...BASE_STYLE, fontSize: 8, fill: 0x6b7280 };
const NAME_STYLE = { ...BASE_STYLE, fontSize: 12, fontWeight: '600' as const, fill: 0xffffff };
const LABEL_STYLE = { ...BASE_STYLE, fontSize: 9, fill: 0x6b7280 };
const VALUE_STYLE = { ...BASE_STYLE, fontSize: 9, fill: 0xffffff, fontWeight: '500' as const };

export function createPixiFullCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    // Match GraphCard.tsx: w-[200px] -ml-[100px] -mt-[50px]
    const w = 200;
    const h = 100;
    c.pivot.set(w/2, h/2);
    
    const colorHex = (COLORS as any)[node.type];
    
    // Bg
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 8);
    bg.fill({ color: 0x0f1217, alpha: 1 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    c.addChild(bg);
    
    // Top Bar
    const topBar = new PIXI.Graphics();
    topBar.rect(0, 0, w, 4);
    topBar.fill({ color: colorHex });
    // mask for top corners
    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, 8);
    mask.fill(0xffffff);
    topBar.mask = mask;
    c.addChild(mask);
    c.addChild(topBar);
    
    // Tag (Type)
    const tagBg = new PIXI.Graphics();
    tagBg.roundRect(12, 14, 50, 16, 4);
    tagBg.fill({ color: colorHex, alpha: 0.2 });
    c.addChild(tagBg);
    
    const tagText = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TAG_STYLE, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    tagText.anchor.set(0.5);
    tagText.position.set(12 + 25, 14 + 8);
    c.addChild(tagText);
    
    // Status
    const statusText = new PIXI.Text({
        text: node.status.toUpperCase(),
        style: STATUS_STYLE,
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
        text: truncate(node.name, 25),
        style: NAME_STYLE,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(12, 40);
    c.addChild(name);
    
    // Stats Row
    // Assignees
    const l1 = new PIXI.Text({ text: 'Assignees:', style: LABEL_STYLE, resolution: window.devicePixelRatio * 2 });
    l1.position.set(12, 65);
    const v1 = new PIXI.Text({ text: String(node.assignees), style: VALUE_STYLE, resolution: window.devicePixelRatio * 2 });
    v1.position.set(l1.x + l1.width + 4, 65);
    c.addChild(l1); c.addChild(v1);
    
    // Priority
    const l2 = new PIXI.Text({ text: 'P', style: LABEL_STYLE, resolution: window.devicePixelRatio * 2 });
    l2.position.set(v1.x + v1.width + 12, 65);
    const v2 = new PIXI.Text({ text: String(node.priority), style: VALUE_STYLE, resolution: window.devicePixelRatio * 2 });
    v2.position.set(l2.x + l2.width + 2, 65);
    c.addChild(l2); c.addChild(v2);

    // Progress Text
    const v3 = new PIXI.Text({ text: `${node.progress}%`, style: VALUE_STYLE, resolution: window.devicePixelRatio * 2 });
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

## File: src/engine/visuals/PixiMiniCard.ts
```typescript
import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { COLORS } from '../../utils/constants';
import { getTypeIcon, truncate } from '../../utils/helpers';

// Reuse styles to reduce memory overhead
const BASE_TEXT_STYLE = {
    fontFamily: 'Inter, system-ui, sans-serif',
};

const ICON_STYLE = { ...BASE_TEXT_STYLE, fontSize: 18 };
const NAME_STYLE = { ...BASE_TEXT_STYLE, fontSize: 12, fontWeight: '500' as const, fill: 0xffffff };
const TYPE_STYLE = { fontFamily: 'SF Mono, monospace', fontSize: 9, letterSpacing: 1 };

export function createPixiMiniCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    // Match MiniCard.tsx styling: w-[140px] -ml-[70px] -mt-[24px]
    const w = 140;
    const h = 48;
    c.pivot.set(w / 2, h / 2);
    
    const colorHex = (COLORS as any)[node.type];
    
    // Bg
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 8);
    bg.fill({ color: 0x0f1217, alpha: 1 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    c.addChild(bg);
    
    // Left Edge
    const edge = new PIXI.Graphics();
    edge.rect(0, 0, 4, h); // w-1
    edge.fill({ color: colorHex });
    // mask to round corners
    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, 8);
    mask.fill(0xffffff);
    edge.mask = mask;
    c.addChild(mask);
    c.addChild(edge);
    
    // Icon
    const icon = new PIXI.Text({
        text: getTypeIcon(node.type),
        style: { ...ICON_STYLE, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    icon.position.set(16, h/2 - 9); // pl-4 (16px) + gap
    c.addChild(icon);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 15),
        style: NAME_STYLE,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(38, 8);
    c.addChild(name);
    
    // Type Label
    const type = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TYPE_STYLE, fill: colorHex },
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

    // Exposed for input system to manipulate directly if needed (e.g. edge panning)
    velocity = { x: 0, y: 0 };
    private friction = 0.9;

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
        this.velocity = { x: 0, y: 0 };
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        const newZoom = Math.max(0.1, Math.min(5, zoom));
        if (Math.abs(newZoom - this.currentZoom) < 0.001) return;

        // Determine pivot point in world space
        const worldPointX = (centerX - this.worldContainer.x) / this.currentZoom;
        const worldPointY = (centerY - this.worldContainer.y) / this.currentZoom;

        // Stop tracking if manually zooming (optional preference, but cleaner)
        if (this.trackingNodeId) {
             this.trackingNodeId = null;
        }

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
        this.trackingNodeId = null;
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

    panTo(x: number, y: number) {
        this.trackingNodeId = null;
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
            this.velocity = { x: 0, y: 0 };
            // Kill manual pan tweens
            gsap.killTweensOf(this.worldContainer);
        }
        this.trackingNodeId = nodeId;
    }

    pan(dx: number, dy: number) {
        if (dx === 0 && dy === 0) return;
        this.trackingNodeId = null;
        // Kill automated movements
        gsap.killTweensOf(this.worldContainer);

        this.worldContainer.x += dx;
        this.worldContainer.y += dy;
        this.velocity = { x: 0, y: 0 };
    }

    update(_dt: number = 1, getNodePosition?: (id: string | number) => {x: number, y: number} | undefined) {
        // 1. Tracking Logic
        if (this.trackingNodeId !== null && getNodePosition) {
            const pos = getNodePosition(this.trackingNodeId);
            if (pos) {
                const screenW = this.app.screen.width;
                const screenH = this.app.screen.height;

                const targetWCX = (screenW / 2) - pos.x * this.currentZoom;
                const targetWCY = (screenH / 2) - pos.y * this.currentZoom;

                // Smooth follow using GSAP ticker or simple lerp here
                // Simple lerp is fine for continuous tracking
                const lerp = 0.1;
                this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
                this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;
            }
        }
        // 2. Momentum / Edge Panning (if velocity exists from input system)
        else {
             if (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.y) > 0.1) {
                this.worldContainer.x += this.velocity.x;
                this.worldContainer.y += this.velocity.y;

                this.velocity.x *= this.friction;
                this.velocity.y *= this.friction;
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

## File: src/engine/systems/InputSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { CameraSystem } from './CameraSystem';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';

export interface HitTestCallback {
    (x: number, y: number): string | number | null;
}

export class InputSystem {
    private app: PIXI.Application;
    private camera: CameraSystem;
    private hitTestNode: HitTestCallback;
    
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
    private lastDragTime = 0;
    
    // Pinch State
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    
    // Double Tap State
    private lastTapTime = 0;
    private lastTapPos = { x: 0, y: 0 };
    private tapCount = 0;
    private tapTimer: any = null;

    constructor(app: PIXI.Application, camera: CameraSystem, hitTestNode: HitTestCallback) {
        this.app = app;
        this.camera = camera;
        this.hitTestNode = hitTestNode;
    }

    bindEvents() {
        const canvas = this.app.canvas;

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.camera.setZoom(this.camera.targetZoom * delta, x, y);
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
    }

    handlePointerDown() {
        if (this.activePointers.size === 0) return;
        this.isDragging = true;
        this.camera.trackNode(null); // Stop tracking on interact
        this.app.canvas.style.cursor = 'grabbing';
        this.camera.velocity = { x: 0, y: 0 }; // Kill inertia
        this.dragVelocity = { x: 0, y: 0 };
        this.lastCentroid = this.getCentroid();
        
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.camera.currentZoom; 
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
                
                const t = this.camera.getWorldTransform();
                const worldX = (currentCentroid.x - t.x) / t.scale;
                const worldY = (currentCentroid.y - t.y) / t.scale;
                
                this.camera.setZoom(newZoom, currentCentroid.x, currentCentroid.y);
                // Force immediate update for smooth pinch
                this.camera.currentZoom = newZoom;
                this.camera.worldContainer.scale.set(newZoom);
                this.camera.worldContainer.x = currentCentroid.x - worldX * newZoom;
                this.camera.worldContainer.y = currentCentroid.y - worldY * newZoom;
            }
        } else {
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;
            this.camera.worldContainer.x += dx;
            this.camera.worldContainer.y += dy;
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
            if (Date.now() - this.lastDragTime < 50) {
                this.camera.velocity = { ...this.dragVelocity };
            }
        } else {
            this.lastCentroid = this.getCentroid();
        }
    }

    handleTap(x: number, y: number) {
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
        const foundNodeId = this.hitTestNode(x, y);
        const currentSelected = useGraphStore.getState().selectedNodeId;

        if (foundNodeId !== null) {
            if (currentSelected !== foundNodeId) {
                useGraphStore.getState().setSelectedNode(foundNodeId);
            } else {
                useGraphStore.getState().setSelectedNode(null);
            }
        } else if (currentSelected !== null) {
            useGraphStore.getState().setSelectedNode(null);
        }
    }

    handleDoubleTap(x: number, y: number) {
        const foundNodeId = this.hitTestNode(x, y);
        if (foundNodeId !== null) {
            // We need actual node position, which we can get if we assume GraphEngine provides it
            // For now, let's just zoom in at pointer
            this.zoomStep(x, y, 1);
            useGraphStore.getState().setSelectedNode(foundNodeId);
            return;
        }
        this.zoomStep(x, y, 1);
    }

    zoomStep(x: number, y: number, dir: 1 | -1) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.camera.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        let targetZoom = this.camera.currentZoom;
        
        if (dir === 1) {
            if (idx < levels.length - 1) {
                const next = levels[idx + 1];
                targetZoom = (next.min + next.max) / 2;
            } else {
                targetZoom = this.camera.currentZoom * 1.5;
            }
        } else {
            if (idx > 0) {
                const prev = levels[idx - 1];
                targetZoom = (prev.min + prev.max) / 2;
            } else {
                targetZoom = this.camera.currentZoom * 0.7;
            }
        }
        this.camera.setZoom(targetZoom, x, y);
    }

    getCentroid() {
        let x = 0, y = 0;
        this.activePointers.forEach(p => { x += p.x; y += p.y; });
        const size = this.activePointers.size || 1;
        return { x: x / size, y: y / size };
    }

    getEdgePanVelocity(width: number, height: number): { x: number, y: number } {
        // Disable if dragging camera or if mouse is not over canvas
        if (this.isDragging || this.lastMouseX === null || this.lastMouseY === null) {
            return { x: 0, y: 0 };
        }

        const margin = 75; // Distance from edge to start panning
        const maxSpeed = 25; // Max speed at the very edge
        const power = 2; // Easing power (squared) for smoother gradient
        
        let vx = 0;
        let vy = 0;

        const ease = (t: number) => Math.pow(t, power);

        // X axis
        if (this.lastMouseX < margin) {
            const t = (margin - this.lastMouseX) / margin;
            vx = maxSpeed * ease(t);
        } else if (this.lastMouseX > width - margin) {
            const t = (this.lastMouseX - (width - margin)) / margin;
            vx = -maxSpeed * ease(t);
        }

        // Y axis
        if (this.lastMouseY < margin) {
            const t = (margin - this.lastMouseY) / margin;
            vy = maxSpeed * ease(t);
        } else if (this.lastMouseY > height - margin) {
            const t = (this.lastMouseY - (height - margin)) / margin;
            vy = -maxSpeed * ease(t);
        }

        return { x: vx, y: vy };
    }
}
```

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, RenderMode } from '../../types';
import { COLORS } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';
import { useGraphStore } from '../../store/graphStore';

export class RenderSystem {
    // Containers & Graphics
    app: PIXI.Application;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;

    // Visual State
    nodeSprites: PIXI.Container[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    private connectedNodes: Set<number> = new Set();

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;
    private cachedFocusState: boolean[] = [];

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;

        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();

        this.edgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();

        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.groupLabels);

        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
    }

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;
        this.cachedFocusState = new Array(data.nodes.length).fill(true);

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
        const badgeBg = new PIXI.Graphics();
        badgeBg.roundRect(-20, -20, 40, 40, 8);
        badgeBg.fill({ color: COLORS.bgLight });
        badgeBg.stroke({ color: (COLORS as any)[node.type], width: 2 });
        badge.addChild(badgeBg);

        const badgeIcon = new PIXI.Text({
            text: getTypeIcon(node.type),
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 20,
                fill: (COLORS as any)[node.type],
            },
            resolution: window.devicePixelRatio * 2
        });
        badgeIcon.anchor.set(0.5);
        badge.addChild(badgeIcon);
        badge.label = 'badge';
        badge.visible = false;
        container.addChild(badge);

        // Level 4: Pixi Mini Card (Hidden by default)
        const miniCard = createPixiMiniCard(node);
        miniCard.label = 'miniCard';
        miniCard.visible = false;
        container.addChild(miniCard);

        // Level 5: Pixi Full Card (Hidden by default)
        const fullCard = createPixiFullCard(node);
        fullCard.label = 'fullCard';
        fullCard.visible = false;
        container.addChild(fullCard);

        // Selection ring
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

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
                this.nodeSprites[i].x = node.x;
                this.nodeSprites[i].y = node.y;
            }
        });
    }

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: any[]) {
        this.connectedNodes.clear();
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
        this.updateDetailLevel(cameraSystem);
    }

    private drawGroups(groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        if (!isGroupingEnabled) {
            this.groupsGraphics.clear();
            this.groupLabels.visible = false;
            return;
        }
        this.groupLabels.visible = true;
        this.groupsGraphics.clear();
        const zoomLevel = cameraSystem.getCurrentZoomLevelDef();

        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;

            let visual = groupSystem.visualGroupBounds.get(group.id);
            if (!visual) {
                visual = { x: group.x, y: group.y, radius: group.radius };
                groupSystem.visualGroupBounds.set(group.id, visual);
            } else {
                const t = 0.1;
                visual.x += (group.x - visual.x) * t;
                visual.y += (group.y - visual.y) * t;
                visual.radius += (group.radius - visual.radius) * t;
            }

            const alpha = zoomLevel.detail >= 4 ? 0.03 : 0.08;
            const borderAlpha = zoomLevel.detail >= 4 ? 0.08 : 0.2;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(visual.x, visual.y, visual.radius);
            this.groupsGraphics.fill({ color: group.color, alpha: alpha });
            this.groupsGraphics.stroke({ color: group.color, width: 2, alpha: borderAlpha });
            this.groupsGraphics.stroke({ color: group.color, width: visual.radius * 0.1, alpha: 0.03 });
            this.groupsGraphics.closePath();

            let label = this.groupTextMap.get(group.id);
            if (!label) {
                label = new PIXI.Text({
                    text: '',
                    style: {
                        fontFamily: 'SF Mono, monospace',
                        fontSize: 14,
                        fill: group.color,
                        fontWeight: 'bold',
                        letterSpacing: 1,
                        align: 'center'
                    },
                    resolution: window.devicePixelRatio * 2
                });
                label.anchor.set(0.5);
                this.groupLabels.addChild(label);
                this.groupTextMap.set(group.id, label);
            }

            label.x = visual.x;
            label.y = visual.y - visual.radius - 20;
            label.text = `${group.label.toUpperCase()}\n${group.nodes.length}`;
            label.alpha = zoomLevel.detail === 5 ? 0.15 : 0.9;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem) {
        this.edgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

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
            const radius = detail === 1 ? 15 : (detail === 2 ? 25 : 40);
            currentHitArea = new PIXI.Circle(0, 0, radius);
        } else if (detail === 4) {
            currentHitArea = new PIXI.Rectangle(-70, -24, 140, 48);
        } else {
            currentHitArea = new PIXI.Rectangle(-100, -50, 200, 120);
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
      const nextState = !get().isTunnelVisionEnabled;
      set({ isTunnelVisionEnabled: nextState });

      // If turning ON and we have a selection, ensure camera tracks it
      const { engine, selectedNodeId } = get();
      if (nextState && selectedNodeId && engine) {
          engine.cameraSystem.trackNode(selectedNodeId);
      }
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

    // Reactive State for Vignette Stability
    // We subscribe here so the component reacts immediately to UI changes
    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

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
            const tickState = useGraphStore.getState();
            const isTunnel = tickState.isTunnelVisionEnabled;
            const selectedId = tickState.selectedNodeId;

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

    // Dedicated Effect for Vignette State Stability
    // This ensures that even if the engine tick is busy or delayed, the UI state is respected immediately.
    useEffect(() => {
        if (!vignetteRef.current) return;

        if (isTunnelVisionEnabled && selectedNodeId) {
            vignetteRef.current.classList.add('active');
        } else {
            vignetteRef.current.classList.remove('active');
        }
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
