# Directory Structure
```
src/
  components/
    WorkforceGraph.tsx
    ZoomControls.tsx
  engine/
    systems/
      RenderSystem.ts
    GraphEngine.ts
  store/
    graphStore.ts
```

# Files

## File: src/components/ZoomControls.tsx
```typescript
import React, { useRef } from 'react';
import { useGraphStore } from '../store/graphStore';

export const ZoomControls: React.FC = () => {
    const currentLevelDef = useGraphStore(state => state.currentLevelDef);
    const zoomIn = useGraphStore(state => state.zoomIn);
    const zoomOut = useGraphStore(state => state.zoomOut);
    const fitView = useGraphStore(state => state.fitView);
    const fitToFocusedNode = useGraphStore(state => state.fitToFocusedNode);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);
    const engine = useGraphStore(state => state.engine);

    const centerButtonClickTimeRef = useRef<number>(0);
    const centerButtonClickCountRef = useRef<number>(0);
    const centerButtonTimerRef = useRef<NodeJS.Timeout | null>(null);

    const handleCenter = (e: React.MouseEvent) => {
        // Prevent event from bubbling to canvas (which would trigger InputSystem's double-tap)
        e.stopPropagation();
        
        const now = Date.now();
        const timeSinceLastClick = now - centerButtonClickTimeRef.current;

        // Reset if too much time has passed
        if (timeSinceLastClick > 400) {
            centerButtonClickCountRef.current = 0;
        }

        centerButtonClickCountRef.current++;
        centerButtonClickTimeRef.current = now;

        // Clear existing timer
        if (centerButtonTimerRef.current) {
            clearTimeout(centerButtonTimerRef.current);
            centerButtonTimerRef.current = null;
        }

        // Wait to distinguish single vs double click
        centerButtonTimerRef.current = setTimeout(() => {
            if (centerButtonClickCountRef.current === 1) {
                // Single click: Track selected node or fit view
                if (selectedNodeId && engine) {
                    engine.cameraSystem.trackNode(selectedNodeId);
                } else {
                    fitView();
                }
            } else if (centerButtonClickCountRef.current >= 2) {
                // Double click: Fit to focused node with edges and relations
                if (selectedNodeId) {
                    fitToFocusedNode();
                } else {
                    fitView();
                }
            }

            centerButtonClickCountRef.current = 0;
            centerButtonTimerRef.current = null;
        }, 250);
    };

    return (
        <>
            {/* Info Box: Top-Center on Mobile, Bottom-Left on Desktop */}
            <div className="fixed top-4 left-1/2 -translate-x-1/2 md:translate-x-0 md:top-auto md:bottom-6 md:left-6 md:right-auto bg-graph-panel border border-graph-teal/30 rounded-lg p-3 text-graph-teal text-[11px] tracking-wider uppercase backdrop-blur-sm z-50 select-none shadow-lg transition-all whitespace-nowrap">
                <div className="text-sm font-bold text-graph-text mb-1 text-center md:text-left">{currentLevelDef.name}</div>
                <div className="text-[10px] text-graph-muted text-center md:text-left">Detail Level</div>
            </div>

            {/* Zoom Buttons: Bottom-Right on Mobile (larger), Center-Right on Desktop */}
            <div className="fixed bottom-8 right-4 md:bottom-auto md:top-1/2 md:right-6 md:-translate-y-1/2 bg-graph-panel border border-graph-teal/20 rounded-lg p-2 z-50 backdrop-blur-sm flex flex-col gap-2 shadow-lg transition-all">
                <button 
                    onClick={zoomIn}
                    className="w-11 h-11 md:w-9 md:h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Zoom In"
                >
                    +
                </button>
                <button 
                    onClick={zoomOut}
                    className="w-11 h-11 md:w-9 md:h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Zoom Out"
                >
                    −
                </button>
                <button 
                    onClick={handleCenter}
                    className="w-11 h-11 md:w-9 md:h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label={selectedNodeId ? "Center Selection (Double-click to fit with connections)" : "Fit View"}
                    title={selectedNodeId ? "Single-click: Track node\nDouble-click: Fit with connections" : "Fit entire view"}
                >
                    ◎
                </button>
            </div>
            
            <div id="focus-hint" className="fixed top-20 left-1/2 -translate-x-1/2 md:top-6 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
                <span className="md:hidden">Pinch to zoom • Drag to pan</span>
                <span className="hidden md:inline">Scroll to zoom • Drag to pan • Click node to focus</span>
            </div>
        </>
    );
};
```

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, RenderMode } from '../../types';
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

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, { x: number, y: number, radius: number }> = new Map();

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

            let visual = this.groupVisuals.get(group.id);
            if (!visual) {
                visual = { x: group.x, y: group.y, radius: group.radius };
                this.groupVisuals.set(group.id, visual);
            }
            
            // Use GSAP to smooth the visual coordinates
            // We use overwriting tweens which acts like a "lag" or "follow"
            gsap.to(visual, {
                x: group.x,
                y: group.y,
                radius: group.radius,
                duration: 0.3, 
                overwrite: 'auto',
                ease: "power1.out"
            });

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
            const { w, h } = CARD_DIMENSIONS.MINI;
            currentHitArea = new PIXI.Rectangle(-w/2, -h/2, w, h);
        } else {
            const { w, h } = CARD_DIMENSIONS.FULL;
            currentHitArea = new PIXI.Rectangle(-w/2, -h/2, w, h);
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
  fitToFocusedNode: () => void;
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
      if (engine) {
          engine.setTunnelVision(nextState);

          if (nextState && selectedNodeId) {
              engine.cameraSystem.trackNode(selectedNodeId);
          }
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
  },
  
  fitToFocusedNode: () => {
    const { engine, selectedNodeId } = get();
    if (engine && selectedNodeId) {
      engine.fitToFocusedNode(selectedNodeId);
    }
  }
}));
```

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef } from '../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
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
        
        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            const dx = wx - node.x;
            const dy = wy - node.y;
            
            let isHit = false;
            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                const { w, h } = CARD_DIMENSIONS.MINI;
                const hw = w / 2 + hitPadding;
                const hh = h / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            } else {
                const { w, h } = CARD_DIMENSIONS.FULL;
                const hw = w / 2 + hitPadding;
                const hh = h / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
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
