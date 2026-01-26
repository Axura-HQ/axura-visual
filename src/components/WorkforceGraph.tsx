import React, { useEffect, useRef } from 'react';
import { GraphEngine } from '../engine/GraphEngine';
import { ZoomControls } from './ZoomControls';
import { GraphControls } from './GraphControls';
import { DevTools } from './DevTools';
import { GraphData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { Minimap } from './Minimap';
import { useGraphStore } from '../store/graphStore';

export interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export const WorkforceGraph: React.FC<WorkforceGraphProps> = ({ data, className, showUI = true }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);
    const setEngine = useGraphStore(state => state.setEngine);
    const setData = useGraphStore(state => state.setData);
    
    const overlayRef = useRef<HTMLDivElement>(null);
    const miniOverlayRef = useRef<HTMLDivElement>(null);
    const fullOverlayRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());
    
    // Sync data to store
    useEffect(() => {
        setData(data);
    }, [data, setData]);

    useEffect(() => {
        if (!containerRef.current) return;
        
        const engine = new GraphEngine(containerRef.current);
        engine.init(data);
        engine.setGroupingEnabled(useGraphStore.getState().isGroupingEnabled);
        engineRef.current = engine;
        setEngine(engine);

        // Frame Loop for DOM Overlay Sync
        engine.onTick = () => {
            if (!overlayRef.current) return;

            const level = engine.getCurrentZoomLevelDef();
            const detail = level.detail;
            
            const showMini = detail === 4;
            const showFull = detail === 5;
            const showOverlay = showMini || showFull;
            
            overlayRef.current.style.opacity = showOverlay ? '1' : '0';
            overlayRef.current.style.pointerEvents = 'none';
            
            if (miniOverlayRef.current) miniOverlayRef.current.style.display = showMini ? 'block' : 'none';
            if (fullOverlayRef.current) fullOverlayRef.current.style.display = showFull ? 'block' : 'none';

            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            // Efficiently update DOM node positions
            data.nodes.forEach(node => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs) {
                    const transform = `translate(${node.x}px, ${node.y}px)`;
                    // Check focus state from engine for visual opacity
                    const isFocused = engine.isNodeFocusedById(node.id);
                    const opacity = isFocused ? '1' : '0.15';

                    if (refs.mini) {
                        refs.mini.style.transform = transform;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = transform;
                        refs.full.style.opacity = opacity;
                    }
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
            setEngine(null);
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono touch-none">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />

            {/* DOM Overlay for Cards */}
            <div
                ref={overlayRef}
                className="absolute top-0 left-0 w-full h-full pointer-events-none origin-top-left will-change-transform opacity-0 transition-opacity duration-200"
            >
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
                            style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                        />
                    ))}
                </div>
                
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
                            style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                        />
                    ))}
                </div>
            </div>

            {showUI && (
                <>
                    <GraphControls />
                    <ZoomControls />
                    <DevTools />
                </>
            )}
            <Minimap />
        </div>
    );
};