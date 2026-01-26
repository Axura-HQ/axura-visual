import React, { useState } from 'react';
import { useGraphStore } from '../store/graphStore';
import { Sliders, X, RotateCcw, ChevronRight, Settings } from 'lucide-react';
import { PhysicsConfig, GroupingField } from '../types';

export const GraphControls: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    const isGroupingEnabled = useGraphStore(state => state.isGroupingEnabled);
    const toggleGrouping = useGraphStore(state => state.toggleGrouping);

    const physics = useGraphStore(state => state.physicsConfig);
    const setPhysics = useGraphStore(state => state.setPhysicsConfig);

    const groupingField = useGraphStore(state => state.groupingField);
    const setGroupingField = useGraphStore(state => state.setGroupingField);

    const handlePhysicsChange = (key: keyof PhysicsConfig, value: number) => {
        setPhysics({ [key]: value });
    };

    const resetPhysics = () => {
        setPhysics({
            gravity: 0.3,
            friction: 0.75,
            repulsion: 0.4,
            stiffness: 0.05,
            collisionRadius: 80,
            groupingForce: 0.5,
            groupDistance: 100,
            orbitSpeed: 1.0
        });
    };

    return (
        <>
            {/* Toggle Button */}
            <div className="fixed top-4 left-4 z-50 flex gap-2">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border backdrop-blur-md transition-all shadow-lg text-xs font-bold tracking-wider uppercase ${
                        isOpen
                        ? 'bg-graph-teal/10 border-graph-teal text-graph-teal shadow-[0_0_15px_rgba(56,189,186,0.2)]'
                        : 'bg-graph-panel border-white/10 text-graph-muted hover:border-white/30'
                    }`}
                >
                    <Settings size={14} />
                    <span className="hidden md:inline">Controls</span>
                </button>
            </div>

            {/* Panel */}
            <div
                className={`fixed top-0 left-0 h-full w-[320px] bg-[#0f1217]/95 backdrop-blur-xl border-r border-white/10 z-40 transition-transform duration-300 ease-out flex flex-col ${
                    isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
                }`}
            >
                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
                    <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                        <Sliders size={14} className="text-graph-teal" />
                        Graph Inspector
                    </h2>
                    <button onClick={() => setIsOpen(false)} className="text-white/30 hover:text-white transition-colors">
                        <X size={16} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                    {/* Grouping Section */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="text-[10px] uppercase font-bold text-graph-teal tracking-widest">Grouping</label>
                            <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`} onClick={toggleGrouping}>
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {isGroupingEnabled && (
                            <div className="grid grid-cols-2 gap-2">
                                {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                                    <button
                                        key={field}
                                        onClick={() => setGroupingField(field)}
                                        className={`px-3 py-2 rounded border text-[11px] font-mono transition-all text-left flex items-center justify-between ${
                                            groupingField === field
                                                ? 'bg-graph-teal/20 border-graph-teal text-graph-teal'
                                                : 'bg-white/5 border-white/5 text-gray-400 hover:border-white/20'
                                        }`}
                                    >
                                        <span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>
                                        {groupingField === field && <ChevronRight size={12} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="h-px bg-white/10" />

                    {/* Physics Section */}
                    <div className="space-y-5">
                        <div className="flex justify-between items-center">
                            <label className="text-[10px] uppercase font-bold text-graph-amber tracking-widest">Physics Engine</label>
                            <button
                                onClick={resetPhysics}
                                className="text-[9px] text-white/30 hover:text-white flex items-center gap-1 uppercase tracking-wider"
                            >
                                <RotateCcw size={10} /> Reset
                            </button>
                        </div>

                        <PhysicsSlider
                            label="Gravity"
                            value={physics.gravity}
                            min={0} max={2} step={0.1}
                            onChange={(v) => handlePhysicsChange('gravity', v)}
                        />
                        <PhysicsSlider
                            label="Repulsion"
                            value={physics.repulsion}
                            min={0} max={2} step={0.1}
                            onChange={(v) => handlePhysicsChange('repulsion', v)}
                        />
                        <PhysicsSlider
                            label="Collision Radius"
                            value={physics.collisionRadius}
                            min={20} max={250} step={5}
                            onChange={(v) => handlePhysicsChange('collisionRadius', v)}
                        />
                        <PhysicsSlider
                            label="Friction (Decay)"
                            value={physics.friction}
                            min={0.5} max={0.99} step={0.01}
                            onChange={(v) => handlePhysicsChange('friction', v)}
                        />
                        <PhysicsSlider
                            label="Group Force"
                            value={physics.groupingForce}
                            min={0} max={1} step={0.05}
                            onChange={(v) => handlePhysicsChange('groupingForce', v)}
                        />
                        <PhysicsSlider
                            label="Group Distance"
                            value={physics.groupDistance}
                            min={50} max={1000} step={50}
                            onChange={(v) => handlePhysicsChange('groupDistance', v)}
                        />
                        <PhysicsSlider
                            label="Orbit Speed"
                            value={physics.orbitSpeed ?? 1.0}
                            min={0} max={5} step={0.1}
                            onChange={(v) => handlePhysicsChange('orbitSpeed', v)}
                        />
                    </div>
                </div>

                <div className="p-3 border-t border-white/10 bg-black/20 text-[10px] text-gray-500 font-mono text-center">
                    Workforce Graph v2.0 • WebGL + PixiJS
                </div>
            </div>
        </>
    );
};

const PhysicsSlider: React.FC<{
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
    <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-gray-400 font-medium">
            <span>{label}</span>
            <span className="font-mono text-white">{value.toFixed(2)}</span>
        </div>
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-graph-teal [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-125"
        />
    </div>
);
