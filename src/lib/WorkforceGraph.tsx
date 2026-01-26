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