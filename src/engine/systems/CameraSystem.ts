import * as PIXI from 'pixi.js';
import { ZoomLevelDef } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';

export class CameraSystem {
    public worldContainer: PIXI.Container;
    private app: PIXI.Application;
    
    currentZoom: number = 0.5;
    targetZoom: number = 0.5;
    zoomCenter = { x: 0, y: 0 };
    lastLevelName = '';
    
    isPanningToTarget = false;
    targetPosition = { x: 0, y: 0 };
    trackingNodeId: string | number | null = null;
    
    // Inertia / Momentum
    velocity = { x: 0, y: 0 };
    friction = 0.92;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
    }

    init() {
        this.zoomCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };

        // Initial set
        this.worldContainer.scale.set(0.5);
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        this.velocity = { x: 0, y: 0 };
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        this.zoomCenter = { x: centerX, y: centerY };
    }

    zoomIn() { this.setZoom(this.currentZoom * 1.5); }
    zoomOut() { this.setZoom(this.currentZoom * 0.7); }
    fitView() { this.setZoom(0.5); this.panTo(0, 0); }

    panTo(x: number, y: number) {
        this.targetPosition = { x, y };
        this.isPanningToTarget = true;
        this.trackingNodeId = null;
        this.velocity = { x: 0, y: 0 };
    }

    trackNode(nodeId: string | number | null) {
        if (nodeId !== null) {
            this.isPanningToTarget = false;
            this.velocity = { x: 0, y: 0 };
        }
        this.trackingNodeId = nodeId;
    }

    pan(dx: number, dy: number) {
        if (dx === 0 && dy === 0) return;
        this.trackingNodeId = null;
        this.isPanningToTarget = false;
        this.velocity = { x: 0, y: 0 };
        this.worldContainer.x += dx;
        this.worldContainer.y += dy;
    }

    update(_dt: number = 1, getNodePosition?: (id: string | number) => {x: number, y: number} | undefined) {
        // 1. Update Zoom
        if (Math.abs(this.currentZoom - this.targetZoom) > 0.001) {
            const lerpFactor = 0.15;
            const newZoom = this.currentZoom + (this.targetZoom - this.currentZoom) * lerpFactor;

            const pivotX = this.trackingNodeId ? this.app.screen.width / 2 : this.zoomCenter.x;
            const pivotY = this.trackingNodeId ? this.app.screen.height / 2 : this.zoomCenter.y;

            const wx = (pivotX - this.worldContainer.x) / this.currentZoom;
            const wy = (pivotY - this.worldContainer.y) / this.currentZoom;

            this.worldContainer.x = pivotX - wx * newZoom;
            this.worldContainer.y = pivotY - wy * newZoom;

            this.currentZoom = newZoom;
            this.worldContainer.scale.set(this.currentZoom);

            this.syncZoomLevel();
        }

        // 2. Update Camera Position (Pan/Track)
        if (this.trackingNodeId !== null && getNodePosition) {
            const pos = getNodePosition(this.trackingNodeId);
            if (pos) {
                const screenW = this.app.screen.width;
                const screenH = this.app.screen.height;

                const targetWCX = (screenW / 2) - pos.x * this.currentZoom;
                const targetWCY = (screenH / 2) - pos.y * this.currentZoom;

                const lerp = 0.1;
                this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
                this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;

                if (Math.abs(targetWCX - this.worldContainer.x) < 0.5) this.worldContainer.x = targetWCX;
                if (Math.abs(targetWCY - this.worldContainer.y) < 0.5) this.worldContainer.y = targetWCY;
            }
        } else if (this.isPanningToTarget) {
            // Auto-pan to specific coordinate
            const targetX = this.app.screen.width / 2 - this.targetPosition.x * this.currentZoom;
            const targetY = this.app.screen.height / 2 - this.targetPosition.y * this.currentZoom;

            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.12;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.12;

            if (Math.abs(targetX - this.worldContainer.x) < 0.5 && Math.abs(targetY - this.worldContainer.y) < 0.5) {
                this.isPanningToTarget = false;
            }
        } else {
            // Inertia / Momentum Panning
            if (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.y) > 0.1) {
                this.worldContainer.x += this.velocity.x;
                this.worldContainer.y += this.velocity.y;
                
                this.velocity.x *= this.friction;
                this.velocity.y *= this.friction;
            } else {
                this.velocity.x = 0;
                this.velocity.y = 0;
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