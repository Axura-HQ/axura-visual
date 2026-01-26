import React from 'react';
import { useGraphStore } from '../store/graphStore';

export const ZoomControls: React.FC = () => {
    const currentLevelDef = useGraphStore(state => state.currentLevelDef);
    const zoomIn = useGraphStore(state => state.zoomIn);
    const zoomOut = useGraphStore(state => state.zoomOut);
    const fitView = useGraphStore(state => state.fitView);

    return (
        <>
            <div className="fixed top-4 left-4 md:top-auto md:bottom-6 md:left-6 bg-graph-panel border border-graph-teal/30 rounded-lg p-3 text-graph-teal text-[11px] tracking-wider uppercase backdrop-blur-sm z-50 select-none shadow-lg transition-all">
                <div className="text-sm font-bold text-graph-text mb-1">{currentLevelDef.name}</div>
                <div className="text-[10px] text-graph-muted">Detail Level</div>
            </div>

            <div className="fixed bottom-12 right-4 md:bottom-auto md:top-1/2 md:right-6 md:-translate-y-1/2 bg-graph-panel border border-graph-teal/20 rounded-lg p-2 z-50 backdrop-blur-sm flex flex-col gap-1 shadow-lg transition-all">
                <button 
                    onClick={zoomIn}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Zoom In"
                >
                    +
                </button>
                <button 
                    onClick={zoomOut}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Zoom Out"
                >
                    −
                </button>
                <button 
                    onClick={fitView}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Fit View"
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