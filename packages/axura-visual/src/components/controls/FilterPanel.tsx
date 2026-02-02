import React, { useState } from 'react';
import { Filter, X, Plus, Layers, Search } from 'lucide-react';
import { useFilterStore } from '../../store/filterStore';
import { useGraphStore } from '../../store/graphStore';
import { PropertyFilter } from '../filters/PropertyFilter';
import { NodeData } from '../../types';

interface FilterPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

const PROPERTY_OPTIONS = [
    { label: 'Type', value: 'type', type: 'select' },
    { label: 'Status', value: 'status', type: 'select' },
    { label: 'Progress', value: 'progress', type: 'number' },
    { label: 'Heat', value: 'heat', type: 'number' },
    { label: 'Priority', value: 'priority', type: 'number' },
];

export const FilterPanel: React.FC<FilterPanelProps> = ({ isOpen, onClose }) => {
    const {
        nodeFilters,
        addNodeFilter,
        removeNodeFilter,
        updateNodeFilter,
        resetFilters,
        relationshipDepth,
        setRelationshipDepth,
        visibleCount,
        totalCount
    } = useFilterStore();

    const nodes = useGraphStore(state => state.data.nodes);

    const [isAdding, setIsAdding] = useState(false);

    const handleAddFilter = (property: string) => {
        addNodeFilter({
            property,
            operator: 'eq', // Default
            value: '', // Default
            label: property.charAt(0).toUpperCase() + property.slice(1)
        });
        setIsAdding(false);
    };

    return (
        <div
            className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
                ${isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Floating Panel logic */
                md:h-[80vh] md:w-[340px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
                ${isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
            `}
        >
            {/* Mobile Drag Handle */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Filter size={14} className="text-graph-teal" />
                    Data Exploration
                </h2>
                <div className="flex items-center gap-3">
                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white/50">
                        {visibleCount} / {totalCount}
                    </span>
                    <button onClick={onClose} className="text-white/30 hover:text-white transition-colors">
                        <X size={16} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">

                {/* 1. Depth Control */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest flex items-center gap-2">
                            <Layers size={10} /> Relationship Depth
                        </label>
                        <span className="text-[10px] text-graph-teal font-mono">
                            {relationshipDepth === -1 ? 'ALL' : relationshipDepth}
                        </span>
                    </div>

                    <div className="space-y-2">
                        <input
                            type="range"
                            min="-1"
                            max="5"
                            step="1"
                            value={relationshipDepth}
                            onChange={(e) => setRelationshipDepth(parseInt(e.target.value))}
                            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-graph-project"
                        />
                        <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                            <span>ALL</span>
                            <span>Direct</span>
                            <span>2</span>
                            <span>3+</span>
                        </div>
                        <p className="text-[10px] text-gray-400 italic">
                            {relationshipDepth === -1
                                ? "Showing all connections (Heatmap mode)"
                                : relationshipDepth === 0
                                    ? "Showing only filtered nodes (No edges)"
                                    : `Showing nodes within ${relationshipDepth} hops`
                            }
                        </p>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* 2. Active Filters */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest flex items-center gap-2">
                            <Search size={10} /> Active Filters
                        </label>
                        {nodeFilters.length > 0 && (
                            <button onClick={resetFilters} className="text-[9px] text-red-400 hover:text-red-300 uppercase">
                                Clear All
                            </button>
                        )}
                    </div>

                    <div className="space-y-2">
                        {nodeFilters.map(filter => {
                            const def = PROPERTY_OPTIONS.find(p => p.value === filter.property);
                            const type = def?.type || 'text';
                            let options: string[] = [];

                            if (type === 'select') {
                                // Simple extraction of unique values
                                options = Array.from(new Set(nodes.map(n => String(n[filter.property as keyof NodeData] || '')))).filter(Boolean).sort();
                            }

                            return (
                                <PropertyFilter
                                    key={filter.id}
                                    filter={filter}
                                    type={type}
                                    onUpdate={(updates) => updateNodeFilter(filter.id, updates)}
                                    onRemove={() => removeNodeFilter(filter.id)}
                                    options={options}
                                />
                            );
                        })}

                        {nodeFilters.length === 0 && !isAdding && (
                            <div className="text-center py-8 border border-dashed border-white/10 rounded-xl bg-white/5">
                                <p className="text-[10px] text-gray-500">No active filters.</p>
                                <p className="text-[10px] text-gray-600">Add filters to drill down data.</p>
                            </div>
                        )}
                    </div>

                    {/* Add Filter UI */}
                    {isAdding ? (
                        <div className="bg-black/40 border border-graph-project/30 rounded-xl p-3 animate-in fade-in zoom-in-95 duration-200">
                            <div className="mb-2 text-[10px] font-bold text-gray-400 uppercase">Select Property</div>
                            <div className="grid grid-cols-2 gap-1">
                                {PROPERTY_OPTIONS.map(opt => (
                                    <button
                                        key={opt.value}
                                        onClick={() => handleAddFilter(opt.value)}
                                        className="text-left px-2 py-1.5 hover:bg-white/10 rounded text-[11px] text-white transition-colors"
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setIsAdding(false)}
                                className="w-full mt-2 py-1 text-[10px] text-gray-500 hover:text-white"
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsAdding(true)}
                            className="w-full py-2.5 border border-dashed border-white/10 rounded-xl hover:border-graph-project/50 hover:bg-graph-project/5 text-[10px] text-gray-400 hover:text-graph-project transition-all flex items-center justify-center gap-2 uppercase tracking-wide"
                        >
                            <Plus size={12} /> Add Filter
                        </button>
                    )}
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Showing {visibleCount} of {totalCount} items
            </div>
        </div>
    );
};
