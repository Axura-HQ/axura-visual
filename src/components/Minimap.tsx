import React, { useEffect, useState } from 'react';
import { Map, ChevronsLeft, ChevronsRight, GripVertical, X } from 'lucide-react';
import { useMinimap } from '../hooks/useMinimap';

export const Minimap: React.FC = () => {
    const [expanded, setExpanded] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const { canvasRef, position, handleMinimapMouseDown, handleCanvasMouseDown } = useMinimap(expanded);
    
    useEffect(() => {
        if (window.innerWidth < 768) setIsVisible(false);
    }, []);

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
                    onMouseDown={(e) => { e.stopPropagation(); handleMinimapMouseDown(e); }}
                >
                    <div className="w-4" />
                    <GripVertical size={12} className="text-white/30" />
                    <button onClick={(e) => { e.stopPropagation(); setIsVisible(false); }} className="text-white/30 hover:text-white/80 transition-colors">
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