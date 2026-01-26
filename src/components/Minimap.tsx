import React, { useRef, useEffect, useState } from 'react';
import { COLORS } from '../utils/constants';
import { Map, ChevronsLeft, ChevronsRight, GripVertical, X } from 'lucide-react';
import { useGraphStore } from '../store/graphStore';

export const Minimap: React.FC = () => {
    const data = useGraphStore(state => state.data);
    const engine = useGraphStore(state => state.engine);
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const animationRef = useRef<number>();
    
    // Draggable minimap position state
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDraggingMinimap, setIsDraggingMinimap] = useState(false);
    const minimapDragStart = useRef({ x: 0, y: 0 });
    const positionStart = useRef({ x: 0, y: 0 });
    
    // Panning the main view from minimap
    const [isPanning, setIsPanning] = useState(false);
    const panStart = useRef({ x: 0, y: 0 });
    const worldStart = useRef({ x: 0, y: 0 });
    
    const transformRef = useRef<{
        scale: number;
        offsetX: number;
        offsetY: number;
        bounds: { minX: number; minY: number; maxX: number; maxY: number };
    }>({ scale: 1, offsetX: 0, offsetY: 0, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } });
    
    useEffect(() => {
        if (window.innerWidth < 768) {
            setIsVisible(false);
        }
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const width = expanded ? 300 : 200;
        const height = expanded ? 200 : 150;
        
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        if (data.nodes.length > 0) {
            data.nodes.forEach(node => {
                minX = Math.min(minX, node.x);
                minY = Math.min(minY, node.y);
                maxX = Math.max(maxX, node.x);
                maxY = Math.max(maxY, node.y);
            });
        } else {
            minX = -100; minY = -100; maxX = 100; maxY = 100;
        }
        
        const padding = 50;
        const contentWidth = maxX - minX + padding * 2;
        const contentHeight = maxY - minY + padding * 2;
        
        const margin = 20;
        const scaleX = (width - margin * 2) / contentWidth;
        const scaleY = (height - margin * 2) / contentHeight;
        const scale = Math.min(scaleX, scaleY);
        
        const offsetX = (width - contentWidth * scale) / 2 - minX * scale + padding * scale;
        const offsetY = (height - contentHeight * scale) / 2 - minY * scale + padding * scale;
        
        transformRef.current = {
            scale,
            offsetX,
            offsetY,
            bounds: { minX, minY, maxX, maxY }
        };
        
        const worldToCanvasX = (worldX: number) => worldX * scale + offsetX;
        const worldToCanvasY = (worldY: number) => worldY * scale + offsetY;
        
        const render = () => {
            ctx.clearRect(0, 0, width, height);
            
            ctx.fillStyle = 'rgba(10, 12, 15, 0.5)';
            ctx.fillRect(0, 0, width, height);
            
            data.nodes.forEach(node => {
                const colorHex = (COLORS as any)[node.type];
                const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;
                
                const cx = worldToCanvasX(node.x);
                const cy = worldToCanvasY(node.y);
                
                if (cx < -5 || cx > width + 5 || cy < -5 || cy > height + 5) return;
                
                ctx.beginPath();
                ctx.arc(cx, cy, expanded ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = colorString;
                ctx.fill();
            });
            
            if (engine && engine.app.renderer) {
                const worldTransform = engine.getWorldTransform();
                const { x: worldX, y: worldY, scale: zoom } = worldTransform;
                
                const viewportWorldX = -worldX / zoom;
                const viewportWorldY = -worldY / zoom;
                
                const screenW = engine.app.screen.width;
                const screenH = engine.app.screen.height;
                
                const viewportWorldWidth = screenW / zoom;
                const viewportWorldHeight = screenH / zoom;
                
                const vpX = worldToCanvasX(viewportWorldX);
                const vpY = worldToCanvasY(viewportWorldY);
                const vpWidth = viewportWorldWidth * scale;
                const vpHeight = viewportWorldHeight * scale;
                
                ctx.strokeStyle = '#38bdba';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(vpX, vpY, vpWidth, vpHeight);
                
                ctx.fillStyle = 'rgba(56, 189, 186, 0.1)';
                ctx.fillRect(vpX, vpY, vpWidth, vpHeight);
            }
            
            animationRef.current = requestAnimationFrame(render);
        };
        
        render();
        
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [data, engine, expanded]);
    
    const handleMinimapMouseDown = (e: React.MouseEvent) => {
        setIsDraggingMinimap(true);
        minimapDragStart.current = { x: e.clientX, y: e.clientY };
        positionStart.current = { ...position };
        
        const handleMouseMove = (e: MouseEvent) => {
            const dx = e.clientX - minimapDragStart.current.x;
            const dy = e.clientY - minimapDragStart.current.y;
            setPosition({
                x: positionStart.current.x + dx,
                y: positionStart.current.y + dy
            });
        };
        
        const handleMouseUp = () => {
            setIsDraggingMinimap(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!engine) return;
        
        setIsPanning(true);
        panStart.current = { x: e.clientX, y: e.clientY };
        
        const worldTransform = engine.getWorldTransform();
        worldStart.current = { x: worldTransform.x, y: worldTransform.y };
        
        const handleMouseMove = (e: MouseEvent) => {
            if (!engine) return;
            const { scale } = transformRef.current;
            const dx = (e.clientX - panStart.current.x) / scale;
            const dy = (e.clientY - panStart.current.y) / scale;
            
            engine.worldContainer.x = worldStart.current.x - dx * engine.currentZoom;
            engine.worldContainer.y = worldStart.current.y - dy * engine.currentZoom;
        };
        
        const handleMouseUp = (e: MouseEvent) => {
            setIsPanning(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            
            const dist = Math.hypot(e.clientX - panStart.current.x, e.clientY - panStart.current.y);
            if (dist < 5) {
                const rect = canvasRef.current!.getBoundingClientRect();
                const canvasX = e.clientX - rect.left;
                const canvasY = e.clientY - rect.top;
                const { scale, offsetX, offsetY } = transformRef.current;
                const worldX = (canvasX - offsetX) / scale;
                const worldY = (canvasY - offsetY) / scale;
                engine.panTo(worldX, worldY);
            }
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="absolute top-4 right-4 md:top-20 md:right-6 z-40 bg-[#0f1217]/95 backdrop-blur-md border border-[#38bdba]/30 rounded-lg p-2 text-[#38bdba] hover:bg-[#38bdba]/10 hover:border-[#38bdba]/50 transition-all shadow-lg active:scale-95"
            >
                <Map size={24} />
            </button>
        );
    }

    return (
        <div 
            ref={containerRef}
            className={`absolute top-4 right-4 md:top-20 md:right-6 z-40 flex flex-col items-end select-none`}
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        >
            <div 
                className={`bg-[#0f1217]/95 backdrop-blur-md border border-white/10 rounded-lg shadow-xl overflow-hidden transition-all duration-300 ${
                    expanded ? 'w-[300px] h-[200px]' : 'w-[200px] h-[150px]'
                }`}
            >
                <div 
                    className="absolute top-0 left-0 right-0 h-6 bg-white/5 hover:bg-white/10 cursor-grab active:cursor-grabbing flex items-center justify-between px-2 border-b border-white/5 transition-colors z-10"
                    onMouseDown={(e) => {
                        e.stopPropagation();
                        handleMinimapMouseDown(e);
                    }}
                >
                    <div className="w-4" />
                    <GripVertical size={12} className="text-white/30" />
                    <button 
                        onClick={(e) => { e.stopPropagation(); setIsVisible(false); }}
                        className="text-white/30 hover:text-white/80 transition-colors"
                    >
                        <X size={12} />
                    </button>
                </div>
                <canvas
                    ref={canvasRef}
                    className="w-full h-full cursor-crosshair"
                    onMouseDown={handleCanvasMouseDown}
                />
            </div>
            
            <button
                onClick={() => setExpanded(!expanded)}
                className="mt-2 flex items-center gap-2 bg-[#0f1217]/95 backdrop-blur-md border border-[#38bdba]/30 rounded-md px-3 py-2 text-[#38bdba] hover:bg-[#38bdba]/10 hover:border-[#38bdba]/50 transition-all active:scale-95 shadow-lg"
            >
                <Map size={14} />
                <span className="text-[10px] uppercase tracking-wider font-semibold">
                    {expanded ? 'Collapse' : 'Expand'}
                </span>
                {expanded ? <ChevronsLeft size={14} /> : <ChevronsRight size={14} />}
            </button>
        </div>
    );
};