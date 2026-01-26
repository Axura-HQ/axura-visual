import React, { useEffect, useRef } from 'react';
import { GraphEngine } from '../engine/GraphEngine';
import { ZoomControls } from './ZoomControls';
import { GraphControls } from './GraphControls';
import { DevTools } from './DevTools';
import { GraphData } from '../types';
import { Minimap } from './Minimap';
import { useGraphStore } from '../store/graphStore';
import { GraphOverlay } from './GraphOverlay';

export interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export const WorkforceGraph: React.FC<WorkforceGraphProps> = ({ data, className, showUI = true }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());
    
    const setEngine = useGraphStore(state => state.setEngine);
    const setData = useGraphStore(state => state.setData);
    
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

        engine.onTick = () => {
            if (!overlayRef.current) return;
            const level = engine.getCurrentZoomLevelDef();
            const detail = level.detail;
            
            // If Pixi mode is active, hide the entire overlay layer
            const renderMode = useGraphStore.getState().renderMode;
            if (renderMode === 'pixi') {
                overlayRef.current.style.display = 'none';
                return;
            }
            overlayRef.current.style.display = 'block';

            const showMini = detail === 4;
            const showFull = detail === 5;
            
            overlayRef.current.style.opacity = (showMini || showFull) ? '1' : '0';
            
            // Direct DOM manipulation for performance
            const mini = overlayRef.current.querySelector('#mini-overlay') as HTMLElement;
            const full = overlayRef.current.querySelector('#full-overlay') as HTMLElement;
            if (mini) mini.style.display = showMini ? 'block' : 'none';
            if (full) full.style.display = showFull ? 'block' : 'none';

            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            data.nodes.forEach((node, index) => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs) {
                    const transform = `translate(${node.x}px, ${node.y}px)`;
                    // This proxy method ensures we can still highlight correctly
                    const isFocused = engine.isNodeFocusedByIndex(index);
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

    const setNodeRef = (id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => {
        const existing = nodeRefsMap.current.get(id) || { mini: null, full: null };
        if (type === 'mini') existing.mini = el;
        else existing.full = el;
        nodeRefsMap.current.set(id, existing);
    };

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono touch-none">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />
            
            <GraphOverlay 
                ref={overlayRef} 
                nodes={data.nodes} 
                setNodeRef={setNodeRef} 
            />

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