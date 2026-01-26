import React, { useEffect, useState, useRef } from 'react';
import { useGraphStore } from '../store/graphStore';
import { Activity, X, Bug, Cpu, Layers, MousePointer2, GripHorizontal } from 'lucide-react';

export const DevTools: React.FC = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [stats, setStats] = useState({ 
        fps: 0, 
        nodes: 0, 
        edges: 0, 
        zoom: 0,
        groups: 0,
        pointerX: 0,
        pointerY: 0
    });
    
    // Drag state
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const dragStart = useRef({ x: 0, y: 0 });
    const posStart = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        dragStart.current = { x: e.clientX, y: e.clientY };
        posStart.current = { ...position };

        const handleMouseMove = (e: MouseEvent) => {
            const dx = e.clientX - dragStart.current.x;
            const dy = e.clientY - dragStart.current.y;
            setPosition({
                x: posStart.current.x + dx,
                y: posStart.current.y + dy
            });
        };

        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    const engine = useGraphStore(state => state.engine);
    const data = useGraphStore(state => state.data);
    const requestRef = useRef<number>();

    useEffect(() => {
        if (!isVisible || !engine) return;

        const updateStats = () => {
            if (engine.app && engine.app.ticker) {
                const worldPos = engine.worldContainer ? { x: engine.worldContainer.x, y: engine.worldContainer.y } : { x: 0, y: 0 };
                
                setStats({
                    fps: Math.round(engine.app.ticker.FPS),
                    nodes: data.nodes.length,
                    edges: data.edges.length,
                    zoom: parseFloat(engine.currentZoom.toFixed(2)),
                    groups: engine.computedGroups.size,
                    pointerX: Math.round(worldPos.x),
                    pointerY: Math.round(worldPos.y)
                });
            }
            requestRef.current = requestAnimationFrame(updateStats);
        };

        requestRef.current = requestAnimationFrame(updateStats);

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [isVisible, engine, data]);

    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="fixed bottom-4 left-4 z-50 p-2.5 bg-black/20 hover:bg-black/80 text-gray-500 hover:text-green-400 rounded-lg transition-all backdrop-blur-sm border border-transparent hover:border-green-500/30 active:scale-95 shadow-sm"
                title="Open DevTools"
            >
                <Bug size={18} />
            </button>
        );
    }

    return (
        <div 
            className="fixed bottom-4 left-4 z-50 w-64 bg-[#0a0c0f]/95 border border-green-500/20 rounded-lg shadow-2xl backdrop-blur-md font-mono text-[10px] text-green-400 p-4 select-none animate-in slide-in-from-bottom-2 duration-200"
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        >
            <div 
                className="flex justify-between items-center mb-3 pb-2 border-b border-green-500/20 cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
                    <GripHorizontal size={14} className="text-green-500/30" />
                    <Activity size={14} />
                    Graph Stats
                </div>
                <button 
                    onClick={() => setIsVisible(false)} 
                    className="text-green-500/50 hover:text-green-400 transition-colors p-1"
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <X size={14} />
                </button>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                        <Cpu size={12} />
                        <span>FPS</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className={`font-bold text-sm ${stats.fps < 30 ? 'text-red-500' : 'text-green-400'}`}>
                            {stats.fps}
                        </span>
                        <span className="text-gray-600 text-[9px]">hz</span>
                    </div>
                </div>
                
                <div className="h-px bg-green-500/10 my-2" />

                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-500">Nodes</span>
                        <span className="text-gray-300">{stats.nodes}</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-gray-500">Edges</span>
                        <span className="text-gray-300">{stats.edges}</span>
                    </div>
                    <div className="flex items-center justify-between col-span-2">
                        <div className="flex items-center gap-2 text-gray-500">
                            <Layers size={12} />
                            <span>Active Groups</span>
                        </div>
                        <span className="text-gray-300">{stats.groups}</span>
                    </div>
                </div>
                
                 <div className="h-px bg-green-500/10 my-2" />
                 
                <div className="flex items-center justify-between">
                    <span className="text-gray-500">Zoom Level</span>
                    <span className="text-gray-300">{stats.zoom.toFixed(2)}x</span>
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                        <MousePointer2 size={12} />
                        <span>World Offset</span>
                    </div>
                    <span className="text-gray-300 font-mono">
                        {stats.pointerX}, {stats.pointerY}
                    </span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-500">Device Pixel Ratio</span>
                    <span className="text-gray-300">{window.devicePixelRatio}x</span>
                </div>
            </div>
            
            <div className="mt-4 pt-2 border-t border-green-500/10 text-[9px] text-green-500/30 text-center uppercase tracking-widest font-semibold">
                Workforce Graph Engine
            </div>
        </div>
    );
};