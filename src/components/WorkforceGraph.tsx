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