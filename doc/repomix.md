# Directory Structure
```
src/
  components/
    GraphCard.tsx
    MiniCard.tsx
    Minimap.tsx
    WorkforceGraph.tsx
    ZoomControls.tsx
  engine/
    GraphEngine.ts
  lib/
    constants.ts
    GraphEngine.ts
    types.ts
    utils-cn.ts
    utils.ts
    WorkforceGraph.tsx
  store/
    graphStore.ts
  utils/
    constants.ts
    helpers.ts
  index.css
  index.ts
  main.tsx
  types.ts
.gitignore
index.html
package.json
postcss.config.js
tailwind.config.js
tsconfig.json
tsconfig.node.json
vite.config.ts
```

# Files

## File: src/components/GraphCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { COLORS } from '../utils/constants';

interface GraphCardProps {
    node: NodeData;
    style?: React.CSSProperties;
    scale?: number;
}

export const GraphCard = React.forwardRef<HTMLDivElement, GraphCardProps>(({ node, style }, ref) => {
    const colorHex = (COLORS as any)[node.type];
    const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[200px] -ml-[100px] -mt-[50px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217]/95 backdrop-blur-md rounded-lg border border-white/10 shadow-xl overflow-hidden">
                {/* Top colored bar */}
                <div
                    className="h-1 w-full"
                    style={{ backgroundColor: colorString }}
                />

                <div className="p-3">
                    <div className="flex justify-between items-start mb-2">
                        <span
                            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                            style={{
                                color: colorString,
                                backgroundColor: `${colorString}20`
                            }}
                        >
                            {node.type}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="text-[8px] text-gray-500 uppercase">{node.status}</span>
                            <div
                                className={`w-2 h-2 rounded-full ${node.status === 'active' ? 'animate-pulse' : ''}`}
                                style={{ backgroundColor: colorString }}
                            />
                        </div>
                    </div>

                    <h3 className="text-white font-semibold text-xs leading-tight mb-2 truncate">
                        {node.name}
                    </h3>

                    <div className="flex gap-3 mb-2 text-[9px] text-gray-400">
                        <div>
                            <span className="text-gray-500">Assignees: </span>
                            <span className="text-white font-medium">{node.assignees}</span>
                        </div>
                        <div>
                            <span className="text-gray-500">P</span>
                            <span className="text-white font-medium">{node.priority}</span>
                        </div>
                        <div>
                            <span className="text-white font-medium">{node.progress}%</span>
                        </div>
                    </div>

                    <div className="relative h-1 w-full bg-gray-800/50 rounded-full overflow-hidden">
                        <div
                            className="absolute top-0 left-0 h-full rounded-full"
                            style={{
                                width: `${node.progress}%`,
                                backgroundColor: colorString
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
});
GraphCard.displayName = 'GraphCard';
```

## File: src/components/MiniCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { COLORS } from '../utils/constants';
import { getTypeIcon } from '../utils/helpers';

interface MiniCardProps {
    node: NodeData;
    style?: React.CSSProperties;
}

export const MiniCard = React.forwardRef<HTMLDivElement, MiniCardProps>(({ node, style }, ref) => {
    const colorHex = (COLORS as any)[node.type];
    const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[140px] -ml-[70px] -mt-[24px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217]/90 backdrop-blur-sm rounded-lg border border-white/10 shadow-lg overflow-hidden">
                {/* Colored left edge */}
                <div 
                    className="absolute left-0 top-0 bottom-0 w-1" 
                    style={{ backgroundColor: colorString }} 
                />
                
                <div className="px-3 py-2 pl-4 flex items-center gap-2">
                    {/* Icon */}
                    <div 
                        className="text-lg leading-none"
                        style={{ color: colorString }}
                    >
                        {getTypeIcon(node.type)}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="text-white text-xs font-medium truncate leading-tight">
                            {node.name}
                        </div>
                        <div 
                            className="text-[9px] font-mono uppercase tracking-wider mt-0.5"
                            style={{ color: colorString }}
                        >
                            {node.type}
                        </div>
                    </div>
                    
                    {/* Status dot */}
                    <div 
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${node.status === 'active' ? 'animate-pulse' : ''}`}
                        style={{ backgroundColor: colorString }}
                    />
                </div>
            </div>
        </div>
    );
});
MiniCard.displayName = 'MiniCard';
```

## File: src/components/Minimap.tsx
```typescript
import React, { useRef, useEffect, useState } from 'react';
import { GraphData } from '../types';
import { COLORS } from '../utils/constants';
import { Map, ChevronsLeft, ChevronsRight, GripVertical } from 'lucide-react';
import { GraphEngine } from '../engine/GraphEngine';

interface MinimapProps {
    data: GraphData;
    engineRef: React.RefObject<GraphEngine | null>;
}

export const Minimap: React.FC<MinimapProps> = ({ data, engineRef }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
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
    
    // Keep track of the transformation parameters for coordinate mapping
    const transformRef = useRef<{
        scale: number;
        offsetX: number;
        offsetY: number;
        bounds: { minX: number; minY: number; maxX: number; maxY: number };
    }>({ scale: 1, offsetX: 0, offsetY: 0, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } });
    
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Set canvas dimensions based on expanded state
        const width = expanded ? 300 : 200;
        const height = expanded ? 200 : 150;
        
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        // Calculate bounding box of all nodes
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
        
        // Add padding
        const padding = 50;
        const contentWidth = maxX - minX + padding * 2;
        const contentHeight = maxY - minY + padding * 2;
        
        // Calculate scale to fit content in canvas with some margin
        const margin = 20;
        const scaleX = (width - margin * 2) / contentWidth;
        const scaleY = (height - margin * 2) / contentHeight;
        const scale = Math.min(scaleX, scaleY);
        
        // Calculate offset to center content
        const offsetX = (width - contentWidth * scale) / 2 - minX * scale + padding * scale;
        const offsetY = (height - contentHeight * scale) / 2 - minY * scale + padding * scale;
        
        // Store transform for pan handler
        transformRef.current = {
            scale,
            offsetX,
            offsetY,
            bounds: { minX, minY, maxX, maxY }
        };
        
        // Coordinate conversion functions
        const worldToCanvasX = (worldX: number) => worldX * scale + offsetX;
        const worldToCanvasY = (worldY: number) => worldY * scale + offsetY;
        
        const render = () => {
            ctx.clearRect(0, 0, width, height);
            
            // Draw background
            ctx.fillStyle = 'rgba(10, 12, 15, 0.5)';
            ctx.fillRect(0, 0, width, height);
            
            // Draw nodes as dots
            data.nodes.forEach(node => {
                const colorHex = (COLORS as any)[node.type];
                const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;
                
                const cx = worldToCanvasX(node.x);
                const cy = worldToCanvasY(node.y);
                
                // Skip if outside canvas bounds
                if (cx < -5 || cx > width + 5 || cy < -5 || cy > height + 5) return;
                
                ctx.beginPath();
                ctx.arc(cx, cy, expanded ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = colorString;
                ctx.fill();
            });
            
            // Draw viewport rectangle
            const engine = engineRef.current;
            if (engine && engine.app.renderer) {
                const worldTransform = engine.getWorldTransform();
                const { x: worldX, y: worldY, scale: zoom } = worldTransform;
                
                // Calculate viewport in world coordinates
                const viewportWorldX = -worldX / zoom;
                const viewportWorldY = -worldY / zoom;
                
                // Get screen dimensions from PIXI app
                const screenW = engine.app.screen.width;
                const screenH = engine.app.screen.height;
                
                const viewportWorldWidth = screenW / zoom;
                const viewportWorldHeight = screenH / zoom;
                
                // Convert to canvas coordinates
                const vpX = worldToCanvasX(viewportWorldX);
                const vpY = worldToCanvasY(viewportWorldY);
                const vpWidth = viewportWorldWidth * scale;
                const vpHeight = viewportWorldHeight * scale;
                
                // Draw viewport rectangle
                ctx.strokeStyle = '#38bdba';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(vpX, vpY, vpWidth, vpHeight);
                
                // Fill with semi-transparent overlay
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
    }, [data, engineRef, expanded]);
    
    // Handler for dragging the minimap itself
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
    
    // Handler for panning the main view via minimap
    const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!engineRef.current) return;
        
        setIsPanning(true);
        panStart.current = { x: e.clientX, y: e.clientY };
        
        // Store current world transform
        const worldTransform = engineRef.current.getWorldTransform();
        worldStart.current = { x: worldTransform.x, y: worldTransform.y };
        
        const handleMouseMove = (e: MouseEvent) => {
            if (!engineRef.current) return;
            
            const { scale } = transformRef.current;
            
            // Calculate delta in minimap coordinates and convert to world delta
            const dx = (e.clientX - panStart.current.x) / scale;
            const dy = (e.clientY - panStart.current.y) / scale;
            
            // Apply to world container (inverted because we're moving the viewport)
            engineRef.current.worldContainer.x = worldStart.current.x - dx * engineRef.current.currentZoom;
            engineRef.current.worldContainer.y = worldStart.current.y - dy * engineRef.current.currentZoom;
        };
        
        const handleMouseUp = (e: MouseEvent) => {
            setIsPanning(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            
            // If it was just a click (minimal movement), pan to center on click
            const dist = Math.hypot(e.clientX - panStart.current.x, e.clientY - panStart.current.y);
            if (dist < 5) {
                const rect = canvasRef.current!.getBoundingClientRect();
                const canvasX = e.clientX - rect.left;
                const canvasY = e.clientY - rect.top;
                
                const { scale, offsetX, offsetY } = transformRef.current;
                
                // Convert canvas coordinates to world coordinates
                const worldX = (canvasX - offsetX) / scale;
                const worldY = (canvasY - offsetY) / scale;
                
                // Pan the engine to the clicked location
                engineRef.current.panTo(worldX, worldY);
            }
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    return (
        <div 
            ref={containerRef}
            className={`absolute top-20 right-6 z-40 flex flex-col items-end select-none`}
            style={{
                transform: `translate(${position.x}px, ${position.y}px)`,
            }}
        >
            <div 
                className={`bg-[#0f1217]/95 backdrop-blur-md border border-white/10 rounded-lg shadow-xl overflow-hidden transition-all duration-300 ${
                    expanded ? 'w-[300px] h-[200px]' : 'w-[200px] h-[150px]'
                }`}
            >
                {/* Drag handle header */}
                <div 
                    className="absolute top-0 left-0 right-0 h-6 bg-white/5 hover:bg-white/10 cursor-grab active:cursor-grabbing flex items-center justify-center border-b border-white/5 transition-colors z-10"
                    onMouseDown={(e) => {
                        e.stopPropagation();
                        handleMinimapMouseDown(e);
                    }}
                >
                    <GripVertical size={12} className="text-white/30" />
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
                aria-label={expanded ? 'Collapse minimap' : 'Expand minimap'}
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
```

## File: src/components/WorkforceGraph.tsx
```typescript
import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { GraphEngine } from '../engine/GraphEngine';
import { ZoomControls } from './ZoomControls';
import { GraphData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { Minimap } from './Minimap';

export interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export interface WorkforceGraphRef {
    engine: GraphEngine | null;
}

export const WorkforceGraph = forwardRef<WorkforceGraphRef, WorkforceGraphProps>(({ data, className, showUI = true }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);

    const overlayRef = useRef<HTMLDivElement>(null);
    const miniOverlayRef = useRef<HTMLDivElement>(null);
    const fullOverlayRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());
    
    // Track state with refs to avoid re-renders
    const lastDetailLevelRef = useRef(2);
    const lastSelectedNodeRef = useRef<string | number | null>(null);

    useImperativeHandle(ref, () => ({
        get engine() {
            return engineRef.current;
        }
    }));

    useEffect(() => {
        if (!containerRef.current) return;
        
        const engine = new GraphEngine(containerRef.current);
        engine.init(data);
        engineRef.current = engine;

        engine.onTick = () => {
            if (!overlayRef.current) return;

            const level = engine.getCurrentZoomLevelDef();
            const detail = level.detail;
            
            // Track detail level changes (no React state needed)
            lastDetailLevelRef.current = detail;
            
            // Show/hide overlay layers based on detail level
            const showMini = detail === 4;
            const showFull = detail === 5;
            const showOverlay = showMini || showFull;
            
            overlayRef.current.style.opacity = showOverlay ? '1' : '0';
            overlayRef.current.style.pointerEvents = 'none';
            
            if (miniOverlayRef.current) {
                miniOverlayRef.current.style.display = showMini ? 'block' : 'none';
            }
            if (fullOverlayRef.current) {
                fullOverlayRef.current.style.display = showFull ? 'block' : 'none';
            }

            // Sync camera transform
            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            // Get current selection state
            const selectedNodeData = engine.selectedNode ? (engine.selectedNode as any).nodeData : null;
            const currentSelectedId = selectedNodeData?.id ?? null;
            const hasSelection = currentSelectedId !== null;
            
            // Check if selection changed
            const selectionChanged = currentSelectedId !== lastSelectedNodeRef.current;
            if (selectionChanged) {
                lastSelectedNodeRef.current = currentSelectedId;
            }
            
            // Sync node positions AND focus state via direct DOM manipulation
            data.nodes.forEach(node => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs) {
                    const transform = `translate(${node.x}px, ${node.y}px)`;
                    
                    // Update focus opacity only when selection changes (not every frame)
                    if (selectionChanged) {
                        const isFocused = !hasSelection || engine.isNodeFocusedById(node.id);
                        const opacity = isFocused ? '1' : '0.15';
                        if (refs.mini) refs.mini.style.opacity = opacity;
                        if (refs.full) refs.full.style.opacity = opacity;
                    }
                    
                    if (refs.mini) refs.mini.style.transform = transform;
                    if (refs.full) refs.full.style.transform = transform;
                }
            });
        };
        
        // Show initial hint
        const hint = document.getElementById('focus-hint');
        if (hint) {
            hint.style.opacity = '1';
            setTimeout(() => { if(hint) hint.style.opacity = '0'; }, 3000);
        }

        return () => {
            engine.onTick = null;
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    // Update data when it changes
    useEffect(() => {
        if (engineRef.current) {
            engineRef.current.setData(data);
        }
    }, [data]);

    const handleZoomIn = () => engineRef.current?.setZoom(engineRef.current.currentZoom * 1.5);
    const handleZoomOut = () => engineRef.current?.setZoom(engineRef.current.currentZoom * 0.7);
    const handleFit = () => engineRef.current?.setZoom(0.5);

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />

            {/* HTML Overlay Layer - syncs with PIXI camera */}
            <div
                ref={overlayRef}
                className="absolute top-0 left-0 w-full h-full pointer-events-none origin-top-left will-change-transform opacity-0 transition-opacity duration-200"
            >
                {/* Mini Cards Layer (detail level 4) */}
                <div ref={miniOverlayRef} style={{ display: 'none' }}>
                    {data.nodes.map(node => (
                        <MiniCard
                            key={`mini-${node.id}`}
                            node={node}
                            ref={(el) => {
                                const existing = nodeRefsMap.current.get(node.id) || { mini: null, full: null };
                                existing.mini = el;
                                nodeRefsMap.current.set(node.id, existing);
                            }}
                            style={{
                                transform: `translate(${node.x}px, ${node.y}px)`
                            }}
                        />
                    ))}
                </div>
                
                {/* Full Cards Layer (detail level 5) */}
                <div ref={fullOverlayRef} style={{ display: 'none' }}>
                    {data.nodes.map(node => (
                        <GraphCard
                            key={`full-${node.id}`}
                            node={node}
                            ref={(el) => {
                                const existing = nodeRefsMap.current.get(node.id) || { mini: null, full: null };
                                existing.full = el;
                                nodeRefsMap.current.set(node.id, existing);
                            }}
                            style={{
                                transform: `translate(${node.x}px, ${node.y}px)`
                            }}
                        />
                    ))}
                </div>
            </div>

            {showUI && <ZoomControls onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onFit={handleFit} />}
            <Minimap data={data} engineRef={engineRef as any} />
        </div>
    );
});
```

## File: src/components/ZoomControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';

interface ZoomControlsProps {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFit: () => void;
}

export const ZoomControls: React.FC<ZoomControlsProps> = ({ onZoomIn, onZoomOut, onFit }) => {
    const { currentLevelDef } = useGraphStore();

    return (
        <>
            <div className="fixed bottom-6 left-6 bg-graph-panel border border-graph-teal/30 rounded-lg p-3 text-graph-teal text-[11px] tracking-wider uppercase backdrop-blur-sm z-50 select-none shadow-lg">
                <div className="text-sm font-bold text-graph-text mb-1">{currentLevelDef.name}</div>
                <div className="text-[10px] text-graph-muted">Detail Level</div>
            </div>

            <div className="fixed right-6 top-1/2 -translate-y-1/2 bg-graph-panel border border-graph-teal/20 rounded-lg p-2 z-50 backdrop-blur-sm flex flex-col gap-1 shadow-lg">
                <button 
                    onClick={onZoomIn}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                >
                    +
                </button>
                <button 
                    onClick={onZoomOut}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                >
                    −
                </button>
                <button 
                    onClick={onFit}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                >
                    ◎
                </button>
            </div>
            
            <div id="focus-hint" className="fixed top-6 left-1/2 -translate-x-1/2 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none">
                Scroll to zoom • Drag to pan • Click node to focus
            </div>
        </>
    );
};
```

## File: src/engine/GraphEngine.ts
```typescript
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
```

## File: src/lib/constants.ts
```typescript
export const COLORS = {
    bg: 0x0a0c0f,
    bgLight: 0x0f1217,
    
    // Node type colors (high contrast, distinct)
    project: 0x38bdba,    // Teal - Primary
    task: 0xf59e42,       // Amber - Action items
    person: 0xa78bfa,     // Purple - People
    milestone: 0x34d399,  // Green - Success
    blocker: 0xef4444,    // Red - Attention
    
    // UI colors
    edge: 0x2a3441,
    edgeActive: 0x38bdba,
    text: 0xe8f4f3,
    textMuted: 0x6b7280,
    
    // Heat map gradient
    heatLow: 0x1e3a5f,
    heatMid: 0x38bdba,
    heatHigh: 0xf59e42
} as const;

export interface ZoomLevel {
    min: number;
    max: number;
    name: string;
    detail: number;
}

export const ZOOM_LEVELS: Record<string, ZoomLevel> = {
    HEAT: { min: 0.1, max: 0.25, name: 'HEAT MAP', detail: 1 },
    DOTS: { min: 0.25, max: 0.5, name: 'CLUSTERS', detail: 2 },
    BADGES: { min: 0.5, max: 1.0, name: 'BADGES', detail: 3 },
    CARDS_MINI: { min: 1.0, max: 2.0, name: 'MINI CARDS', detail: 4 },
    CARDS_FULL: { min: 2.0, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};
```

## File: src/lib/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { COLORS, ZOOM_LEVELS } from './constants';
import { GraphData, GraphOptions } from './types';
import { lerpColor, getTypeIcon, truncate } from './utils';

export class GraphEngine {
    private app: PIXI.Application;
    private container: HTMLElement;
    private worldContainer: PIXI.Container;
    private edgesContainer: PIXI.Container;
    private nodesContainer: PIXI.Container;
    private edgesGraphics: PIXI.Graphics;
    
    private data: GraphData = { nodes: [], edges: [] };
    private nodeSprites: PIXI.Container[] = [];
    private options: GraphOptions;
    
    public currentZoom = 0.5;
    private targetZoom = 0.5;
    private isDragging = false;
    private dragStart = { x: 0, y: 0 };
    private worldStart = { x: 0, y: 0 };
    
    private hoveredNode: PIXI.Container | null = null;
    private selectedNode: PIXI.Container | null = null;

    constructor(container: HTMLElement, options: GraphOptions = {}) {
        this.container = container;
        this.options = options;
        
        this.app = new PIXI.Application();
        this.worldContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.edgesGraphics = new PIXI.Graphics();
    }

    async init() {
        await this.app.init({
            background: COLORS.bg,
            resizeTo: this.container,
            antialias: true,
            resolution: window.devicePixelRatio || 1,
            autoDensity: true
        });

        this.container.appendChild(this.app.canvas);

        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.app.stage.addChild(this.worldContainer);
        
        this.edgesContainer.addChild(this.edgesGraphics);

        // Center the world
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        
        this.setupInteractions();
        this.startLoop();
        
        // Initial zoom set
        this.setZoom(0.5);
    }

    setData(data: GraphData) {
        this.data = data;
        this.renderNodes();
        this.drawEdges(); // Initial draw
    }

    private renderNodes() {
        // Clear existing nodes
        this.nodesContainer.removeChildren();
        this.nodeSprites = [];

        this.data.nodes.forEach((node, index) => {
            const container = new PIXI.Container();
            container.x = node.x;
            container.y = node.y;
            container.eventMode = 'static';
            container.cursor = 'pointer';
            
            // Store reference
            (container as any).nodeData = node;
            (container as any).nodeIndex = index;

            // --- Construct Visual Levels ---

            // Level 1: Heat dot
            const heatDot = new PIXI.Graphics();
            const heatColor = lerpColor(COLORS.heatLow, COLORS.heatHigh, node.heat);
            heatDot.circle(0, 0, 8);
            heatDot.fill({ color: heatColor, alpha: 0.8 });
            heatDot.label = 'heatDot';
            heatDot.name = 'heatDot';
            container.addChild(heatDot);

            // Level 2: Glow dot
            const glowDot = new PIXI.Graphics();
            glowDot.circle(0, 0, 16);
            glowDot.fill({ color: COLORS[node.type as keyof typeof COLORS], alpha: 0.6 });
            glowDot.circle(0, 0, 12);
            glowDot.fill({ color: COLORS[node.type as keyof typeof COLORS], alpha: 0.9 });
            glowDot.label = 'glowDot';
            glowDot.name = 'glowDot';
            glowDot.visible = false;
            container.addChild(glowDot);

            // Level 3: Badge
            const badge = new PIXI.Container();
            const badgeBg = new PIXI.Graphics();
            badgeBg.roundRect(-20, -20, 40, 40, 8);
            badgeBg.fill({ color: COLORS.bgLight });
            badgeBg.stroke({ color: COLORS[node.type as keyof typeof COLORS], width: 2 });
            badge.addChild(badgeBg);
            
            const badgeIcon = new PIXI.Text({
                text: getTypeIcon(node.type),
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 18,
                    fill: COLORS[node.type as keyof typeof COLORS]
                }
            });
            badgeIcon.anchor.set(0.5);
            badge.addChild(badgeIcon);
            badge.label = 'badge';
            badge.name = 'badge';
            badge.visible = false;
            container.addChild(badge);

            // Level 4: Mini Card
            const miniCard = new PIXI.Container();
            const miniCardBg = new PIXI.Graphics();
            miniCardBg.roundRect(-60, -30, 120, 60, 8);
            miniCardBg.fill({ color: COLORS.bgLight });
            miniCardBg.stroke({ color: COLORS[node.type as keyof typeof COLORS], width: 2 });
            miniCard.addChild(miniCardBg);

            const miniTitle = new PIXI.Text({
                text: truncate(node.name, 12),
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 11,
                    fill: COLORS.text,
                    fontWeight: '600'
                }
            });
            miniTitle.anchor.set(0.5, 0.5);
            miniTitle.y = -8;
            miniCard.addChild(miniTitle);

            const miniType = new PIXI.Text({
                text: node.type.toUpperCase(),
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 8,
                    fill: COLORS[node.type as keyof typeof COLORS],
                    letterSpacing: 1
                }
            });
            miniType.anchor.set(0.5, 0.5);
            miniType.y = 8;
            miniCard.addChild(miniType);
            
            miniCard.label = 'miniCard';
            miniCard.name = 'miniCard';
            miniCard.visible = false;
            container.addChild(miniCard);

            // Level 5: Full Card
            const fullCard = new PIXI.Container();
            const fullCardBg = new PIXI.Graphics();
            fullCardBg.roundRect(-90, -55, 180, 110, 10);
            fullCardBg.fill({ color: COLORS.bgLight });
            fullCardBg.stroke({ color: COLORS[node.type as keyof typeof COLORS], width: 2 });
            
            // Status indicator bar
            fullCardBg.roundRect(-90, -55, 180, 6, 3);
            fullCardBg.fill({ color: COLORS[node.type as keyof typeof COLORS] });
            fullCard.addChild(fullCardBg);

            const fullTitle = new PIXI.Text({
                text: node.name,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 13,
                    fill: COLORS.text,
                    fontWeight: '600'
                }
            });
            fullTitle.anchor.set(0.5, 0);
            fullTitle.y = -40;
            fullCard.addChild(fullTitle);

            const fullType = new PIXI.Text({
                text: `${node.type.toUpperCase()} • ${node.status.toUpperCase()}`,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 9,
                    fill: COLORS[node.type as keyof typeof COLORS],
                    letterSpacing: 1
                }
            });
            fullType.anchor.set(0.5, 0);
            fullType.y = -20;
            fullCard.addChild(fullType);

            // Progress bar
            const progressBg = new PIXI.Graphics();
            progressBg.roundRect(-70, 5, 140, 8, 4);
            progressBg.fill({ color: 0x1a1f26 });
            progressBg.roundRect(-70, 5, 140 * (node.progress / 100), 8, 4);
            progressBg.fill({ color: COLORS[node.type as keyof typeof COLORS], alpha: 0.7 });
            fullCard.addChild(progressBg);

            const progressText = new PIXI.Text({
                text: `${node.progress}% complete`,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 9,
                    fill: COLORS.textMuted
                }
            });
            progressText.anchor.set(0.5, 0);
            progressText.y = 20;
            fullCard.addChild(progressText);

            const metaText = new PIXI.Text({
                text: `P${node.priority} • ${node.assignees} assignee${node.assignees > 1 ? 's' : ''}`,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 9,
                    fill: COLORS.textMuted
                }
            });
            metaText.anchor.set(0.5, 0);
            metaText.y = 35;
            fullCard.addChild(metaText);

            fullCard.label = 'fullCard';
            fullCard.name = 'fullCard';
            fullCard.visible = false;
            container.addChild(fullCard);

            // Selection ring
            const selectionRing = new PIXI.Graphics();
            selectionRing.circle(0, 0, 100);
            selectionRing.stroke({ color: COLORS.project, width: 3, alpha: 0.5 });
            selectionRing.label = 'selectionRing';
            selectionRing.name = 'selectionRing';
            selectionRing.visible = false;
            container.addChildAt(selectionRing, 0);

            // Interactions
            container.on('pointerover', () => {
                this.hoveredNode = container;
                this.options.onNodeHover?.(node);
            });
            
            container.on('pointerout', () => {
                if (this.hoveredNode === container) {
                    this.hoveredNode = null;
                    this.options.onNodeHover?.(null);
                }
            });
            
            container.on('pointertap', () => {
                if (this.selectedNode === container) {
                    this.selectedNode = null;
                    this.options.onNodeSelect?.(null);
                } else {
                    this.selectedNode = container;
                    this.options.onNodeSelect?.(node);
                    this.panTo(node.x, node.y);
                }
            });

            this.nodesContainer.addChild(container);
            this.nodeSprites.push(container);
        });
        
        this.updateDetailLevel();
    }

    private setupInteractions() {
        const canvas = this.app.canvas;
        
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.setZoom(this.currentZoom * delta, e.clientX, e.clientY);
        }, { passive: false });
        
        canvas.addEventListener('pointerdown', (e) => {
            this.isDragging = true;
            this.dragStart = { x: e.clientX, y: e.clientY };
            this.worldStart = { x: this.worldContainer.x, y: this.worldContainer.y };
            canvas.style.cursor = 'grabbing';
        });
        
        const onMove = (e: PointerEvent) => {
            if (this.isDragging) {
                this.worldContainer.x = this.worldStart.x + (e.clientX - this.dragStart.x);
                this.worldContainer.y = this.worldStart.y + (e.clientY - this.dragStart.y);
            }
        };
        
        const onUp = () => {
            this.isDragging = false;
            canvas.style.cursor = 'grab';
        };

        canvas.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);

        canvas.style.cursor = 'grab';
    }

    private getCurrentZoomLevel() {
        for (const [, level] of Object.entries(ZOOM_LEVELS)) {
            if (this.currentZoom >= level.min && this.currentZoom < level.max) {
                return level;
            }
        }
        return ZOOM_LEVELS.CARDS_FULL;
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        const oldZoom = this.currentZoom;
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        
        const worldX = (centerX - this.worldContainer.x) / oldZoom;
        const worldY = (centerY - this.worldContainer.y) / oldZoom;
        
        this.currentZoom = this.targetZoom;
        this.worldContainer.scale.set(this.currentZoom);
        
        this.worldContainer.x = centerX - worldX * this.currentZoom;
        this.worldContainer.y = centerY - worldY * this.currentZoom;
        
        const level = this.getCurrentZoomLevel();
        this.options.onZoomChange?.(this.currentZoom, level.name);
        this.updateDetailLevel();
    }

    panTo(x: number, y: number) {
        const targetX = this.app.screen.width / 2 - x * this.currentZoom;
        const targetY = this.app.screen.height / 2 - y * this.currentZoom;
        
        const animate = () => {
            if (!this.app || !this.app.renderer) return;
            
            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.1;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.1;
            
            if (Math.abs(targetX - this.worldContainer.x) > 1 || Math.abs(targetY - this.worldContainer.y) > 1) {
                requestAnimationFrame(animate);
            }
        };
        animate();
    }

    resetZoom() {
        this.setZoom(0.5);
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
    }

    private updateDetailLevel() {
        const level = this.getCurrentZoomLevel();
        const detail = level.detail;
        
        this.nodeSprites.forEach(sprite => {
            const heatDot = sprite.getChildByName('heatDot')!;
            const glowDot = sprite.getChildByName('glowDot')!;
            const badge = sprite.getChildByName('badge')!;
            const miniCard = sprite.getChildByName('miniCard')!;
            const fullCard = sprite.getChildByName('fullCard')!;
            const selectionRing = sprite.getChildByName('selectionRing') as PIXI.Graphics;
            
            // Toggle visibility
            heatDot.visible = detail === 1;
            glowDot.visible = detail === 2;
            badge.visible = detail === 3;
            miniCard.visible = detail === 4;
            fullCard.visible = detail === 5;
            
            // Selection ring logic
            if (sprite === this.selectedNode || sprite === this.hoveredNode) {
                selectionRing.visible = true;
                const ringSize = detail <= 2 ? 25 : detail === 3 ? 35 : detail === 4 ? 75 : 110;
                selectionRing.clear();
                selectionRing.circle(0, 0, ringSize);
                selectionRing.stroke({ 
                    color: sprite === this.selectedNode ? COLORS.project : COLORS.textMuted, 
                    width: 2, 
                    alpha: 0.6 
                });
            } else {
                selectionRing.visible = false;
            }
        });
    }

    private drawEdges() {
        this.edgesGraphics.clear();
        const level = this.getCurrentZoomLevel();
        
        this.data.edges.forEach(edge => {
            const source = this.data.nodes[edge.source];
            const target = this.data.nodes[edge.target];
            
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

    private startLoop() {
        this.app.ticker.add(() => {
            this.applyPhysics();
            this.drawEdges();
            this.updateDetailLevel();
        });
    }

    private applyPhysics() {
        const time = Date.now() * 0.001;
        this.data.nodes.forEach((node, i) => {
            // Subtle floating animation
            const offset = i * 0.5;
            node.x += Math.sin(time + offset) * 0.02;
            node.y += Math.cos(time * 0.7 + offset) * 0.02;
            
            if (this.nodeSprites[i]) {
                this.nodeSprites[i].x = node.x;
                this.nodeSprites[i].y = node.y;
            }
        });
    }

    public destroy() {
        this.app.destroy({ removeView: true });
    }
}
```

## File: src/lib/types.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface GraphNode {
    id: number | string;
    x: number;
    y: number;
    type: NodeType;
    status: NodeStatus;
    name: string;
    priority: number;
    progress: number;
    assignees: number;
    heat: number;
    // Physics state
    vx?: number;
    vy?: number;
}

export interface GraphEdge {
    source: number; // Index in the nodes array
    target: number; // Index in the nodes array
    strength: number;
}

export interface GraphData {
    nodes: GraphNode[];
    edges: GraphEdge[];
}

export interface GraphOptions {
    onZoomChange?: (zoom: number, levelName: string) => void;
    onNodeSelect?: (node: GraphNode | null) => void;
    onNodeHover?: (node: GraphNode | null) => void;
}
```

## File: src/lib/utils-cn.ts
```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## File: src/lib/utils.ts
```typescript
export function lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}

export function truncate(str: string, len: number): string {
    return str.length > len ? str.slice(0, len) + '…' : str;
}

export function getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
        project: '◆',
        task: '▣',
        person: '●',
        milestone: '★',
        blocker: '⚠'
    };
    return icons[type] || '●';
}
```

## File: src/lib/WorkforceGraph.tsx
```typescript
import { useEffect, useRef, useState } from 'react';
import { GraphEngine } from './GraphEngine';
import { GraphData, GraphNode } from './types';
import { Plus, Minus, Scan } from 'lucide-react';
import { cn } from './utils-cn';

interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    onNodeSelect?: (node: GraphNode | null) => void;
}

export function WorkforceGraph({ data, className, onNodeSelect }: WorkforceGraphProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);
    
    // UI State
    const [zoomLevelName, setZoomLevelName] = useState('CLUSTERS');
    const [focusHintVisible, setFocusHintVisible] = useState(false);
    
    useEffect(() => {
        if (!containerRef.current) return;

        const engine = new GraphEngine(containerRef.current, {
            onZoomChange: (_zoom, name) => {
                setZoomLevelName(name);
            },
            onNodeHover: (node) => {
                setFocusHintVisible(!!node);
            },
            onNodeSelect: (node) => {
                onNodeSelect?.(node);
            }
        });

        engine.init().then(() => {
            engine.setData(data);
        });

        engineRef.current = engine;

        // Show hint on mount
        setFocusHintVisible(true);
        const timer = setTimeout(() => setFocusHintVisible(false), 3000);

        return () => {
            clearTimeout(timer);
            engine.destroy();
        };
    }, []);

    // Update data if it changes
    useEffect(() => {
        if (engineRef.current) {
            engineRef.current.setData(data);
        }
    }, [data]);

    // Handlers
    const handleZoomIn = () => engineRef.current?.setZoom(engineRef.current.currentZoom * 1.5);
    const handleZoomOut = () => engineRef.current?.setZoom(engineRef.current.currentZoom * 0.7);
    const handleFit = () => engineRef.current?.resetZoom();

    return (
        <div className={cn("relative w-full h-full bg-[#0a0c0f] font-mono", className)}>
            {/* Canvas Container */}
            <div ref={containerRef} className="absolute inset-0 w-full h-full block" />

            {/* Zoom Indicator */}
            <div className="fixed bottom-6 left-6 bg-[#0f1217]/90 border border-[#38bdba]/30 rounded-lg p-3 md:p-4 backdrop-blur-md z-10 select-none">
                <div className="text-[#6b7280] text-[10px] uppercase tracking-wider mb-1">Detail Level</div>
                <div className="text-[#e8f4f3] text-lg font-semibold">{zoomLevelName}</div>
            </div>

            {/* Zoom Controls */}
            <div className="fixed right-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 bg-[#0f1217]/90 border border-[#38bdba]/20 rounded-lg p-2 backdrop-blur-md z-10">
                <button 
                    onClick={handleZoomIn}
                    className="w-9 h-9 flex items-center justify-center rounded-md bg-[#38bdba]/10 border border-[#38bdba]/30 text-[#38bdba] hover:bg-[#38bdba]/20 hover:border-[#38bdba] transition-all active:scale-95"
                    aria-label="Zoom In"
                >
                    <Plus size={20} />
                </button>
                <button 
                    onClick={handleZoomOut}
                    className="w-9 h-9 flex items-center justify-center rounded-md bg-[#38bdba]/10 border border-[#38bdba]/30 text-[#38bdba] hover:bg-[#38bdba]/20 hover:border-[#38bdba] transition-all active:scale-95"
                    aria-label="Zoom Out"
                >
                    <Minus size={20} />
                </button>
                <button 
                    onClick={handleFit}
                    className="w-9 h-9 flex items-center justify-center rounded-md bg-[#38bdba]/10 border border-[#38bdba]/30 text-[#38bdba] hover:bg-[#38bdba]/20 hover:border-[#38bdba] transition-all active:scale-95"
                    aria-label="Fit to Screen"
                >
                    <Scan size={20} />
                </button>
            </div>

            {/* Focus Hint */}
            <div 
                className={cn(
                    "fixed top-6 left-1/2 -translate-x-1/2 bg-[#0f1217]/90 border border-[#f59e42]/30 rounded-lg px-5 py-2.5 backdrop-blur-md z-10 pointer-events-none transition-opacity duration-300",
                    focusHintVisible ? "opacity-100" : "opacity-0"
                )}
            >
                <div className="text-[#f59e42] text-[11px] tracking-wide uppercase">
                    Scroll to zoom • Drag to pan • Click node to focus
                </div>
            </div>
        </div>
    );
}
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { ZOOM_LEVELS } from '../utils/constants';
import { ZoomLevelDef } from '../types';

interface GraphState {
  zoomLevel: number;
  currentLevelDef: ZoomLevelDef;
  selectedNodeId: string | number | null;
  hoveredNodeId: string | number | null;
  
  setZoomLevel: (level: number) => void;
  setSelectedNode: (id: string | number | null) => void;
  setHoveredNode: (id: string | number | null) => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  zoomLevel: 0.5,
  currentLevelDef: ZOOM_LEVELS.BADGES,
  selectedNodeId: null,
  hoveredNodeId: null,

  setZoomLevel: (level) => {
    let currentDef = ZOOM_LEVELS.CARDS_FULL;
    for (const def of Object.values(ZOOM_LEVELS)) {
        if (level >= def.min && level < def.max) {
            currentDef = def;
            break;
        }
    }
    set({ zoomLevel: level, currentLevelDef: currentDef });
  },
  
  setSelectedNode: (id) => set({ selectedNodeId: id }),
  setHoveredNode: (id) => set({ hoveredNodeId: id }),
}));
```

## File: src/utils/constants.ts
```typescript
export const COLORS = {
  bg: 0x0a0c0f,
  bgLight: 0x0f1217,
  
  // Node type colors
  project: 0x38bdba,    // Teal
  task: 0xf59e42,       // Amber
  person: 0xa78bfa,     // Purple
  milestone: 0x34d399,  // Green
  blocker: 0xef4444,    // Red
  
  // UI colors
  edge: 0x2a3441,
  edgeActive: 0x38bdba,
  text: 0xe8f4f3,
  textMuted: 0x6b7280,
  
  // Heat map gradient
  heatLow: 0x1e3a5f,
  heatMid: 0x38bdba,
  heatHigh: 0xf59e42
};

export const ZOOM_LEVELS: Record<string, import('../types').ZoomLevelDef> = {
  HEAT: { min: 0.1, max: 0.25, name: 'HEAT MAP', detail: 1 },
  DOTS: { min: 0.25, max: 0.5, name: 'CLUSTERS', detail: 2 },
  BADGES: { min: 0.5, max: 1.0, name: 'BADGES', detail: 3 },
  CARDS_MINI: { min: 1.0, max: 2.0, name: 'MINI CARDS', detail: 4 },
  CARDS_FULL: { min: 2.0, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};
```

## File: src/utils/helpers.ts
```typescript
export function getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
        project: '◆',
        task: '▣',
        person: '●',
        milestone: '★',
        blocker: '⚠'
    };
    return icons[type] || '●';
}

export function truncate(str: string, len: number): string {
    return str.length > len ? str.slice(0, len) + '…' : str;
}

export function lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}
```

## File: src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background-color: #0a0c0f;
}

canvas {
  display: block;
}
```

## File: src/index.ts
```typescript
export { WorkforceGraph } from './components/WorkforceGraph';
export { ZoomControls } from './components/ZoomControls';
export { GraphCard } from './components/GraphCard';
export { MiniCard } from './components/MiniCard';
export { Minimap } from './components/Minimap';
export { useGraphStore } from './store/graphStore';
export * from './types';
```

## File: src/main.tsx
```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { WorkforceGraph } from './components/WorkforceGraph';
import './index.css';
import { GraphData, NodeData, EdgeData } from './types';

// Mock Data Generator (moved from original script for testing)
const generateGraphData = (): GraphData => {
    const nodes: NodeData[] = [];
    const edges: EdgeData[] = [];
    const types = ['project', 'task', 'person', 'milestone', 'blocker'] as const;
    const statuses = ['active', 'pending', 'completed', 'blocked'] as const;
    const names = [
        'API Integration', 'UI Redesign', 'Database Migration', 'Auth System',
        'Sarah Chen', 'Mike Ross', 'Alex Kim', 'Jordan Lee', 'Casey Brown',
        'Sprint Review', 'Launch v2.0', 'Q4 Goals', 'Security Audit',
        'Performance Fix', 'Bug Triage', 'Code Review', 'Deploy Pipeline'
    ];
    
    const clusterCenters = [
        { x: 0, y: 0 },
        { x: 800, y: -400 },
        { x: -600, y: 400 },
        { x: 400, y: 600 },
        { x: -800, y: -300 }
    ];
    
    for (let i = 0; i < 60; i++) {
        const cluster = clusterCenters[Math.floor(Math.random() * clusterCenters.length)];
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 300 + 50;
        
        nodes.push({
            id: i,
            x: cluster.x + Math.cos(angle) * dist,
            y: cluster.y + Math.sin(angle) * dist,
            type: types[Math.floor(Math.random() * types.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            name: names[Math.floor(Math.random() * names.length)],
            priority: Math.floor(Math.random() * 5) + 1,
            progress: Math.floor(Math.random() * 100),
            assignees: Math.floor(Math.random() * 4) + 1,
            heat: Math.random()
        });
    }
    
    for (let i = 0; i < nodes.length; i++) {
        const numConnections = Math.floor(Math.random() * 3) + 1;
        for (let j = 0; j < numConnections; j++) {
            const target = Math.floor(Math.random() * nodes.length);
            if (target !== i) {
                edges.push({
                    source: i,
                    target: target,
                    strength: Math.random() * 0.5 + 0.5
                });
            }
        }
    }
    
    return { nodes, edges };
};

const data = generateGraphData();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WorkforceGraph data={data} />
  </React.StrictMode>,
);
```

## File: src/types.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  type: NodeType;
  status: NodeStatus;
  name: string;
  priority: number;
  progress: number;
  assignees: number;
  heat: number;
  [key: string]: any;
}

export interface EdgeData {
  source: number; // Index in nodes array
  target: number; // Index in nodes array
  strength: number;
}

export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
}

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}
```

## File: .gitignore
```
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Directory for instrumented libs generated by jscoverage/JSCover
lib-cov

# Coverage directory used by tools like istanbul
coverage
*.lcov

# nyc test coverage
.nyc_output

# Grunt intermediate storage (https://gruntjs.com/creating-plugins#storing-task-files)
.grunt

# Bower dependency directory (https://bower.io/)
bower_components

# node-waf configuration
.lock-wscript

# Compiled binary addons (https://nodejs.org/api/addons.html)
build/Release

# Dependency directories
node_modules/
jspm_packages/

# TypeScript v1 declaration files
typings/

# TypeScript cache
*.tsbuildinfo

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Microbundle cache
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env
.env.test

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# Next.js build output
.next
out

# Nuxt.js build / generate output
.nuxt
dist

# Gatsby files
.cache/
# Comment in the public line in if your project uses Gatsby and not Next.js
# public

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless/

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/

# TernJS port file
.tern-port

# Stores VSCode versions used for testing VSCode extensions
.vscode-test

# yarn v2
.yarn/cache
.yarn/unplugged
.yarn/build-state.yml
.yarn/install-state.gz
.pnp.*

# Vite
dist
```

## File: index.html
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Workforce Graph Dev</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## File: package.json
```json
{
  "name": "workforce-graph-visual",
  "version": "1.0.0",
  "type": "module",
  "files": ["dist"],
  "main": "./dist/workforce-graph.umd.js",
  "module": "./dist/workforce-graph.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/workforce-graph.es.js",
      "require": "./dist/workforce-graph.umd.js"
    }
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "peerDependencies": {
    "react": "18.3.1",
    "react-dom": "18.3.1"
  },
  "dependencies": {
    "clsx": "2.1.1",
    "lucide-react": "^0.563.0",
    "pixi.js": "8.15.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@types/react": "18.3.27",
    "@types/react-dom": "18.3.7",
    "@types/node": "20.19.30",
    "@vitejs/plugin-react-swc": "3.11.0",
    "autoprefixer": "10.4.23",
    "postcss": "8.5.6",
    "tailwindcss": "3.4.19",
    "typescript": "5.9.3",
    "vite": "5.4.21",
    "react": "18.3.1",
    "react-dom": "18.3.1"
  }
}
```

## File: postcss.config.js
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

## File: tailwind.config.js
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['SF Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        graph: {
          bg: '#0a0c0f',
          panel: 'rgba(15, 18, 23, 0.9)',
          teal: '#38bdba',
          amber: '#f59e42',
          text: '#e8f4f3',
          muted: '#6b7280'
        }
      }
    },
  },
  plugins: [],
}
```

## File: tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

## File: tsconfig.node.json
```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

## File: vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'WorkforceGraph',
      fileName: (format) => `workforce-graph.${format}.js`
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM'
        }
      }
    }
  }
});
```
