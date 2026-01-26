import * as PIXI from 'pixi.js';
import { GraphData, NodeData, ZoomLevelDef } from '../types';
import { COLORS, ZOOM_LEVELS } from '../utils/constants';
import { lerpColor, getTypeIcon } from '../utils/helpers';
import { useGraphStore } from '../store/graphStore';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    
    graphData: GraphData;
    nodeSprites: PIXI.Container[] = [];
    
    currentZoom: number = 0.5;
    targetZoom: number = 0.5;
    isDragging: boolean = false;
    dragStart = { x: 0, y: 0 };
    worldStart = { x: 0, y: 0 };
    private panAnimationId: number = 0;

    // External Tick Callback for React Sync
    public onTick: (() => void) | null = null;

    // Smooth Zoom & Interaction
    private zoomCenter = { x: 0, y: 0 };
    private activePointers = new Map<number, { x: number, y: number }>();
    private lastCentroid = { x: 0, y: 0 };
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    private lastLevelName = '';
    private lastDetailLevel = 0;
    private lodTransitionFrames = 0; // Counter for stronger separation during LOD transitions
    
    // Connected nodes cache for focus mode
    private connectedNodes: Set<number> = new Set();
    
    selectedNode: PIXI.Container | null = null;
    hoveredNode: PIXI.Container | null = null;
    
    // Safety flags for async v8 init
    private isInitialized = false;
    private isDestroyed = false;
    
    constructor(container: HTMLElement) {
        this.container = container;
        this.app = new PIXI.Application(); // v8: No options in constructor
        this.graphData = { nodes: [], edges: [] };
        
        // Initialize Containers
        this.worldContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.edgesGraphics = new PIXI.Graphics();
        
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.edgesContainer.addChild(this.edgesGraphics);
    }
    
    async init(data: GraphData) {
        if (this.isDestroyed) return;

        // v8: Async Init
        await this.app.init({
            background: COLORS.bg, 
            resizeTo: this.container,
            antialias: true,
            resolution: Math.max(window.devicePixelRatio, 2), // Force high DPI
            autoDensity: true,
        });
        
        // CRITICAL: Check if destroyed during await
        if (this.isDestroyed) {
            this.app.destroy(true, { children: true });
            return;
        }

        this.isInitialized = true;
        
        // Ensure canvas style matches for correct scaling
        this.app.canvas.style.width = '100%';
        this.app.canvas.style.height = '100%';
        this.container.appendChild(this.app.canvas);
        this.app.stage.addChild(this.worldContainer);
        
        // Center world
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        
        this.zoomCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
        this.setData(data);
        this.bindEvents();
        
        // Start Loop
        this.app.ticker.add(() => {
            if (this.isDestroyed) return;
            this.resolveCollisions();
            this.applyPhysics();
            this.drawEdges();
            this.updateDetailLevel();
            this.updateZoom();
            this.onTick?.();
        });
        
        // Initial Zoom
        this.targetZoom = 0.5;
        this.currentZoom = 0.5;
        this.worldContainer.scale.set(0.5);
        useGraphStore.getState().setZoomLevel(0.5);
    }
    
    setData(data: GraphData) {
        this.graphData = data;
        
        // Clear existing
        this.nodesContainer.removeChildren();
        this.nodeSprites = [];
        
        // Generate Sprites
        data.nodes.forEach((node, index) => {
            const sprite = this.createNodeSprite(node, index);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });
    }
    
    createNodeSprite(node: NodeData, index: number) {
        const container = new PIXI.Container();
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';
        
        // Attach data
        (container as any).nodeData = node;
        (container as any).nodeIndex = index;
        
        // Level 1: Heat dot
        const heatDot = new PIXI.Graphics();
        const heatColor = lerpColor(COLORS.heatLow, COLORS.heatHigh, node.heat);
        heatDot.circle(0, 0, 8); // v8 API
        heatDot.fill({ color: heatColor, alpha: 0.8 }); // v8 API
        heatDot.label = 'heatDot'; // v8 uses label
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
        
        // Levels 4 & 5 handled by React Overlay

        // Selection ring (visible when node is selected/hovered)
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

        // Interactions
        container.on('pointerover', () => {
            this.hoveredNode = container;
            useGraphStore.getState().setHoveredNode(node.id);
            
        });
        
        container.on('pointerout', () => {
            if (this.hoveredNode === container) {
                this.hoveredNode = null;
                useGraphStore.getState().setHoveredNode(null);
                
            }
        });
        
        container.on('pointertap', () => {
            if (this.selectedNode === container) {
                this.selectedNode = null;
                this.connectedNodes.clear();
                useGraphStore.getState().setSelectedNode(null);
            } else {
                this.selectedNode = container;
                this.updateConnectedNodes((container as any).nodeIndex);
                useGraphStore.getState().setSelectedNode(node.id);
                this.panTo(node.x, node.y);
            }
        });
        
        return container;
    }
    
    bindEvents() {
        const canvas = this.app.canvas;

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.setZoom(this.targetZoom * delta, x, y);
        }, { passive: false });
        
        canvas.addEventListener('pointerdown', (e) => {
            canvas.setPointerCapture(e.pointerId);
            const rect = canvas.getBoundingClientRect();
            this.activePointers.set(e.pointerId, { 
                x: e.clientX - rect.left, 
                y: e.clientY - rect.top 
            });
            this.dragStart = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            this.handlePointerChange();
        });
        
        canvas.addEventListener('pointermove', (e) => {
            if (!this.activePointers.has(e.pointerId)) return;
            
            const rect = canvas.getBoundingClientRect();
            this.activePointers.set(e.pointerId, { 
                x: e.clientX - rect.left, 
                y: e.clientY - rect.top 
            });
            this.handlePointerMove();
        });
        
        const onPointerUp = (e: PointerEvent) => {
            canvas.releasePointerCapture(e.pointerId);
            
            // Check if this was a tap (not a drag) on empty area
            const rect = canvas.getBoundingClientRect();
            const endX = e.clientX - rect.left;
            const endY = e.clientY - rect.top;
            const dragDist = Math.hypot(endX - this.dragStart.x, endY - this.dragStart.y);
            
            // If it was a short tap (not dragging) and we have a selected node
            if (dragDist < 5 && this.selectedNode && this.activePointers.size <= 1) {
                // Check if we tapped on a node - if not, deselect
                let tappedOnNode = false;
                const globalPoint = new PIXI.Point(endX, endY);
                
                for (const sprite of this.nodeSprites) {
                    if (sprite.hitArea) {
                        const localPoint = sprite.toLocal(globalPoint);
                        if ((sprite.hitArea as any).contains(localPoint.x, localPoint.y)) {
                            tappedOnNode = true;
                            break;
                        }
                    } else {
                        const worldX = (endX - this.worldContainer.x) / this.currentZoom;
                        const worldY = (endY - this.worldContainer.y) / this.currentZoom;
                        const dx = sprite.x - worldX;
                        const dy = sprite.y - worldY;
                        const hitRadius = this.getHitRadiusForCurrentLevel();
                        if (Math.hypot(dx, dy) < hitRadius) {
                            tappedOnNode = true;
                            break;
                        }
                    }
                }
                
                if (!tappedOnNode) {
                    this.selectedNode = null;
                    this.connectedNodes.clear();
                    useGraphStore.getState().setSelectedNode(null);
                }
            }
            
            this.activePointers.delete(e.pointerId);
            this.handlePointerChange();
        };
        
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerUp);
        
        window.addEventListener('resize', () => {
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
            }
        });
    }

    handlePointerChange() {
        if (this.activePointers.size === 0) {
            this.isDragging = false;
            this.app.canvas.style.cursor = 'grab';
            return;
        }

        this.isDragging = true;
        this.app.canvas.style.cursor = 'grabbing';
        
        this.lastCentroid = this.getCentroid();
        
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.currentZoom; // Use currentZoom instead of targetZoom for smoother pinch
        }
    }

    handlePointerMove() {
        if (this.activePointers.size === 0) return;

        const currentCentroid = this.getCentroid();

        // Pinch Zoom (has priority over pan when 2+ fingers)
        if (this.activePointers.size >= 2) {
            const points = Array.from(this.activePointers.values());
            const dist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            
            if (this.pinchStartDist > 0) {
                const scale = dist / this.pinchStartDist;
                const newZoom = Math.max(0.1, Math.min(5, this.pinchStartZoom * scale));
                
                // Calculate world point at centroid before zoom
                const worldX = (currentCentroid.x - this.worldContainer.x) / this.currentZoom;
                const worldY = (currentCentroid.y - this.worldContainer.y) / this.currentZoom;
                
                // Apply zoom instantly during pinch (no lerp)
                this.currentZoom = newZoom;
                this.targetZoom = newZoom;
                this.worldContainer.scale.set(this.currentZoom);
                
                // Recalculate position to keep world point under centroid
                this.worldContainer.x = currentCentroid.x - worldX * this.currentZoom;
                this.worldContainer.y = currentCentroid.y - worldY * this.currentZoom;
                
                // Update zoom level in store
                const currentLevelDef = this.getCurrentZoomLevelDef();
                if (currentLevelDef.name !== this.lastLevelName) {
                    this.lastLevelName = currentLevelDef.name;
                    useGraphStore.getState().setZoomLevel(this.currentZoom);
                }
            }
        } else {
            // Single finger pan
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;

            this.worldContainer.x += dx;
            this.worldContainer.y += dy;
        }

        this.lastCentroid = currentCentroid;
    }

    getCentroid() {
        let x = 0, y = 0;
        this.activePointers.forEach(p => {
            x += p.x;
            y += p.y;
        });
        const size = this.activePointers.size || 1;
        return { x: x / size, y: y / size };
    }
    
    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        this.zoomCenter = { x: centerX, y: centerY };
    }

    updateZoom() {
        if (Math.abs(this.currentZoom - this.targetZoom) > 0.001) {
            const lerpFactor = 0.15;
            const newZoom = this.currentZoom + (this.targetZoom - this.currentZoom) * lerpFactor;
            
            const wx = (this.zoomCenter.x - this.worldContainer.x) / this.currentZoom;
            const wy = (this.zoomCenter.y - this.worldContainer.y) / this.currentZoom;
            
            this.worldContainer.x = this.zoomCenter.x - wx * newZoom;
            this.worldContainer.y = this.zoomCenter.y - wy * newZoom;
            
            this.currentZoom = newZoom;
            this.worldContainer.scale.set(this.currentZoom);
            
            const currentLevelDef = this.getCurrentZoomLevelDef();
            if (currentLevelDef.name !== this.lastLevelName) {
                this.lastLevelName = currentLevelDef.name;
                useGraphStore.getState().setZoomLevel(this.currentZoom);
            }
        }
    }
    
    panTo(x: number, y: number) {
        this.panAnimationId++;
        const currentAnimId = this.panAnimationId;
        
        const animate = () => {
            if (this.isDestroyed || this.panAnimationId !== currentAnimId || this.isDragging) return;
            
            // Recalculate target based on current zoom to handle interactions during pan
            const targetX = this.app.screen.width / 2 - x * this.currentZoom;
            const targetY = this.app.screen.height / 2 - y * this.currentZoom;
            
            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.12;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.12;
            
            if (Math.abs(targetX - this.worldContainer.x) > 0.5 || Math.abs(targetY - this.worldContainer.y) > 0.5) {
                requestAnimationFrame(animate);
            }
        };
        animate();
    }
    
    getCurrentZoomLevelDef(): ZoomLevelDef {
        for (const def of Object.values(ZOOM_LEVELS)) {
            if (this.currentZoom >= def.min && this.currentZoom < def.max) {
                return def;
            }
        }
        return ZOOM_LEVELS.CARDS_FULL;
    }
    
    getHitRadiusForCurrentLevel(): number {
        const level = this.getCurrentZoomLevelDef();
        switch (level.detail) {
            case 1: return 15;
            case 2: return 25;
            case 3: return 40;
            case 4: return 80;
            case 5: return 110;
            default: return 30;
        }
    }
    
    // Get smoothly interpolated ring size based on zoom level
    getInterpolatedRingSize(): number {
        // Define ring sizes at specific zoom thresholds
        const zoomPoints = [
            { zoom: 0.1, size: 15 },   // Heat dots
            { zoom: 0.25, size: 25 },  // Glow dots  
            { zoom: 0.5, size: 35 },   // Badges
            { zoom: 1.0, size: 60 },   // Mini cards
            { zoom: 2.0, size: 90 },   // Full cards
            { zoom: 5.0, size: 120 },  // Max zoom
        ];
        
        const zoom = this.currentZoom;
        
        // Find the two points to interpolate between
        for (let i = 0; i < zoomPoints.length - 1; i++) {
            if (zoom >= zoomPoints[i].zoom && zoom < zoomPoints[i + 1].zoom) {
                const t = (zoom - zoomPoints[i].zoom) / (zoomPoints[i + 1].zoom - zoomPoints[i].zoom);
                return zoomPoints[i].size + (zoomPoints[i + 1].size - zoomPoints[i].size) * t;
            }
        }
        
        // Fallback
        return zoom < zoomPoints[0].zoom ? zoomPoints[0].size : zoomPoints[zoomPoints.length - 1].size;
    }
    
    updateConnectedNodes(nodeIndex: number) {
        this.connectedNodes.clear();
        this.connectedNodes.add(nodeIndex);
        
        // Find all nodes connected via edges
        this.graphData.edges.forEach(edge => {
            if (edge.source === nodeIndex) {
                this.connectedNodes.add(edge.target);
            } else if (edge.target === nodeIndex) {
                this.connectedNodes.add(edge.source);
            }
        });
    }
    
    isNodeFocused(nodeIndex: number): boolean {
        // If no node is selected, all nodes are "focused"
        if (!this.selectedNode) return true;
        // Otherwise, only selected node and its connections are focused
        return this.connectedNodes.has(nodeIndex);
    }
    
    updateDetailLevel() {
        const level = this.getCurrentZoomLevelDef();
        const detail = level.detail;
        const lerpSpeed = 0.12; // Smooth transition speed
        
        // Determine hit area based on LOD
        let currentHitArea: PIXI.Circle | PIXI.Rectangle;
        if (detail <= 3) {
            // Circle radius: 15 (Heat), 25 (Dots), 40 (Badges)
            const radius = detail === 1 ? 15 : (detail === 2 ? 25 : 40);
            currentHitArea = new PIXI.Circle(0, 0, radius);
        } else if (detail === 4) {
            // Mini Card: w 140, h 48. Centered relative to node.
            currentHitArea = new PIXI.Rectangle(-70, -24, 140, 48);
        } else {
            // Full Card: w 200, h ~120. Top-left relative to node: -100, -50.
            currentHitArea = new PIXI.Rectangle(-100, -50, 200, 120);
        }
        
        this.nodeSprites.forEach((sprite, index) => {
            sprite.hitArea = currentHitArea;
            
            const heatDot = sprite.getChildByLabel('heatDot');
            const glowDot = sprite.getChildByLabel('glowDot');
            const badge = sprite.getChildByLabel('badge');
            const selectionRing = sprite.getChildByLabel('selectionRing');
            
            // Check if this node should be dimmed (focus mode)
            const isFocused = this.isNodeFocused(index);
            const focusAlpha = isFocused ? 1.0 : 0.15;
            
            // Calculate target alphas based on current detail level
            const targetHeat = detail === 1 ? focusAlpha : 0;
            const targetGlow = detail === 2 ? focusAlpha : 0;
            const targetBadge = detail === 3 ? focusAlpha : 0;
            
            // Smoothly lerp current alpha towards target
            if (heatDot) {
                heatDot.visible = true; // Always visible for lerping
                const currentAlpha = heatDot.alpha;
                heatDot.alpha = currentAlpha + (targetHeat - currentAlpha) * lerpSpeed;
                // Hide completely when fully faded
                if (heatDot.alpha < 0.01) heatDot.visible = false;
            }
            
            if (glowDot) {
                glowDot.visible = true;
                const currentAlpha = glowDot.alpha;
                glowDot.alpha = currentAlpha + (targetGlow - currentAlpha) * lerpSpeed;
                if (glowDot.alpha < 0.01) glowDot.visible = false;
            }
            
            if (badge) {
                badge.visible = true;
                const currentAlpha = badge.alpha;
                badge.alpha = currentAlpha + (targetBadge - currentAlpha) * lerpSpeed;
                if (badge.alpha < 0.01) badge.visible = false;
            }
            
            // Selection ring logic - show at all levels with smooth size interpolation
            if (sprite === this.selectedNode || sprite === this.hoveredNode) {
                if (selectionRing) {
                    selectionRing.visible = true;
                    const ringSize = this.getInterpolatedRingSize();
                    (selectionRing as PIXI.Graphics).clear();
                    (selectionRing as PIXI.Graphics).circle(0, 0, ringSize);
                    (selectionRing as PIXI.Graphics).stroke({ 
                        color: sprite === this.selectedNode ? COLORS.project : COLORS.textMuted, 
                        width: 2, 
                        alpha: 0.6 
                    });
                }
            } else {
                if (selectionRing) selectionRing.visible = false;
            }
        });
    }
    
    // Helper for React Interaction
    getWorldTransform() {
        return { x: this.worldContainer.x, y: this.worldContainer.y, scale: this.worldContainer.scale.x };
    }
    
    // Get current detail level for React
    getDetailLevel(): number {
        return this.getCurrentZoomLevelDef().detail;
    }
    
    // Check if a node is focused (for React overlay)
    isNodeFocusedById(nodeId: string | number): boolean {
        const nodeIndex = this.graphData.nodes.findIndex(n => n.id === nodeId);
        return this.isNodeFocused(nodeIndex);
    }
    
    drawEdges() {
        this.edgesGraphics.clear();
        const level = this.getCurrentZoomLevelDef();
        
        this.graphData.edges.forEach(edge => {
            const source = this.graphData.nodes[edge.source];
            const target = this.graphData.nodes[edge.target];
            
            const isHighlighted = 
                (this.selectedNode && ((this.selectedNode as any).nodeIndex === edge.source || (this.selectedNode as any).nodeIndex === edge.target)) ||
                (this.hoveredNode && ((this.hoveredNode as any).nodeIndex === edge.source || (this.hoveredNode as any).nodeIndex === edge.target));
            
            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;
            
            this.edgesGraphics.moveTo(source.x, source.y);
            this.edgesGraphics.lineTo(target.x, target.y);
            this.edgesGraphics.stroke({ color, width, alpha });
        });
    }
    
    resolveCollisions() {
        const level = this.getCurrentZoomLevelDef();
        const currentDetail = level.detail;
        
        // Detect LOD transition and trigger stronger separation
        if (currentDetail !== this.lastDetailLevel) {
            // Transitioning to a higher detail level (larger visuals) needs more separation
            if (currentDetail > this.lastDetailLevel) {
                this.lodTransitionFrames = 60; // Run stronger separation for ~1 second
            }
            this.lastDetailLevel = currentDetail;
        }
        
        // Decay transition frames
        if (this.lodTransitionFrames > 0) {
            this.lodTransitionFrames--;
        }
        
        // Define exclusion zones based on visual size at current level
        // For cards, we use rectangular collision detection
        let halfWidth = 10;
        let halfHeight = 10;
        let baseForce = 0.05; // Soft repulsion
        
        switch (currentDetail) {
            case 1: // Heat dots
                halfWidth = 15;
                halfHeight = 15;
                break;
            case 2: // Glow dots
                halfWidth = 25;
                halfHeight = 25;
                break;
            case 3: // Badges
                halfWidth = 35;
                halfHeight = 35;
                baseForce = 0.1;
                break;
            case 4: // Mini cards (140px × 48px) + generous padding
                halfWidth = 100;
                halfHeight = 50;
                baseForce = 0.3;
                break;
            case 5: // Full cards (200px × 100px) + generous padding
                halfWidth = 130;
                halfHeight = 75;
                baseForce = 0.4;
                break;
        }
        
        // During LOD transition, use much stronger force to quickly separate nodes
        const transitionMultiplier = this.lodTransitionFrames > 0 ? 3.0 : 1.0;
        const force = baseForce * transitionMultiplier;

        for (let i = 0; i < this.graphData.nodes.length; i++) {
            for (let j = i + 1; j < this.graphData.nodes.length; j++) {
                const n1 = this.graphData.nodes[i];
                const n2 = this.graphData.nodes[j];
                
                const dx = n1.x - n2.x;
                const dy = n1.y - n2.y;
                
                // Rectangular overlap check (AABB collision)
                const overlapX = (halfWidth * 2) - Math.abs(dx);
                const overlapY = (halfHeight * 2) - Math.abs(dy);
                
                if (overlapX > 0 && overlapY > 0) {
                    // Push apart along the axis with less overlap
                    if (overlapX < overlapY) {
                        // Push horizontally
                        const pushX = overlapX * force * (dx > 0 ? 1 : -1);
                        n1.x += pushX;
                        n2.x -= pushX;
                    } else {
                        // Push vertically
                        const pushY = overlapY * force * (dy > 0 ? 1 : -1);
                        n1.y += pushY;
                        n2.y -= pushY;
                    }
                    
                    // Handle case where nodes are exactly on top of each other
                    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
                        n1.x += (Math.random() - 0.5) * 20;
                        n1.y += (Math.random() - 0.5) * 20;
                    }
                }
            }
        }
    }

    applyPhysics() {
        // Subtle floating animation
        const time = Date.now() * 0.001;
        this.graphData.nodes.forEach((node, i) => {
            const offset = i * 0.5;
            node.x += Math.sin(time + offset) * 0.02;
            node.y += Math.cos(time * 0.7 + offset) * 0.02;
            
            if (this.nodeSprites[i]) {
                this.nodeSprites[i].x = node.x;
                this.nodeSprites[i].y = node.y;
            }
        });
    }
    
    destroy() {
        this.isDestroyed = true;
        // Only destroy Pixi app if init completed successfully
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
        // If not initialized, the destroy call inside init() will handle it
    }
}