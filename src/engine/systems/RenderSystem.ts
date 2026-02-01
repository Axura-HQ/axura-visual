import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, EdgeData, RenderMode, CardScaleConfig, NodeType, ParallaxConfig } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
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

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container, bus: SignalBus) {
        super(bus);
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