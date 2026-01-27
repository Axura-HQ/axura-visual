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

    return (
        <>
            {/* Info Box: Top-Center on Mobile, Bottom-Left on Desktop */}
            <div className="fixed top-4 left-1/2 -translate-x-1/2 md:translate-x-0 md:top-auto md:bottom-6 md:left-6 md:right-auto bg-graph-panel border border-graph-teal/30 rounded-lg p-3 text-graph-teal text-[11px] tracking-wider uppercase backdrop-blur-sm z-50 select-none shadow-lg transition-all whitespace-nowrap">
                <div className="text-sm font-bold text-graph-text mb-1 text-center md:text-left">{currentLevelDef.name}</div>
                <div className="text-[10px] text-graph-muted text-center md:text-left">Detail Level</div>
            </div>

            {/* Zoom Buttons: Bottom-Right on Mobile (larger), Center-Right on Desktop */}
            <div className="fixed bottom-8 right-4 md:bottom-auto md:top-1/2 md:right-6 md:-translate-y-1/2 bg-graph-panel border border-graph-teal/20 rounded-lg p-2 z-50 backdrop-blur-sm flex flex-col gap-2 shadow-lg transition-all">
                <button 
                    onClick={zoomIn}
                    className="hidden md:flex w-11 h-11 md:w-9 md:h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 items-center justify-center"
                    aria-label="Zoom In"
                >
                    +
                </button>
                <button 
                    onClick={zoomOut}
                    className="hidden md:flex w-11 h-11 md:w-9 md:h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 items-center justify-center"
                    aria-label="Zoom Out"
                >
                    −
                </button>
                <button 
                    onClick={handleCenter}
                    className="w-11 h-11 md:w-9 md:h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label={selectedNodeId ? "Center Selection (Double-click to fit with connections)" : "Fit View"}
                    title={selectedNodeId ? "Single-click: Track node\nDouble-click: Fit with connections" : "Fit entire view"}
                >
                    ◎
                </button>
            </div>
            
            <div id="focus-hint" className="fixed top-20 left-1/2 -translate-x-1/2 md:top-6 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
                <span className="md:hidden">Pinch to zoom • Drag to pan</span>
                <span className="hidden md:inline">Scroll to zoom • Drag to pan • Click node to focus</span>
            </div>
        </>
    );
};