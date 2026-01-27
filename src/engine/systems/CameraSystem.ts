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

    // GSAP Ticker reference for tracking
    private tickListener: ((time: number, deltaTime: number, frame: number) => void) | null = null;
    private getNodePos: ((id: string | number) => {x: number, y: number} | undefined) | null = null;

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
            
            this.trackingNodeId = nodeId;
            
            // Start ticker if not running
            if (!this.tickListener) {
                this.tickListener = this.updateTracking.bind(this);
                gsap.ticker.add(this.tickListener);
            }
        } else {
            this.stopTracking();
        }
    }

    stopTracking() {
        this.trackingNodeId = null;
        if (this.tickListener) {
            gsap.ticker.remove(this.tickListener);
            this.tickListener = null;
        }
    }

    registerNodePositionGetter(fn: (id: string | number) => {x: number, y: number} | undefined) {
        this.getNodePos = fn;
    }

    private updateTracking() {
        if (!this.trackingNodeId || !this.getNodePos) return;
        
        const pos = this.getNodePos(this.trackingNodeId);
        if (pos) {
            const screenW = this.app.screen.width;
            const screenH = this.app.screen.height;
            const targetWCX = (screenW / 2) - pos.x * this.currentZoom;
            const targetWCY = (screenH / 2) - pos.y * this.currentZoom;

            // Smooth follow using GSAP set for immediate but smoothed via render loop usually, 
            // but here we use a simple lerp inside the ticker for the camera position itself
            // OR we use a quick setter. Since this is the ticker, we manually interpolate slightly
            // for that 'camera lag' feel, or lock it.
            const lerp = 0.1;
            this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
            this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;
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

    throwMomentum(vx: number, vy: number) {
        this.stopTracking();
        gsap.to(this.worldContainer, {
            x: `+=${vx * 10}`,
            y: `+=${vy * 10}`,
            duration: 0.8,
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
}