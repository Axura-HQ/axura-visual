import React, { useEffect, useRef, useCallback } from 'react';
import { GraphEngine } from '../engine/GraphEngine';
import { ZoomControls } from './ZoomControls';
import { GraphControls } from './GraphControls';
import { DevTools } from './DevTools';
import { GraphData } from '../types';
import { Minimap } from './Minimap';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';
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
    const vignetteRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());

    const [visibleNodes, setVisibleNodes] = React.useState<typeof data.nodes>([]);
    const lastFilterTime = useRef(0);
    const prevVisibleIds = useRef<string>('');

    const setEngine = useGraphStore(state => state.setEngine);
    const setData = useGraphStore(state => state.setData);

    // Reactive State for Vignette Stability
    // We subscribe here so the component reacts immediately to UI changes
    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

    useEffect(() => {
        setData(data);
    }, [data, setData]);

    const engine = useGraphStore(state => state.engine);
    
    // Optimization: Select only input properties to prevent re-renders on visibleCount/totalCount changes
    const nodeFilters = useFilterStore(state => state.nodeFilters);
    const edgeFilters = useFilterStore(state => state.edgeFilters);
    const relationshipDepth = useFilterStore(state => state.relationshipDepth);
    const depthOrigin = useFilterStore(state => state.depthOrigin);
    const composition = useFilterStore(state => state.composition);
    const presets = useFilterStore(state => state.presets);

    // Sync Filter State to Engine
    useEffect(() => {
        if (engine) {
            engine.updateFilters({ 
                nodeFilters, 
                edgeFilters, 
                relationshipDepth, 
                depthOrigin, 
                composition, 
                presets, 
                visibleCount: 0, // Ignored by engine input logic
                totalCount: 0 
            });
        }
    }, [engine, nodeFilters, edgeFilters, relationshipDepth, depthOrigin, composition, presets]);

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
            const renderMode = useGraphStore.getState().renderMode;

            // Viewport Culling for React Components
            // We only calculate this if we are in React mode and at a zoom level where cards are visible
            const showMini = detail === 4;
            const showFull = detail === 5;
            const shouldRenderOverlay = renderMode === 'react' && (showMini || showFull);

            const currentNodes = engine.graphData.nodes;

            if (shouldRenderOverlay) {
                const now = Date.now();
                // Throttle the bounding box calculation and state update
                if (now - lastFilterTime.current > 100) {
                    lastFilterTime.current = now;

                    const t = engine.getWorldTransform();
                    const screenW = containerRef.current?.clientWidth || window.innerWidth;
                    const screenH = containerRef.current?.clientHeight || window.innerHeight;

                    // Add padding to prevent pop-in during panning (in world units)
                    const padding = 600;
                    const worldLeft = (-t.x - padding) / t.scale;
                    const worldTop = (-t.y - padding) / t.scale;
                    const worldRight = (screenW - t.x + padding) / t.scale;
                    const worldBottom = (screenH - t.y + padding) / t.scale;

                    const nextVisibleNodes = currentNodes.filter(n =>
                        !(n as any)._isHidden &&
                        n.x >= worldLeft && n.x <= worldRight &&
                        n.y >= worldTop && n.y <= worldBottom
                    );

                    // Sort to ensure stable key generation if needed, but ID string check is enough
                    const ids = nextVisibleNodes.map(n => n.id).sort().join(',');
                    if (ids !== prevVisibleIds.current) {
                        prevVisibleIds.current = ids;
                        setVisibleNodes(nextVisibleNodes);
                    }
                }
            } else {
                // If overlay is hidden or using Pixi render mode, clear React nodes to save memory
                if (prevVisibleIds.current !== '') {
                    prevVisibleIds.current = '';
                    setVisibleNodes([]);
                }
            }

            // If Pixi mode is active, hide the entire overlay layer
            if (renderMode === 'pixi') {
                overlayRef.current.style.display = 'none';
                return;
            }
            overlayRef.current.style.display = 'block';

            overlayRef.current.style.opacity = (showMini || showFull) ? '1' : '0';

            // Direct DOM manipulation for performance
            const mini = overlayRef.current.querySelector('#mini-overlay') as HTMLElement;
            const full = overlayRef.current.querySelector('#full-overlay') as HTMLElement;
            if (mini) mini.style.display = showMini ? 'block' : 'none';
            if (full) full.style.display = showFull ? 'block' : 'none';

            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            // Access state directly for performance in tick loop
            const tickState = useGraphStore.getState();
            const isTunnel = tickState.isTunnelVisionEnabled;
            const selectedId = tickState.selectedNodeId;
            // Get current scales from state to apply during animation loop
            const { mini: miniScale, full: fullScale } = tickState.cardScale;

            if (vignetteRef.current) {
                if (isTunnel && selectedId) {
                    // The active class is now managed by useEffect, but we still update position here
                    const selectedNode = currentNodes.find(n => n.id === selectedId);
                    if (selectedNode) {
                        const screenX = selectedNode.x * t.scale + t.x;
                        const screenY = selectedNode.y * t.scale + t.y;
                        vignetteRef.current.style.setProperty('--focus-x', `${screenX}px`);
                        vignetteRef.current.style.setProperty('--focus-y', `${screenY}px`);
                    }
                }
            }

            // Sync positions for visible nodes
            currentNodes.forEach((node, index) => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs && (refs.mini || refs.full)) {
                    // Base position
                    const baseTransform = `translate(${node.x}px, ${node.y}px)`;

                    let opacity = '0.15';
                    // Base visibility logic: Highlight connected nodes, dim others
                    const isFocused = engine.isNodeFocusedByIndex(index);
                    opacity = isFocused ? '1' : '0.2'; // Slightly brighter dim to allow vignette to do the work

                    if (refs.mini) {
                        refs.mini.style.transform = `${baseTransform} scale(${miniScale})`;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = `${baseTransform} scale(${fullScale})`;
                        refs.full.style.opacity = opacity;
                    }
                }
            });
        };

        const hint = document.getElementById('focus-hint');
        if (hint) {
            hint.style.opacity = '1';
            setTimeout(() => { if (hint) hint.style.opacity = '0'; }, 3000);
        }

        return () => {
            engine.onTick = null;
            setEngine(null);
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    // Dedicated Effect for Vignette State Stability
    // This ensures that even if the engine tick is busy or delayed, the UI state is respected immediately.
    // Vignette is temporarily deactivated during bounds tracking (when viewing focused node + connections)
    useEffect(() => {
        if (!vignetteRef.current || !engineRef.current) return;

        const isBoundsTracking = engineRef.current.cameraSystem.isBoundsTrackingActive();

        // Deactivate vignette if bounds tracking is active, otherwise respect tunnel vision state
        if (isBoundsTracking) {
            vignetteRef.current.classList.remove('active');
        } else if (isTunnelVisionEnabled && selectedNodeId) {
            vignetteRef.current.classList.add('active');
        } else {
            vignetteRef.current.classList.remove('active');
        }
    }, [isTunnelVisionEnabled, selectedNodeId]);

    // Poll for bounds tracking state changes (since it's not in store)
    useEffect(() => {
        if (!vignetteRef.current || !engineRef.current) return;

        const checkBoundsTracking = () => {
            if (!vignetteRef.current || !engineRef.current) return;

            const isBoundsTracking = engineRef.current.cameraSystem.isBoundsTrackingActive();

            // Update vignette state based on bounds tracking
            if (isBoundsTracking) {
                vignetteRef.current.classList.remove('active');
            } else if (isTunnelVisionEnabled && selectedNodeId) {
                vignetteRef.current.classList.add('active');
            } else {
                vignetteRef.current.classList.remove('active');
            }
        };

        // Check periodically for bounds tracking state
        const interval = setInterval(checkBoundsTracking, 100);

        return () => clearInterval(interval);
    }, [isTunnelVisionEnabled, selectedNodeId]);

    const setNodeRef = useCallback((id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => {
        const existing = nodeRefsMap.current.get(id) || { mini: null, full: null };
        if (type === 'mini') existing.mini = el;
        else existing.full = el;

        if (!existing.mini && !existing.full) {
            nodeRefsMap.current.delete(id);
        } else {
            nodeRefsMap.current.set(id, existing);
        }
    }, []);

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono touch-none">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />

            <GraphOverlay
                ref={overlayRef}
                nodes={visibleNodes}
                setNodeRef={setNodeRef}
            />

            <div
                ref={vignetteRef}
                className="blinders-vignette"
                style={{
                    '--focus-x': '50%',
                    '--focus-y': '50%'
                } as React.CSSProperties}
            />

            {showUI && (
                <>
                    {/* Main Dock and Panels (Highest Priority) */}
                    <GraphControls />
                    
                    {/* Navigation Layer (Fade out when panels open on mobile) */}
                    <ZoomControls />

                    <div className="fixed top-0 right-0 p-4 z-50 pointer-events-auto">
                        <DevTools />
                    </div>

                    {/* Minimap Wrapper - Unified Top-Right Positioning for visibility */}
                    <div className="fixed z-[100] top-4 right-4 transition-all duration-300">
                        <Minimap />
                    </div>
                </>
            )}
        </div>
    );
};