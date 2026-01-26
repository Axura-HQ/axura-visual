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
    
    // Interaction State
    private isDragging: boolean = false;
    private hasMoved: boolean = false; // To distinguish click vs drag
    private dragThreshold: number = 5;
    
    // Pointer State
    private activePointers = new Map<number, { x: number, y: number }>();
    private startPointerPos = new Map<number, { x: number, y: number }>();
    private lastCentroid = { x: 0, y: 0 };
    
    // Pinch State
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    
    // Double Tap State
    private lastTapTime = 0;
    private lastTapPos = { x: 0, y: 0 };
    private tapCount = 0;
    private tapTimer: any = null;
    
    // Animation
    private zoomCenter = { x: 0, y: 0 };
    private panAnimationId: number = 0;
    private lastLevelName = '';
    private lastDetailLevel = 0;
    private lodTransitionFrames = 0;

    // External Tick Callback for React Sync
    public onTick: (() => void) | null = null;
    
    // Connected nodes cache for focus mode
    private connectedNodes: Set<number> = new Set();
    
    // Visual References
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    
    private isInitialized = false;
    private isDestroyed = false;
    
    constructor(container: HTMLElement) {
        this.container = container;
        this.app = new PIXI.Application(); 
        this.graphData = { nodes: [], edges: [] };
        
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
        this.app.canvas.style.touchAction = 'none'; // Critical for mobile gestures
        this.container.appendChild(this.app.canvas);
        this.app.stage.addChild(this.worldContainer);
        
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        this.worldContainer.eventMode = 'static'; // Make world interactable
        
        this.zoomCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
        this.setData(data);
        this.bindEvents();
        
        this.app.ticker.add(() => {
            if (this.isDestroyed) return;
            this.resolveCollisions();
            this.applyPhysics();
            this.drawEdges();
            this.updateDetailLevel();
            this.updateZoom();
            this.onTick?.();
        });
        
        // Initial Zoom State
        this.targetZoom = 0.5;
        this.currentZoom = 0.5;
        this.worldContainer.scale.set(0.5);
        useGraphStore.getState().setZoomLevel(0.5);
    }
    
    setData(data: GraphData) {
        this.graphData = data;
        
        this.nodesContainer.removeChildren();
        this.nodeSprites = [];
        this.connectedNodes.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;
        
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
        
        // Selection ring
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

        // Hover Visuals Only - Selection is handled in bindEvents to prevent drag conflicts
        container.on('pointerover', () => {
            if (!this.isDragging) {
                useGraphStore.getState().setHoveredNode(node.id);
            }
        });
        
        container.on('pointerout', () => {
            if (useGraphStore.getState().hoveredNodeId === node.id) {
                useGraphStore.getState().setHoveredNode(null);
            }
        });
        
        return container;
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        if (nodeId === null) {
            this.selectedNodeSprite = null;
            this.connectedNodes.clear();
        } else {
            const index = this.graphData.nodes.findIndex(n => n.id === nodeId);
            if (index !== -1) {
                const node = this.graphData.nodes[index];
                this.selectedNodeSprite = this.nodeSprites[index];
                this.updateConnectedNodes(index);
                
                // Auto-center on focus
                this.panTo(node.x, node.y);
            }
        }
    }

    handleStoreHoverChange(nodeId: string | number | null) {
        if (nodeId === null) {
            this.hoveredNodeSprite = null;
        } else {
             const index = this.graphData.nodes.findIndex(n => n.id === nodeId);
             if (index !== -1) {
                 this.hoveredNodeSprite = this.nodeSprites[index];
             }
        }
    }
    
    bindEvents() {
        const canvas = this.app.canvas;

        // Wheel Zoom
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            // Cancel any auto-pan animation on user interaction
            this.panAnimationId++;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.setZoom(this.targetZoom * delta, x, y);
        }, { passive: false });
        
        // Pointer Down
        canvas.addEventListener('pointerdown', (e) => {
            // Cancel any auto-pan animation on user interaction
            this.panAnimationId++;

            canvas.setPointerCapture(e.pointerId);
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            this.activePointers.set(e.pointerId, { x, y });
            this.startPointerPos.set(e.pointerId, { x, y });
            
            this.hasMoved = false; // Reset move flag
            
            this.handlePointerDown();
        });
        
        // Pointer Move
        canvas.addEventListener('pointermove', (e) => {
            if (!this.activePointers.has(e.pointerId)) return;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Update pointer position
            this.activePointers.set(e.pointerId, { x, y });
            
            // Check threshold for "Drag" vs "Click"
            const start = this.startPointerPos.get(e.pointerId);
            if (start) {
                const dist = Math.hypot(x - start.x, y - start.y);
                if (dist > this.dragThreshold) {
                    this.hasMoved = true;
                }
            }

            this.handlePointerMove();
        });
        
        // Pointer Up / Leave
        const onPointerUp = (e: PointerEvent) => {
            canvas.releasePointerCapture(e.pointerId);
            
            // Handle Tap interactions only if we haven't dragged significantly
            if (this.activePointers.size === 1 && !this.hasMoved) {
                const rect = canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                this.handleTap(x, y);
            }
            
            this.activePointers.delete(e.pointerId);
            this.startPointerPos.delete(e.pointerId);
            
            this.handlePointerUp();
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

    handlePointerDown() {
        if (this.activePointers.size === 0) return;
        
        this.isDragging = true;
        this.app.canvas.style.cursor = 'grabbing';
        this.lastCentroid = this.getCentroid();
        
        // Initialize Pinch
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.currentZoom; 
        }
    }

    handlePointerMove() {
        if (this.activePointers.size === 0) return;
        const currentCentroid = this.getCentroid();

        if (this.activePointers.size >= 2) {
            // Pinch Zoom Logic
            const points = Array.from(this.activePointers.values());
            const dist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            
            if (this.pinchStartDist > 0) {
                const scale = dist / this.pinchStartDist;
                const newZoom = Math.max(0.1, Math.min(5, this.pinchStartZoom * scale));
                
                // Zoom towards the centroid of the fingers
                const worldX = (currentCentroid.x - this.worldContainer.x) / this.currentZoom;
                const worldY = (currentCentroid.y - this.worldContainer.y) / this.currentZoom;
                
                this.currentZoom = newZoom;
                this.targetZoom = newZoom;
                this.worldContainer.scale.set(this.currentZoom);
                this.worldContainer.x = currentCentroid.x - worldX * this.currentZoom;
                this.worldContainer.y = currentCentroid.y - worldY * this.currentZoom;
                
                this.syncZoomLevel();
            }
        } else {
            // Pan Logic (Single Pointer)
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;
            this.worldContainer.x += dx;
            this.worldContainer.y += dy;
        }
        this.lastCentroid = currentCentroid;
    }

    handlePointerUp() {
        if (this.activePointers.size === 0) {
            this.isDragging = false;
            this.app.canvas.style.cursor = 'grab';
        } else {
            // If one finger lifts during pinch, reset centroid for the remaining finger
            // to prevent jumping
            this.lastCentroid = this.getCentroid();
        }
    }

    handleTap(x: number, y: number) {
        const now = Date.now();
        const distFromLastTap = Math.hypot(x - this.lastTapPos.x, y - this.lastTapPos.y);
        
        // Reset count if too much time passed or moved too far
        if (now - this.lastTapTime > 400 || distFromLastTap > 40) {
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
            this.handleTripleTap(x, y);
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
            return;
        }

        // Background click: Deselect if something is active
        if (currentSelected !== null) {
            useGraphStore.getState().setSelectedNode(null);
        }
    }

    handleDoubleTap(x: number, y: number) {
        const foundNodeId = this.hitTestNode(x, y);
        
        if (foundNodeId !== null) {
            const node = this.graphData.nodes.find(n => n.id === foundNodeId);
            if (node) {
                // Center zoom on the node itself to prevent visual drift
                const t = this.getWorldTransform();
                const screenX = t.x + node.x * t.scale;
                const screenY = t.y + node.y * t.scale;
                
                this.zoomInLevel(screenX, screenY);
                
                // Ensure node is selected
                useGraphStore.getState().setSelectedNode(foundNodeId);
                return;
            }
        }
        
        this.zoomInLevel(x, y);
    }

    hitTestNode(x: number, y: number): string | number | null {
        // Manual Hit Test for reliability across LOD states (Desktop & Mobile)
        const t = this.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;
        
        const level = this.getCurrentZoomLevelDef();
        const detail = level.detail;
        
        // Iterate nodes in reverse to match render order (last on top)
        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            const dx = wx - node.x;
            const dy = wy - node.y;
            
            let isHit = false;
            
            if (detail <= 3) {
                // Circular detection for dots/badges
                const radius = detail === 1 ? 15 : (detail === 2 ? 25 : 40);
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                // Mini Card: Rect -70, -24, 140, 48
                if (dx >= -70 && dx <= 70 && dy >= -24 && dy <= 24) isHit = true;
            } else {
                // Full Card: Rect -100, -50, 200, 120
                if (dx >= -100 && dx <= 100 && dy >= -50 && dy <= 70) isHit = true;
            }
            
            if (isHit) return node.id;
        }
        return null;
    }

    handleTripleTap(x: number, y: number) {
        this.zoomOutLevel(x, y);
    }

    zoomInLevel(x?: number, y?: number) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        if (idx < levels.length - 1) {
            const nextLevel = levels[idx + 1];
            const target = (nextLevel.min + nextLevel.max) / 2;
            this.setZoom(target, x, y);
        } else {
            // Mobile Optimization: Ensure full details can reach max zoom
            if (this.currentZoom < currentDef.max - 0.1) {
                this.setZoom(currentDef.max, x, y);
            } else {
                this.setZoom(this.currentZoom * 1.5, x, y);
            }
        }
    }

    zoomOutLevel(x?: number, y?: number) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        if (idx > 0) {
            const prevLevel = levels[idx - 1];
            const target = (prevLevel.min + prevLevel.max) / 2;
            this.setZoom(target, x, y);
        } else {
            this.setZoom(this.currentZoom * 0.7, x, y);
        }
    }

    hitTestEdge(wx: number, wy: number): boolean {
        const threshold = 12 / this.currentZoom; 
        for (const edge of this.graphData.edges) {
            const n1 = this.graphData.nodes[edge.source];
            const n2 = this.graphData.nodes[edge.target];
            if (!n1 || !n2) continue;
            if (this.distToSegment({x: wx, y: wy}, n1, n2) < threshold) {
                return true;
            }
        }
        return false;
    }

    distToSegment(p: {x: number, y: number}, v: {x: number, y: number}, w: {x: number, y: number}) {
        const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
        if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
        let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
    }

    getCentroid() {
        let x = 0, y = 0;
        this.activePointers.forEach(p => { x += p.x; y += p.y; });
        const size = this.activePointers.size || 1;
        return { x: x / size, y: y / size };
    }
    
    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        this.zoomCenter = { x: centerX, y: centerY };
    }
    
    syncZoomLevel() {
        const currentLevelDef = this.getCurrentZoomLevelDef();
        if (currentLevelDef.name !== this.lastLevelName) {
            this.lastLevelName = currentLevelDef.name;
            useGraphStore.getState().setZoomLevel(this.currentZoom);
        }
    }

    // Public Actions
    zoomIn() { this.setZoom(this.currentZoom * 1.5); }
    zoomOut() { this.setZoom(this.currentZoom * 0.7); }
    fitView() { this.setZoom(0.5); this.panTo(0, 0); }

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
            
            this.syncZoomLevel();
        }
    }
    
    panTo(x: number, y: number) {
        this.panAnimationId++;
        const currentAnimId = this.panAnimationId;
        
        const animate = () => {
            if (this.isDestroyed || this.panAnimationId !== currentAnimId || this.isDragging) return;
            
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
    
    getInterpolatedRingSize(): number {
        const zoomPoints = [
            { zoom: 0.1, size: 15 },
            { zoom: 0.25, size: 25 },
            { zoom: 0.5, size: 35 },
            { zoom: 1.0, size: 60 },
            { zoom: 2.0, size: 90 },
            { zoom: 5.0, size: 120 },
        ];
        
        const zoom = this.currentZoom;
        for (let i = 0; i < zoomPoints.length - 1; i++) {
            if (zoom >= zoomPoints[i].zoom && zoom < zoomPoints[i + 1].zoom) {
                const t = (zoom - zoomPoints[i].zoom) / (zoomPoints[i + 1].zoom - zoomPoints[i].zoom);
                return zoomPoints[i].size + (zoomPoints[i + 1].size - zoomPoints[i].size) * t;
            }
        }
        return zoom < zoomPoints[0].zoom ? zoomPoints[0].size : zoomPoints[zoomPoints.length - 1].size;
    }
    
    updateConnectedNodes(nodeIndex: number) {
        this.connectedNodes.clear();
        this.connectedNodes.add(nodeIndex);
        this.graphData.edges.forEach(edge => {
            if (edge.source === nodeIndex) this.connectedNodes.add(edge.target);
            else if (edge.target === nodeIndex) this.connectedNodes.add(edge.source);
        });
    }
    
    isNodeFocused(nodeIndex: number): boolean {
        if (!this.selectedNodeSprite) return true;
        return this.connectedNodes.has(nodeIndex);
    }
    
    isNodeFocusedById(nodeId: string | number): boolean {
        const nodeIndex = this.graphData.nodes.findIndex(n => n.id === nodeId);
        return this.isNodeFocused(nodeIndex);
    }
    
    updateDetailLevel() {
        const level = this.getCurrentZoomLevelDef();
        const detail = level.detail;
        const lerpSpeed = 0.12;
        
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
            
            const heatDot = sprite.getChildByLabel('heatDot')!;
            const glowDot = sprite.getChildByLabel('glowDot')!;
            const badge = sprite.getChildByLabel('badge')!;
            const selectionRing = sprite.getChildByLabel('selectionRing') as PIXI.Graphics;
            
            const isFocused = this.isNodeFocused(index);
            const focusAlpha = isFocused ? 1.0 : 0.15;
            
            const targetHeat = detail === 1 ? focusAlpha : 0;
            const targetGlow = detail === 2 ? focusAlpha : 0;
            const targetBadge = detail === 3 ? focusAlpha : 0;
            
            // Helper for lerp and visibility
            const updateChild = (child: PIXI.Container, target: number) => {
                child.visible = true;
                child.alpha = child.alpha + (target - child.alpha) * lerpSpeed;
                if (child.alpha < 0.01) child.visible = false;
            };

            updateChild(heatDot, targetHeat);
            updateChild(glowDot, targetGlow);
            updateChild(badge, targetBadge);
            
            if (sprite === this.selectedNodeSprite || sprite === this.hoveredNodeSprite) {
                selectionRing.visible = true;
                const ringSize = this.getInterpolatedRingSize();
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
    
    getWorldTransform() {
        return { x: this.worldContainer.x, y: this.worldContainer.y, scale: this.worldContainer.scale.x };
    }
    
    drawEdges() {
        this.edgesGraphics.clear();
        const level = this.getCurrentZoomLevelDef();
        
        this.graphData.edges.forEach(edge => {
            const source = this.graphData.nodes[edge.source];
            const target = this.graphData.nodes[edge.target];
            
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
    
    resolveCollisions() {
        const level = this.getCurrentZoomLevelDef();
        const currentDetail = level.detail;
        
        if (currentDetail !== this.lastDetailLevel) {
            if (currentDetail > this.lastDetailLevel) {
                this.lodTransitionFrames = 60;
            }
            this.lastDetailLevel = currentDetail;
        }
        
        if (this.lodTransitionFrames > 0) this.lodTransitionFrames--;
        
        let halfWidth = 10;
        let halfHeight = 10;
        let baseForce = 0.05;
        
        switch (currentDetail) {
            case 1: halfWidth = 15; halfHeight = 15; break;
            case 2: halfWidth = 25; halfHeight = 25; break;
            case 3: halfWidth = 35; halfHeight = 35; baseForce = 0.1; break;
            case 4: halfWidth = 100; halfHeight = 50; baseForce = 0.3; break;
            case 5: halfWidth = 130; halfHeight = 75; baseForce = 0.4; break;
        }
        
        const transitionMultiplier = this.lodTransitionFrames > 0 ? 3.0 : 1.0;
        const force = baseForce * transitionMultiplier;

        for (let i = 0; i < this.graphData.nodes.length; i++) {
            for (let j = i + 1; j < this.graphData.nodes.length; j++) {
                const n1 = this.graphData.nodes[i];
                const n2 = this.graphData.nodes[j];
                
                const dx = n1.x - n2.x;
                const dy = n1.y - n2.y;
                
                const overlapX = (halfWidth * 2) - Math.abs(dx);
                const overlapY = (halfHeight * 2) - Math.abs(dy);
                
                if (overlapX > 0 && overlapY > 0) {
                    if (overlapX < overlapY) {
                        const pushX = overlapX * force * (dx > 0 ? 1 : -1);
                        n1.x += pushX;
                        n2.x -= pushX;
                    } else {
                        const pushY = overlapY * force * (dy > 0 ? 1 : -1);
                        n1.y += pushY;
                        n2.y -= pushY;
                    }
                }
            }
        }
    }

    applyPhysics() {
        const time = Date.now() * 0.001;
        const selectedId = useGraphStore.getState().selectedNodeId;

        this.graphData.nodes.forEach((node, i) => {
            // If node is selected, dampen physics so it doesn't drift while camera is focused on it
            if (node.id === selectedId) return;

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
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}