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