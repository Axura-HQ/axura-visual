import React, { useEffect, useRef, useCallback } from 'react';
import { useGraphStore } from '../store/graphStore';

const CONFIG = {
    RESOLUTION: 600, // High internal resolution for crisp rendering
    NODE_SIZE: 12,   // Scaled relative to resolution
    VIEWPORT_COLOR: 'rgba(59, 130, 246, 0.2)', // Blue-500 transparent
    VIEWPORT_BORDER: 'rgba(59, 130, 246, 0.8)',
    PADDING_FACTOR: 0.2, // 20% padding to ensure nodes don't clip in the circle
};

export const Minimap: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const boundsRef = useRef({ minX: 0, maxX: 0, minY: 0, maxY: 0, scale: 1 });
    const isDragging = useRef(false);

    const engine = useGraphStore(state => state.engine);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

    // Main Render Loop
    const render = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !engine) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Access raw nodes from engine for real-time positions
        // @ts-ignore - Accessing internal graphData for performance
        const nodes = engine.graphData?.nodes || [];
        if (nodes.length === 0) return;

        // 1. Calculate World Bounds
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        
        // Fast bounds calculation
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (n.x < minX) minX = n.x;
            if (n.x > maxX) maxX = n.x;
            if (n.y < minY) minY = n.y;
            if (n.y > maxY) maxY = n.y;
        }

        // Add padding to ensure fit within circle
        const w = maxX - minX;
        const h = maxY - minY;
        const maxDim = Math.max(w, h) || 1000;
        
        // Force a square aspect ratio so we can map it to the circular canvas easily
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        // Apply padding factor
        const paddedSize = maxDim * (1 + CONFIG.PADDING_FACTOR);
        
        const renderMinX = centerX - paddedSize / 2;
        const renderMinY = centerY - paddedSize / 2;

        const scale = canvas.width / paddedSize;

        boundsRef.current = { 
            minX: renderMinX, 
            maxX: renderMinX + paddedSize, 
            minY: renderMinY, 
            maxY: renderMinY + paddedSize, 
            scale 
        };

        // 2. Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 3. Draw Nodes
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            // Map to canvas
            const x = (n.x - renderMinX) * scale;
            const y = (n.y - renderMinY) * scale;

            ctx.beginPath();
            
            // Highlight selected node
            if (n.id === selectedNodeId) {
                ctx.fillStyle = '#ffffff';
                ctx.arc(x, y, CONFIG.NODE_SIZE * 1.5, 0, Math.PI * 2);
                ctx.fill();
                // Glow
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.arc(x, y, CONFIG.NODE_SIZE * 3, 0, Math.PI * 2);
            } else {
                // Use node color from engine, fallback to grey
                // Convert number (hex) to string if needed
                let color = '#64748b';
                if (n.color !== undefined && n.color !== null) {
                    if (typeof n.color === 'number') {
                        color = `#${n.color.toString(16).padStart(6, '0')}`;
                    } else if (typeof n.color === 'string') {
                        color = n.color;
                    }
                }
                ctx.fillStyle = color;
                ctx.arc(x, y, CONFIG.NODE_SIZE, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        // 4. Draw Viewport Rect
        const t = engine.getWorldTransform(); // {x, y, scale}
        const screenW = engine.container?.clientWidth || window.innerWidth;
        const screenH = engine.container?.clientHeight || window.innerHeight;

        // Viewport in world coords
        const vx = (-t.x) / t.scale;
        const vy = (-t.y) / t.scale;
        const vw = screenW / t.scale;
        const vh = screenH / t.scale;

        // Map to canvas
        const cvx = (vx - renderMinX) * scale;
        const cvy = (vy - renderMinY) * scale;
        const cvw = vw * scale;
        const cvh = vh * scale;

        ctx.strokeStyle = CONFIG.VIEWPORT_BORDER;
        ctx.lineWidth = 4; // Thicker line for high-res canvas
        ctx.fillStyle = CONFIG.VIEWPORT_COLOR;
        
        ctx.beginPath();
        ctx.rect(cvx, cvy, cvw, cvh);
        ctx.fill();
        ctx.stroke();

    }, [engine, selectedNodeId]);

    // Animation Loop
    useEffect(() => {
        let handle: number;
        const loop = () => {
            render();
            handle = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(handle);
    }, [render]);

    // Interaction Logic
    const handlePointer = (e: React.PointerEvent) => {
        if (e.type === 'pointerdown') {
            isDragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
        } else if (e.type === 'pointerup' || e.type === 'pointerleave') {
            isDragging.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
            return;
        }

        if (!isDragging.current || !engine) return;

        const rect = e.currentTarget.getBoundingClientRect();
        // Normalized position 0..1
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;

        const b = boundsRef.current;
        const worldX = b.minX + nx * (b.maxX - b.minX);
        const worldY = b.minY + ny * (b.maxY - b.minY);

        // Move Engine Camera
        // @ts-ignore - Assuming cameraSystem API exists based on context
        const cam = engine.cameraSystem;
        if (cam && typeof cam.setPosition === 'function') {
            cam.setPosition(worldX, worldY);
        } else {
            // Fallback manual transform logic
             const t = engine.getWorldTransform();
             const screenW = engine.container?.clientWidth || window.innerWidth;
             const screenH = engine.container?.clientHeight || window.innerHeight;
             
             // Center the world coordinate: T = Center - World * Scale
             const tx = (screenW / 2) - worldX * t.scale;
             const ty = (screenH / 2) - worldY * t.scale;
             
             // @ts-ignore
             if (engine.setTransform) engine.setTransform(tx, ty, t.scale);
        }
    };

    return (
        <div 
            className={`
                group relative 
                w-36 h-36 hover:w-72 hover:h-72
                rounded-full 
                bg-slate-950/80 backdrop-blur-md 
                border border-white/10 hover:border-blue-500/50
                shadow-2xl hover:shadow-blue-900/20
                transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]
                overflow-hidden
                cursor-crosshair
                transform origin-center
            `}
            onPointerDown={handlePointer}
            onPointerMove={handlePointer}
            onPointerUp={handlePointer}
            onPointerLeave={handlePointer}
        >
            <canvas 
                ref={canvasRef}
                width={CONFIG.RESOLUTION}
                height={CONFIG.RESOLUTION}
                className="w-full h-full block"
            />
            
            {/* Glossy Overlay */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/5 via-transparent to-transparent pointer-events-none" />
        </div>
    );
};