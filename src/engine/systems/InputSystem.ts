import * as PIXI from 'pixi.js';
import { CameraSystem } from './CameraSystem';
import { ZOOM_LEVELS, DEFAULT_CAMERA_CONFIG } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { CameraConfig } from '../../types';
import { SignalBus } from '../core/SignalBus';
import { BaseSystem } from '../core/System';

export interface HitTestCallback {
    (x: number, y: number): string | number | null;
}

export interface HitTestAgentCallback {
    (x: number, y: number): string | null;
}

export class InputSystem extends BaseSystem {
    private app: PIXI.Application;
    private camera: CameraSystem;
    private hitTestNode: HitTestCallback;
    private hitTestAgent: HitTestAgentCallback | null = null;

    private config: CameraConfig = DEFAULT_CAMERA_CONFIG;
    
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
    private cursorPanVelocity = { x: 0, y: 0 }; // State for joystick momentum
    private lastDragTime = 0;
    
    // Hit Testing State
    private pressedNodeId: string | number | null = null;
    private pressedAgentId: string | null = null;
    private hoveredAgentId: string | null = null;

    // Pinch State
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    
    // Double Tap State
    private lastTapTime = 0;
    private lastTapPos = { x: 0, y: 0 };
    private tapCount = 0;
    private tapTimer: NodeJS.Timeout | null = null;
    private shouldIgnoreNextTap = false;

    // Keyboard State
    private pressedKeys = new Set<string>();
    private toggleActive = false;  // For keytoggle mode

    constructor(app: PIXI.Application, camera: CameraSystem, bus: SignalBus, hitTestNode: HitTestCallback, hitTestAgent?: HitTestAgentCallback) {
        super(bus);
        this.app = app;
        this.camera = camera;
        this.hitTestNode = hitTestNode;
        this.hitTestAgent = hitTestAgent || null;
    }

    setAgentHitTest(hitTestAgent: HitTestAgentCallback) {
        this.hitTestAgent = hitTestAgent;
    }

    updateConfig(config: CameraConfig) {
        this.config = config;
    }

    bindEvents() {
        const canvas = this.app.canvas;

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const factor = 1 + (this.config.zoomSensitivity || 0.15);
            const delta = e.deltaY > 0 ? (1 / factor) : factor;
            this.camera.setZoom(this.camera.currentZoom * delta, x, y);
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
                
                // Handle agent hover when not dragging
                if (!this.isDragging && this.hitTestAgent) {
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const hoveredAgentId = this.hitTestAgent(x, y);
                    
                    if (hoveredAgentId !== this.hoveredAgentId) {
                        this.hoveredAgentId = hoveredAgentId;
                        // Update store with hovered agent
                        const store = useGraphStore.getState();
                        if (store.engine && store.engine.agentSystem) {
                            store.engine.agentSystem.setAgentHovered(hoveredAgentId);
                        }
                        // Change cursor if hovering an agent
                        this.app.canvas.style.cursor = hoveredAgentId ? 'pointer' : 'grab';
                    }
                }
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

        // Keyboard events for modifiers
        window.addEventListener('keydown', (e) => {
            const key = e.key;
            const prevSize = this.pressedKeys.size;
            this.pressedKeys.add(key);
            
            // Handle keytoggle mode - toggle on key press (not hold)
            const conf = this.config.panning;
            if (conf.activeMode === 'keytoggle' && conf.enabled) {
                const activationKey = conf.activationKey === 'Meta' ? 'Meta' :
                                      conf.activationKey === 'Control' ? 'Control' :
                                      conf.activationKey === 'Shift' ? 'Shift' :
                                      conf.activationKey === 'Alt' ? 'Alt' :
                                      conf.activationKey === 'Space' ? ' ' : 'Control';
                
                if (key === activationKey && prevSize === this.pressedKeys.size - 1) {
                    // Key was just pressed (not already held)
                    this.toggleActive = !this.toggleActive;
                }
            }
        });
        window.addEventListener('keyup', (e) => {
            this.pressedKeys.delete(e.key);
        });
        // Clear keys on blur to avoid stuck keys
        window.addEventListener('blur', () => {
            this.pressedKeys.clear();
            this.toggleActive = false;
        });
    }

    handlePointerDown() {
        // Immediate hit test on interaction start (crucial for moving nodes)
        if (this.activePointers.size === 1) {
            const p = this.activePointers.values().next().value;
            if (p) {
                this.pressedNodeId = this.hitTestNode(p.x, p.y);
                // Also check for agent hit if no node was pressed
                if (this.hitTestAgent && !this.pressedNodeId) {
                    this.pressedAgentId = this.hitTestAgent(p.x, p.y);
                }
            }
        }

        if (this.activePointers.size === 0) return;
        this.isDragging = true;
        this.camera.trackNode(null); // Stop tracking on interact
        this.app.canvas.style.cursor = 'grabbing';
        // this.camera.velocity = { x: 0, y: 0 }; // Velocity removed in favor of GSAP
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
            if (this.config.panMomentum && Date.now() - this.lastDragTime < 50) {
                this.camera.throwMomentum(
                    this.dragVelocity.x,
                    this.dragVelocity.y,
                    this.config.panFriction
                );
            }
        } else {
            this.lastCentroid = this.getCentroid();
        }
    }

    cancelTap() {
        this.tapCount = 0;
        this.shouldIgnoreNextTap = true;
        if (this.tapTimer) {
            clearTimeout(this.tapTimer);
            this.tapTimer = null;
        }
    }

    handleTap(x: number, y: number) {
        if (this.shouldIgnoreNextTap) {
            this.shouldIgnoreNextTap = false;
            return;
        }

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
        // Use the node we pressed on, OR check if we clicked a new one (rare, but if node moved INTO cursor)
        // Prioritize pressedNodeId to solve "fast moving node" issue
        let targetId = this.pressedNodeId;
        if (targetId === null) {
             targetId = this.hitTestNode(x, y);
        }

        const currentSelected = useGraphStore.getState().selectedNodeId;
        const store = useGraphStore.getState();

        if (targetId !== null) {
            if (currentSelected !== targetId) {
                useGraphStore.getState().setSelectedNode(targetId);
            } else {
                useGraphStore.getState().setSelectedNode(null);
            }
        } else if (currentSelected !== null) {
            useGraphStore.getState().setSelectedNode(null);
        }
        
        // Handle agent selection
        if (this.hitTestAgent) {
            const agentId = this.pressedAgentId || this.hitTestAgent(x, y);
            if (store.engine && store.engine.agentSystem) {
                const currentSelectedAgent = store.engine.agentSystem.getSelectedAgent();
                if (agentId) {
                    if (currentSelectedAgent?.id !== agentId) {
                        store.engine.agentSystem.setAgentSelected(agentId);
                    } else {
                        store.engine.agentSystem.setAgentSelected(null);
                    }
                } else if (currentSelectedAgent) {
                    store.engine.agentSystem.setAgentSelected(null);
                }
            }
        }
    }

    handleDoubleTap(x: number, y: number) {
        // Logic same as single tap for target resolution
        let targetId = this.pressedNodeId;
        if (targetId === null) targetId = this.hitTestNode(x, y);

        if (targetId !== null) {
            this.zoomStep(x, y, 1);
            useGraphStore.getState().setSelectedNode(targetId);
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

    processAutoPan(width: number, height: number): { x: number, y: number } {
        // Check if enabled
        const conf = this.config.panning;
        if (!conf.enabled) {
            return { x: 0, y: 0 };
        }

        // Check activation mode
        const isKeyActive = this.pressedKeys.has(conf.activationKey || 'Control') ||
                          (conf.activationKey === 'Space' && this.pressedKeys.has(' ')) ||
                          (conf.activationKey === 'Meta' && (this.pressedKeys.has('Meta') || this.pressedKeys.has('OS')));
        
        if (conf.activeMode === 'keyhold') {
            // Keyhold: must hold key to pan
            if (!isKeyActive) {
                // Decelerate if in cursor mode with momentum
                if (conf.mode === 'cursor') {
                    this.cursorPanVelocity.x *= (1 - (conf.smoothing || 0.08));
                    this.cursorPanVelocity.y *= (1 - (conf.smoothing || 0.08));
                    if (Math.abs(this.cursorPanVelocity.x) < 0.1 && Math.abs(this.cursorPanVelocity.y) < 0.1) {
                        return { x: 0, y: 0 };
                    }
                    return { ...this.cursorPanVelocity };
                }
                return { x: 0, y: 0 };
            }
        } else if (conf.activeMode === 'keytoggle') {
            // Keytoggle: press key once to toggle on/off
            if (!this.toggleActive) {
                // Decelerate if in cursor mode with momentum
                if (conf.mode === 'cursor') {
                    this.cursorPanVelocity.x *= (1 - (conf.smoothing || 0.08));
                    this.cursorPanVelocity.y *= (1 - (conf.smoothing || 0.08));
                    if (Math.abs(this.cursorPanVelocity.x) < 0.1 && Math.abs(this.cursorPanVelocity.y) < 0.1) {
                        return { x: 0, y: 0 };
                    }
                    return { ...this.cursorPanVelocity };
                }
                return { x: 0, y: 0 };
            }
        }

        // Disable if dragging camera or if mouse is not over canvas
        if (this.isDragging || this.lastMouseX === null || this.lastMouseY === null) {
             // Quick decay to stop
             this.cursorPanVelocity.x = 0;
             this.cursorPanVelocity.y = 0;
             return { x: 0, y: 0 };
        }

        let targetVx = 0;
        let targetVy = 0;

        // --- CURSOR / JOYSTICK MODE ---
        if (conf.mode === 'cursor') {
            const cx = width / 2;
            const cy = height / 2;
            const dx = this.lastMouseX - cx;
            const dy = this.lastMouseY - cy;

            // Normalize distance relative to screen size (using smallest dimension for consistent circular deadzone)
            const maxDist = Math.min(width, height) / 2;
            const dist = Math.hypot(dx, dy);
            const normDist = Math.min(dist / maxDist, 1.0);

            if (normDist > conf.deadzone) {
                // Re-map 0..1 from deadzone edge to screen edge
                const activeT = (normDist - conf.deadzone) / (1.0 - conf.deadzone);
                
                // Apply response curve
                let intensity: number;
                const curve = conf.speedCurve || 2.5;
                const response = conf.cursorResponse || 'exponential';
                
                switch (response) {
                    case 'linear':
                        intensity = activeT;
                        break;
                    case 'sigmoid':
                        // S-curve for smooth acceleration/deceleration
                        intensity = 1 / (1 + Math.exp(-6 * (activeT - 0.5)));
                        break;
                    case 'exponential':
                    default:
                        // Power curve: Small movements = very slow precision. Large movements = fast.
                        intensity = Math.pow(activeT, curve);
                        break;
                }
                
                // Interpolate between min and max speed
                const minSpeed = conf.minSpeed || 1;
                const maxSpeed = conf.speed;
                const speed = minSpeed + (maxSpeed - minSpeed) * intensity;
                
                // Calculate direction
                let dirX = dx / dist;
                let dirY = dy / dist;
                
                // Apply inversion if enabled
                if (conf.invertX) dirX = -dirX;
                if (conf.invertY) dirY = -dirY;
                
                // Opposite direction: Negate the offset to pull the world toward the cursor
                targetVx = -dirX * speed;
                targetVy = -dirY * speed;
            }
            
            // Apply Momentum (Smoothing)
            const alpha = conf.smoothing; // e.g. 0.1
            this.cursorPanVelocity.x += (targetVx - this.cursorPanVelocity.x) * alpha;
            this.cursorPanVelocity.y += (targetVy - this.cursorPanVelocity.y) * alpha;

            return { ...this.cursorPanVelocity };
        }

        // --- EDGE MODE (Classic) ---
        const margin = conf.zoneSize;
        const minSpeed = conf.minSpeed || 1;
        const maxSpeed = conf.speed;
        const power = conf.edgePower || 2;
        const invertX = conf.invertX || false;
        const invertY = conf.invertY || false;
        const ease = (t: number) => Math.pow(t, power);

        let vx = 0;
        let vy = 0;

        // X axis
        if (this.lastMouseX < margin) {
            const t = (margin - this.lastMouseX) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vx = speed * (invertX ? -1 : 1);
        } else if (this.lastMouseX > width - margin) {
            const t = (this.lastMouseX - (width - margin)) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vx = -speed * (invertX ? -1 : 1);
        }

        // Y axis
        if (this.lastMouseY < margin) {
            const t = (margin - this.lastMouseY) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vy = speed * (invertY ? -1 : 1);
        } else if (this.lastMouseY > height - margin) {
            const t = (this.lastMouseY - (height - margin)) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vy = -speed * (invertY ? -1 : 1);
        }

        // No momentum state for edge panning (usually preferred snappy)
        return { x: vx, y: vy };
    }
}