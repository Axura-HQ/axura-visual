import React, { useRef } from 'react';
import { useGraphStore } from '../store/graphStore';

export const ZoomControls: React.FC = () => {
    const currentLevelDef = useGraphStore(state => state.currentLevelDef);
    const zoomIn = useGraphStore(state => state.zoomIn);
    const zoomOut = useGraphStore(state => state.zoomOut);
    const fitView = useGraphStore(state => state.fitView);
    const fitToFocusedNode = useGraphStore(state => state.fitToFocusedNode);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);
    const engine = useGraphStore(state => state.engine);
    const activePanel = useGraphStore(state => state.activePanel);

    const centerButtonClickTimeRef = useRef<number>(0);
    const centerButtonClickCountRef = useRef<number>(0);
    const centerButtonTimerRef = useRef<NodeJS.Timeout | null>(null);

    const handleCenter = (e: React.MouseEvent) => {
        // Prevent event from bubbling to canvas (which would trigger InputSystem's double-tap)
        e.stopPropagation();
        
        const now = Date.now();
        const timeSinceLastClick = now - centerButtonClickTimeRef.current;

        // Reset if too much time has passed
        if (timeSinceLastClick > 400) {
            centerButtonClickCountRef.current = 0;
        }

        centerButtonClickCountRef.current++;
        centerButtonClickTimeRef.current = now;

        // Clear existing timer
        if (centerButtonTimerRef.current) {
            clearTimeout(centerButtonTimerRef.current);
            centerButtonTimerRef.current = null;
        }

        // Wait to distinguish single vs double click
        centerButtonTimerRef.current = setTimeout(() => {
            if (centerButtonClickCountRef.current === 1) {
                // Single click behavior
                if (selectedNodeId && engine) {
                    // Check if we're currently in bounds tracking mode
                    const isBoundsTracking = engine.cameraSystem.isBoundsTrackingActive();
                    
                    if (isBoundsTracking) {
                        // User wants to switch from bounds tracking to single node tracking
                        engine.cameraSystem.stopTracking();
                        engine.cameraSystem.trackNode(selectedNodeId);
                    } else {
                        // Normal single-click: Track selected node
                        engine.cameraSystem.trackNode(selectedNodeId);
                    }
                } else {
                    fitView();
                }
            } else if (centerButtonClickCountRef.current >= 2) {
                // Double click: Fit to focused node with edges and relations
                if (selectedNodeId) {
                    fitToFocusedNode();
                } else {
                    fitView();
                }
            }

            centerButtonClickCountRef.current = 0;
            centerButtonTimerRef.current = null;
        }, 250);
    };

    // On mobile: Hide controls if a panel is open to prevent overlap with bottom sheet
    const visibilityClass = activePanel !== 'none' ? 'md:opacity-100 opacity-0 pointer-events-none' : 'opacity-100';

    return (
        <>
            {/* Info Box: Top-Left (Desktop), Top-Center (Mobile) */}
            <div className={`fixed top-4 left-1/2 -translate-x-1/2 md:left-24 md:translate-x-0 bg-[#0f1217]/80 border border-white/10 rounded-full px-5 py-2 text-graph-teal text-[10px] tracking-widest uppercase backdrop-blur-md z-30 select-none shadow-lg pointer-events-none transition-opacity duration-300 ${visibilityClass}`}>
                <span className="text-white font-bold mr-2">{currentLevelDef.name}</span>
                <span className="text-white/40">LEVEL {currentLevelDef.detail}</span>
            </div>

            {/* Zoom Buttons: Bottom Right Navigation Cluster */}
            <div className={`pointer-events-auto fixed bottom-24 right-4 md:bottom-8 md:right-8 flex flex-col gap-2 z-30 transition-opacity duration-300 ${visibilityClass}`}>
                <div className="bg-[#0f1217]/80 backdrop-blur-xl border border-white/10 rounded-xl p-1.5 flex flex-col gap-1 shadow-2xl">
                    <button 
                        onClick={zoomIn}
                        className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all active:scale-95 flex items-center justify-center text-lg"
                        aria-label="Zoom In"
                    >
                        +
                    </button>
                    <button 
                        onClick={zoomOut}
                        className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all active:scale-95 flex items-center justify-center text-lg"
                        aria-label="Zoom Out"
                    >
                        −
                    </button>
                    <div className="w-full h-px bg-white/10 my-0.5" />
                    <button 
                        onClick={handleCenter}
                        className="w-10 h-10 bg-graph-teal/10 hover:bg-graph-teal/20 text-graph-teal rounded-lg transition-all active:scale-95 flex items-center justify-center"
                        aria-label="Fit View"
                    >
                        ◎
                    </button>
                </div>
            </div>
            
            <div id="focus-hint" className="fixed top-20 left-1/2 -translate-x-1/2 md:top-6 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
                <span className="md:hidden">Pinch to zoom • Drag to pan</span>
                <span className="hidden md:inline">Scroll to zoom • Drag to pan • Click node to focus</span>
            </div>
        </>
    );
};