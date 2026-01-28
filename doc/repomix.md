# Directory Structure
```
src/
  components/
    controls/
      FilterPanel.tsx
    filters/
      PropertyFilter.tsx
    GraphCard.tsx
    MiniCard.tsx
    WorkforceGraph.tsx
  engine/
    systems/
      CameraSystem.ts
      RenderSystem.ts
    visuals/
      PixiFullCard.ts
      PixiMiniCard.ts
    FilterEngine.ts
    GraphEngine.ts
  store/
    filterStore.ts
    graphStore.ts
  types/
    filter.ts
  utils/
    helpers.ts
  types.ts
```

# Files

## File: src/components/filters/PropertyFilter.tsx
```typescript
import React from 'react';
import { Trash2 } from 'lucide-react';
import { PropertyFilter as IPropertyFilter } from '../../types/filter';

interface PropertyFilterProps {
    filter: IPropertyFilter;
    type: string; // 'number' | 'select' | 'text'
    onUpdate: (updates: Partial<IPropertyFilter>) => void;
    onRemove: () => void;
    options?: string[]; // For select type
}

export const PropertyFilter: React.FC<PropertyFilterProps> = ({ filter, type, onUpdate, onRemove, options }) => {

    const renderInput = () => {
        if (type === 'number') {
            const val = Array.isArray(filter.value) ? filter.value : [0, 100];
            const [min, max] = val as [number, number];

            return (
                <div className="space-y-2 mt-1">
                    <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                        <span>{min}</span>
                        <span>{max}</span>
                    </div>
                    {/* Simplified Range Slider (Dual inputs for now) */}
                    <div className="flex gap-2 items-center">
                        <input
                            type="number"
                            value={min}
                            onChange={(e) => onUpdate({ value: [Number(e.target.value), max], operator: 'between' })}
                            className="w-16 bg-white/5 border border-white/10 rounded px-1 text-[10px] text-white"
                        />
                        <span className="text-gray-500">-</span>
                        <input
                            type="number"
                            value={max}
                            onChange={(e) => onUpdate({ value: [min, Number(e.target.value)], operator: 'between' })}
                            className="w-16 bg-white/5 border border-white/10 rounded px-1 text-[10px] text-white"
                        />
                    </div>
                </div>
            );
        }

        if (type === 'select') {
            const val = String(filter.value);
            return (
                <div className="mt-1">
                    <div className="flex flex-wrap gap-1">
                        {options?.map(opt => (
                            <button
                                key={opt}
                                onClick={() => onUpdate({ value: opt, operator: 'eq' })}
                                className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${val === opt
                                    ? 'bg-graph-teal/20 border-graph-teal text-graph-teal'
                                    : 'bg-white/5 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                </div>
            );
        }

        return (
            <input
                type="text"
                value={String(filter.value)}
                onChange={(e) => onUpdate({ value: e.target.value, operator: 'contains' })}
                placeholder="Contains..."
                className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white mt-1 focus:border-graph-teal/50 outline-none"
            />
        );
    };

    return (
        <div className="bg-white/5 rounded border border-white/5 p-3 flex flex-col group">
            <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-gray-300 uppercase font-bold tracking-wider">{filter.label || filter.property}</span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onRemove}
                        className="text-gray-600 hover:text-red-400 transition-colors"
                    >
                        <Trash2 size={12} />
                    </button>
                </div>
            </div>
            {renderInput()}
        </div>
    );
};
```

## File: src/engine/FilterEngine.ts
```typescript
import { GraphData, NodeData } from '../types';
import { FilterState, PropertyFilter } from '../types/filter';

export class FilterEngine {
    private data: GraphData | null = null;
    private nodeIndex: Map<string, NodeData> = new Map();

    constructor() { }

    setData(data: GraphData) {
        this.data = data;
        this.nodeIndex.clear();
        data.nodes.forEach(node => {
            this.nodeIndex.set(String(node.id), node);
        });
    }

    // Main computation method
    computeVisibleSet(state: FilterState): { visibleNodes: Set<string | number>, visibleEdges: Set<string> } {
        if (!this.data) return { visibleNodes: new Set(), visibleEdges: new Set() };

        const { nodeFilters, composition, relationshipDepth, depthOrigin } = state;

        // Filter out disabled or filters without valid values
        const activeFilters = nodeFilters.filter(f => f.enabled && this.hasValidValue(f));

        // 1. Apply Node Property Filters
        let matchedNodes: Set<string | number>;

        if (activeFilters.length === 0) {
            // If no active filters, start with all nodes
            matchedNodes = new Set(this.data.nodes.map(n => n.id));
        } else {
            matchedNodes = new Set();
            for (const node of this.data.nodes) {
                let matches: boolean;

                if (composition === 'AND') {
                    matches = activeFilters.every(filter => this.evaluateFilter(node, filter));
                } else {
                    matches = activeFilters.some(filter => this.evaluateFilter(node, filter));
                }

                if (matches) {
                    matchedNodes.add(node.id);
                }
            }
        }

        // 2. Apply Depth Logic (if active)
        if (relationshipDepth > -1 && depthOrigin !== null) {
            const reachable = this.computeReachableNodes(depthOrigin, relationshipDepth);

            // Intersection: Node must be in matched property set AND reachable
            const intersection = new Set<string | number>();
            for (const id of reachable) {
                if (matchedNodes.has(id)) {
                    intersection.add(id);
                }
            }
            matchedNodes = intersection;

            // Always ensure origin is visible
            matchedNodes.add(depthOrigin);
        }

        // 3. Compute Edges that connect visible nodes
        const visibleEdges = new Set<string>();
        const visibleNodeIndices = new Set<number>();

        this.data.nodes.forEach((node, index) => {
            if (matchedNodes.has(node.id)) {
                visibleNodeIndices.add(index);
            }
        });

        this.data.edges.forEach((edge) => {
            if (visibleNodeIndices.has(edge.source) && visibleNodeIndices.has(edge.target)) {
                visibleEdges.add(`${edge.source}-${edge.target}`);
            }
        });

        return { visibleNodes: matchedNodes, visibleEdges };
    }

    private evaluateFilter(item: any, filter: PropertyFilter): boolean {
        const value = item[filter.property];
        const filterVal = filter.value;

        switch (filter.operator) {
            case 'eq': return value == filterVal;
            case 'neq': return value != filterVal;
            case 'contains':
                return String(value).toLowerCase().includes(String(filterVal).toLowerCase());
            case 'gt': return Number(value) > Number(filterVal);
            case 'gte': return Number(value) >= Number(filterVal);
            case 'lt': return Number(value) < Number(filterVal);
            case 'lte': return Number(value) <= Number(filterVal);
            case 'between': {
                const [min, max] = filterVal as [number, number];
                return Number(value) >= min && Number(value) <= max;
            }
            case 'in':
                return Array.isArray(filterVal) && (filterVal as Array<any>).includes(value);
            case 'notIn':
                return Array.isArray(filterVal) && !(filterVal as Array<any>).includes(value);
            default: return true;
        }
    }

    private hasValidValue(filter: PropertyFilter): boolean {
        const v = filter.value;
        if (v === null || v === undefined) return false;
        if (typeof v === 'string' && v.trim() === '') return false;
        if (Array.isArray(v) && v.length === 0) return false;
        return true;
    }

    private computeReachableNodes(originId: string | number, maxDepth: number): Set<string | number> {
        if (!this.data) return new Set();

        const reachable = new Set<string | number>();
        const queue: { id: string | number, depth: number }[] = [{ id: originId, depth: 0 }];
        const visited = new Set<string | number>();

        // Pre-build adjacency list for BFS
        const idToIndex = new Map<string | number, number>();
        const indexToId = new Map<number, string | number>();
        const adj = new Map<number, number[]>();

        this.data.nodes.forEach((n, i) => {
            idToIndex.set(n.id, i);
            indexToId.set(i, n.id);
            adj.set(i, []);
        });

        this.data.edges.forEach(e => {
            adj.get(e.source)?.push(e.target);
            adj.get(e.target)?.push(e.source);
        });

        // BFS
        while (queue.length > 0) {
            const { id, depth } = queue.shift()!;
            if (depth > maxDepth) continue;

            if (!visited.has(id)) {
                visited.add(id);
                reachable.add(id);

                if (depth < maxDepth) {
                    const index = idToIndex.get(id);
                    if (index !== undefined) {
                        const neighbors = adj.get(index) || [];
                        for (const nIndex of neighbors) {
                            const nId = indexToId.get(nIndex);
                            if (nId !== undefined && !visited.has(nId)) {
                                queue.push({ id: nId, depth: depth + 1 });
                            }
                        }
                    }
                }
            }
        }

        return reachable;
    }
}
```

## File: src/store/filterStore.ts
```typescript
import { create } from 'zustand';
import { FilterState, PropertyFilter } from '../types/filter';

interface FilterStoreActions {
    // Filter Management
    addNodeFilter: (filter: Omit<PropertyFilter, 'id' | 'enabled'>) => string; // Returns new ID
    removeNodeFilter: (id: string) => void;
    toggleNodeFilter: (id: string) => void;
    updateNodeFilter: (id: string, updates: Partial<PropertyFilter>) => void;

    addEdgeFilter: (filter: Omit<PropertyFilter, 'id' | 'enabled'>) => string;
    removeEdgeFilter: (id: string) => void;
    toggleEdgeFilter: (id: string) => void; // Fixed: was toggleNodeFilter in comment reference

    // Depth Management
    setRelationshipDepth: (depth: number) => void;
    setDepthOrigin: (nodeId: string | number | null) => void;

    // Global Logic
    setComposition: (composition: 'AND' | 'OR') => void;

    // Presets
    loadPreset: (presetId: string) => void;
    savePreset: (name: string) => void;

    // Reset
    resetFilters: () => void;

    // Counts (set by engine)
    setVisibleCount: (visible: number, total: number) => void;
}

type FilterStore = FilterState & FilterStoreActions;

const generateId = () => Math.random().toString(36).substring(2, 9);

const createFilterActions = (set: any, key: 'nodeFilters' | 'edgeFilters') => ({
    add: (filter: any) => {
        const id = generateId();
        set((state: any) => ({ [key]: [...state[key], { ...filter, id, enabled: true }] }));
        return id;
    },
    remove: (id: string) => set((state: any) => ({ [key]: state[key].filter((f: any) => f.id !== id) })),
    toggle: (id: string) => set((state: any) => ({ [key]: state[key].map((f: any) => f.id === id ? { ...f, enabled: !f.enabled } : f) })),
    update: (id: string, updates: any) => set((state: any) => ({ [key]: state[key].map((f: any) => f.id === id ? { ...f, ...updates } : f) }))
});

export const useFilterStore = create<FilterStore>((set, get) => ({
    // Initial State
    nodeFilters: [],
    edgeFilters: [],
    relationshipDepth: -1, 
    depthOrigin: null,
    composition: 'AND',
    presets: [],
    visibleCount: 0,
    totalCount: 0,

    // Node Filters
    addNodeFilter: (f) => createFilterActions(set, 'nodeFilters').add(f),
    removeNodeFilter: (id) => createFilterActions(set, 'nodeFilters').remove(id),
    toggleNodeFilter: (id) => createFilterActions(set, 'nodeFilters').toggle(id),
    updateNodeFilter: (id, u) => createFilterActions(set, 'nodeFilters').update(id, u),

    // Edge Filters
    addEdgeFilter: (f) => createFilterActions(set, 'edgeFilters').add(f),
    removeEdgeFilter: (id) => createFilterActions(set, 'edgeFilters').remove(id),
    toggleEdgeFilter: (id) => createFilterActions(set, 'edgeFilters').toggle(id),

    // Depth
    setRelationshipDepth: (depth) => set({ relationshipDepth: depth }),
    setDepthOrigin: (nodeId) => set({ depthOrigin: nodeId }),

    // Logic
    setComposition: (composition) => set({ composition }),

    // Presets
    loadPreset: (presetId) => {
        const preset = get().presets.find(p => p.id === presetId);
        if (preset) {
            set({
                nodeFilters: [...preset.filters], // Clone to avoid ref issues
                relationshipDepth: preset.relationshipDepth,
                composition: preset.composition
            });
        }
    },

    savePreset: (name) => {
        const { nodeFilters, edgeFilters, relationshipDepth, composition } = get();
        const newPreset = {
            id: generateId(),
            name,
            filters: [...nodeFilters, ...edgeFilters],
            relationshipDepth,
            composition
        };
        set((state) => ({
            presets: [...state.presets, newPreset]
        }));
    },

    resetFilters: () => set({
        nodeFilters: [],
        edgeFilters: [],
        relationshipDepth: -1,
        depthOrigin: null
    }),

    setVisibleCount: (visible, total) => set({ visibleCount: visible, totalCount: total })
}));
```

## File: src/types/filter.ts
```typescript
export type FilterOperator =
    | 'eq'
    | 'neq'
    | 'contains'
    | 'between'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'in'
    | 'notIn';

export type FilterValue = string | number | boolean | Date | [number, number] | [Date, Date] | (string | number)[];

export interface PropertyFilter {
    id: string;
    property: string; // e.g., 'type', 'status', 'heat', 'progress'
    operator: FilterOperator;
    value: FilterValue;
    enabled: boolean;
    label?: string; // Optional custom label
}

export interface FilterPreset {
    id: string;
    name: string;
    filters: PropertyFilter[];
    relationshipDepth: number;
    composition: 'AND' | 'OR';
}

export interface FilterState {
    nodeFilters: PropertyFilter[];
    edgeFilters: PropertyFilter[];

    // Depth settings
    relationshipDepth: number; // -1 for infinite/all, 0 for none, 1, 2, ...
    depthOrigin: string | number | null; // Node ID to calculate depth from

    // Logic
    composition: 'AND' | 'OR';

    // Presets
    presets: FilterPreset[];

    // Counts (managed by engine, read by UI)
    visibleCount: number;
    totalCount: number;
}
```

## File: src/components/controls/FilterPanel.tsx
```typescript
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
```

## File: src/components/GraphCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { getColorString } from '../utils/helpers';

interface GraphCardProps {
    node: NodeData;
    style?: React.CSSProperties;
    scale?: number;
}

export const GraphCard = React.forwardRef<HTMLDivElement, GraphCardProps>(({ node, style }, ref) => {
    const colorString = getColorString(node.type);

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[200px] -ml-[100px] -mt-[50px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217] rounded-lg border border-white/10 shadow-xl overflow-hidden">
                {/* Top colored bar */}
                <div
                    className="h-1 w-full"
                    style={{ backgroundColor: colorString }}
                />

                <div className="p-3">
                    <div className="flex justify-between items-start mb-2">
                        <span
                            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                            style={{
                                color: colorString,
                                backgroundColor: `${colorString}20`
                            }}
                        >
                            {node.type}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="text-[8px] text-gray-500 uppercase">{node.status}</span>
                            <div
                                className={`w-2 h-2 rounded-full ${node.status === 'active' ? 'animate-pulse' : ''}`}
                                style={{ backgroundColor: colorString }}
                            />
                        </div>
                    </div>

                    <h3 className="text-white font-semibold text-xs leading-tight mb-2 truncate">
                        {node.name}
                    </h3>

                    <div className="flex gap-3 mb-2 text-[9px] text-gray-400">
                        <div>
                            <span className="text-gray-500">Assignees: </span>
                            <span className="text-white font-medium">{node.assignees}</span>
                        </div>
                        <div>
                            <span className="text-gray-500">P</span>
                            <span className="text-white font-medium">{node.priority}</span>
                        </div>
                        <div>
                            <span className="text-white font-medium">{node.progress}%</span>
                        </div>
                    </div>

                    <div className="relative h-1 w-full bg-gray-800/50 rounded-full overflow-hidden">
                        <div
                            className="absolute top-0 left-0 h-full rounded-full"
                            style={{
                                width: `${node.progress}%`,
                                backgroundColor: colorString
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
});
GraphCard.displayName = 'GraphCard';
```

## File: src/components/MiniCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { getTypeIcon, getColorString } from '../utils/helpers';

interface MiniCardProps {
    node: NodeData;
    style?: React.CSSProperties;
}

export const MiniCard = React.forwardRef<HTMLDivElement, MiniCardProps>(({ node, style }, ref) => {
    const colorString = getColorString(node.type);

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[140px] -ml-[70px] -mt-[24px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217] rounded-lg border border-white/10 shadow-lg overflow-hidden">
                {/* Colored left edge */}
                <div 
                    className="absolute left-0 top-0 bottom-0 w-1" 
                    style={{ backgroundColor: colorString }} 
                />
                
                <div className="px-3 py-2 pl-4 flex items-center gap-2">
                    {/* Icon */}
                    <div 
                        className="text-lg leading-none"
                        style={{ color: colorString }}
                    >
                        {getTypeIcon(node.type)}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="text-white text-xs font-medium truncate leading-tight">
                            {node.name}
                        </div>
                        <div 
                            className="text-[9px] font-mono uppercase tracking-wider mt-0.5"
                            style={{ color: colorString }}
                        >
                            {node.type}
                        </div>
                    </div>
                    
                    {/* Status dot */}
                    <div 
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${node.status === 'active' ? 'animate-pulse' : ''}`}
                        style={{ backgroundColor: colorString }}
                    />
                </div>
            </div>
        </div>
    );
});
MiniCard.displayName = 'MiniCard';
```

## File: src/engine/visuals/PixiFullCard.ts
```typescript
import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';

export function createPixiFullCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    const { w, h, r } = CARD_DIMENSIONS.FULL;
    c.pivot.set(w/2, h/2);
    
    const colorHex = getColorHex(node.type);
    
    // Bg
    c.addChild(createCardBg(w, h, r));
    
    // Top Bar
    c.addChild(createMaskedBar(w, h, r, colorHex, false));
    
    // Tag (Type)
    const tagBg = new PIXI.Graphics();
    tagBg.roundRect(12, 14, 55, 16, 4);
    tagBg.fill({ color: colorHex, alpha: 0.2 });
    c.addChild(tagBg);
    
    const tagText = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TEXT_STYLES.TAG, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    tagText.anchor.set(0.5);
    tagText.position.set(12 + 27.5, 14 + 8);
    c.addChild(tagText);
    
    // Status
    const statusText = new PIXI.Text({
        text: node.status.toUpperCase(),
        style: TEXT_STYLES.STATUS,
        resolution: window.devicePixelRatio * 2
    });
    statusText.anchor.set(1, 0.5);
    statusText.position.set(w - 24, 22);
    c.addChild(statusText);
    
    const statusDot = new PIXI.Graphics();
    statusDot.circle(w - 16, 22, 4);
    statusDot.fill({ color: colorHex });
    c.addChild(statusDot);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 22),
        style: TEXT_STYLES.NAME_FULL,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(12, 40);
    c.addChild(name);
    
    // Stats Row
    // Assignees
    const l1 = new PIXI.Text({ text: 'Assignees:', style: TEXT_STYLES.LABEL, resolution: window.devicePixelRatio * 2 });
    l1.position.set(12, 65);
    const v1 = new PIXI.Text({ text: String(node.assignees), style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v1.position.set(l1.x + l1.width + 4, 65);
    c.addChild(l1); c.addChild(v1);
    
    // Priority
    const l2 = new PIXI.Text({ text: 'P', style: TEXT_STYLES.LABEL, resolution: window.devicePixelRatio * 2 });
    l2.position.set(v1.x + v1.width + 12, 65);
    const v2 = new PIXI.Text({ text: String(node.priority), style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v2.position.set(l2.x + l2.width + 2, 65);
    c.addChild(l2); c.addChild(v2);

    // Progress Text
    const v3 = new PIXI.Text({ text: `${node.progress}%`, style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v3.anchor.set(1, 0);
    v3.position.set(w - 12, 65);
    c.addChild(v3);
    
    // Progress Bar
    const barBg = new PIXI.Graphics();
    barBg.roundRect(12, 85, w - 24, 4, 2);
    barBg.fill({ color: 0x374151, alpha: 0.5 });
    c.addChild(barBg);
    
    const barFill = new PIXI.Graphics();
    barFill.roundRect(12, 85, (w - 24) * (node.progress / 100), 4, 2);
    barFill.fill({ color: colorHex });
    c.addChild(barFill);

    return c;
}
```

## File: src/engine/visuals/PixiMiniCard.ts
```typescript
import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { getTypeIcon, truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';

export function createPixiMiniCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    const { w, h, r } = CARD_DIMENSIONS.MINI;
    c.pivot.set(w / 2, h / 2);
    
    const colorHex = getColorHex(node.type);
    
    // Bg
    c.addChild(createCardBg(w, h, r));
    
    // Left Edge
    c.addChild(createMaskedBar(w, h, r, colorHex, true));
    
    // Icon
    const icon = new PIXI.Text({
        text: getTypeIcon(node.type),
        style: { ...TEXT_STYLES.ICON, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    icon.position.set(16, h/2 - 9); // pl-4 (16px) + gap
    c.addChild(icon);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 14),
        style: TEXT_STYLES.NAME_MINI,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(38, 8);
    c.addChild(name);
    
    // Type Label
    const type = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TEXT_STYLES.TYPE_MONO, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    type.position.set(38, 26);
    c.addChild(type);
    
    // Status Dot
    const dot = new PIXI.Graphics();
    dot.circle(w - 12, h/2, 3);
    dot.fill({ color: colorHex });
    c.addChild(dot);
    
    return c;
}
```

## File: src/utils/helpers.ts
```typescript
import { COLORS } from './constants';

export function getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
        project: '◆',
        task: '▣',
        person: '●',
        milestone: '★',
        blocker: '⚠'
    };
    return icons[type] || '●';
}

export function truncate(str: string, len: number): string {
    return str.length > len ? str.slice(0, len) + '…' : str;
}

export function lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}

export function getHashColor(str: string, colors: number[] = [COLORS.project, COLORS.task, COLORS.person, COLORS.milestone, COLORS.blocker]): number {
    let hash = 0;
    for (let j = 0; j < str.length; j++) hash = str.charCodeAt(j) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

// Monotone Chain Convex Hull Algorithm
export function getConvexHull(points: {x: number, y: number}[]): {x: number, y: number}[] {
    points.sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);

    const cross = (o: {x: number, y: number}, a: {x: number, y: number}, b: {x: number, y: number}) => {
        return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    };

    const lower: {x: number, y: number}[] = [];
    for (const p of points) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper: {x: number, y: number}[] = [];
    for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }

    upper.pop();
    lower.pop();
    return lower.concat(upper);
}

export function getColorHex(type: string): number {
    return (COLORS as any)[type] || COLORS.task;
}

export function getColorString(type: string): string {
    const hex = getColorHex(type);
    return `#${hex.toString(16).padStart(6, '0')}`;
}
```

## File: src/types.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  type: NodeType;
  status: NodeStatus;
  name: string;
  priority: number;
  progress: number;
  assignees: number;
  heat: number;
  groupId?: string;
  [key: string]: any;
}

export interface EdgeData {
  source: number; // Index in nodes array
  target: number; // Index in nodes array
  strength: number;
}

export interface GroupStats {
  totalNodes: number;
  avgProgress: number;
  avgHeat: number;
}

export interface GroupData {
  id: string;
  name: string;
  color: number; // Hex color
  stats?: GroupStats;
  [key: string]: any;
}

export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
  groups: GroupData[];
}

export interface PhysicsConfig {
  gravity: number;
  friction: number;
  repulsion: number;
  stiffness: number;
  collisionRadius: number;
  groupingForce: number;
  groupDistance: number;
  orbitSpeed: number;
}

export type GroupingField = 'type' | 'status' | 'priority' | 'groupId';

export type RenderMode = 'react' | 'pixi';

export interface CardScaleConfig {
  mini: number;
  full: number;
}

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}
```

## File: src/engine/systems/CameraSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { ZoomLevelDef } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';

export class CameraSystem {
    public worldContainer: PIXI.Container;
    private app: PIXI.Application;

    currentZoom: number = 0.5;
    lastLevelName = '';

    trackingNodeId: string | number | null = null;
    trackingBounds: { nodeIds: (string | number)[], edges: any[] } | null = null;

    // GSAP Ticker reference for tracking
    private tickListener: ((time: number, deltaTime: number, frame: number) => void) | null = null;
    private getNodePos: ((id: string | number) => {x: number, y: number} | undefined) | null = null;
    private getAllNodes: (() => any[]) | null = null;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
    }

    init() {
        // Initial set
        this.worldContainer.scale.set(0.5);
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        this.currentZoom = 0.5;
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        const newZoom = Math.max(0.1, Math.min(5, zoom));
        if (Math.abs(newZoom - this.currentZoom) < 0.001) return;

        // Determine pivot point in world space
        const worldPointX = (centerX - this.worldContainer.x) / this.currentZoom;
        const worldPointY = (centerY - this.worldContainer.y) / this.currentZoom;

        // Stop tracking if manually zooming (optional preference, but cleaner)
        this.stopTracking();

        // Kill any existing zoom tweens to avoid conflicts
        gsap.killTweensOf(this, 'currentZoom');

        gsap.to(this, {
            currentZoom: newZoom,
            duration: 0.6,
            ease: "power2.out",
            onUpdate: () => {
                this.worldContainer.scale.set(this.currentZoom);
                this.worldContainer.x = centerX - worldPointX * this.currentZoom;
                this.worldContainer.y = centerY - worldPointY * this.currentZoom;
                this.syncZoomLevel();
            }
        });
    }

    zoomIn() { this.setZoom(this.currentZoom * 1.5); }
    zoomOut() { this.setZoom(this.currentZoom * 0.7); }

    fitView() {
        // Reset zoom and center at (0,0) world coordinates
        this.stopTracking();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        // Parallel animations for zoom and position
        gsap.to(this, {
            currentZoom: 0.5,
            duration: 0.8,
            ease: "power2.inOut",
            onUpdate: () => {
                this.worldContainer.scale.set(this.currentZoom);
                this.syncZoomLevel();
            }
        });

        gsap.to(this.worldContainer, {
            x: centerX,
            y: centerY,
            duration: 0.8,
            ease: "power2.inOut"
        });
    }

    fitToFocusedNode(nodeId: string | number, nodes: any[], edges: any[]) {
        // Find the focused node
        const focusedNode = nodes.find(n => n.id === nodeId);
        if (!focusedNode) return;

        this.stopTracking();

        // Find all connected node indices and IDs
        const connectedIndices = new Set<number>();
        const focusedIndex = nodes.findIndex(n => n.id === nodeId);
        
        edges.forEach(edge => {
            if (edge.source === focusedIndex) {
                connectedIndices.add(edge.target);
            }
            if (edge.target === focusedIndex) {
                connectedIndices.add(edge.source);
            }
        });

        // Collect all node IDs to track (focused + connected)
        const nodeIdsToTrack: (string | number)[] = [nodeId];
        connectedIndices.forEach(idx => {
            const node = nodes[idx];
            if (node) {
                nodeIdsToTrack.push(node.id);
            }
        });

        // Set up bounds tracking with the node IDs
        this.trackingBounds = {
            nodeIds: nodeIdsToTrack,
            edges: edges
        };

        // Start the tracking ticker if not already running
        if (!this.tickListener) {
            this.tickListener = this.updateTracking.bind(this);
            gsap.ticker.add(this.tickListener);
        }
    }

    panTo(x: number, y: number) {
        this.stopTracking();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        const targetX = centerX - x * this.currentZoom;
        const targetY = centerY - y * this.currentZoom;

        gsap.to(this.worldContainer, {
            x: targetX,
            y: targetY,
            duration: 0.8,
            ease: "power2.out"
        });
    }

    trackNode(nodeId: string | number | null) {
        if (nodeId !== null) {
            // Kill manual pan tweens
            gsap.killTweensOf(this.worldContainer);
            
            this.trackingNodeId = nodeId;
            
            // Start ticker if not running
            if (!this.tickListener) {
                this.tickListener = this.updateTracking.bind(this);
                gsap.ticker.add(this.tickListener);
            }
        } else {
            this.stopTracking();
        }
    }

    stopTracking() {
        this.trackingNodeId = null;
        this.trackingBounds = null;
        if (this.tickListener) {
            gsap.ticker.remove(this.tickListener);
            this.tickListener = null;
        }
    }

    registerNodePositionGetter(fn: (id: string | number) => {x: number, y: number} | undefined) {
        this.getNodePos = fn;
    }

    registerAllNodesGetter(fn: () => any[]) {
        this.getAllNodes = fn;
    }

    private updateTracking() {
        // Track bounds (fit to area with connected nodes)
        if (this.trackingBounds && this.getAllNodes) {
            const allNodes = this.getAllNodes();
            const { nodeIds } = this.trackingBounds;

            // Calculate current bounds
            let minX = Infinity, maxX = -Infinity;
            let minY = Infinity, maxY = -Infinity;
            let foundAny = false;

            nodeIds.forEach(id => {
                const node = allNodes.find(n => n.id === id);
                if (node) {
                    foundAny = true;
                    minX = Math.min(minX, node.x);
                    maxX = Math.max(maxX, node.x);
                    minY = Math.min(minY, node.y);
                    maxY = Math.max(maxY, node.y);
                }
            });

            if (!foundAny) return;

            // Add padding
            const padding = 200;
            minX -= padding;
            maxX += padding;
            minY -= padding;
            maxY += padding;

            const boundsWidth = maxX - minX;
            const boundsHeight = maxY - minY;
            const centerWorldX = (minX + maxX) / 2;
            const centerWorldY = (minY + maxY) / 2;

            // Calculate target zoom
            const screenW = this.app.screen.width;
            const screenH = this.app.screen.height;
            const viewportMargin = 0.8;
            const targetZoomX = (screenW * viewportMargin) / boundsWidth;
            const targetZoomY = (screenH * viewportMargin) / boundsHeight;
            const targetZoom = Math.max(0.1, Math.min(5, Math.min(targetZoomX, targetZoomY)));

            // Calculate target position
            const centerX = screenW / 2;
            const centerY = screenH / 2;
            const targetWCX = centerX - centerWorldX * targetZoom;
            const targetWCY = centerY - centerWorldY * targetZoom;

            // Smooth lerp for both position and zoom
            const lerp = 0.08;
            this.currentZoom += (targetZoom - this.currentZoom) * lerp;
            this.worldContainer.scale.set(this.currentZoom);
            this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
            this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;
            this.syncZoomLevel();
            
            return;
        }

        // Track single node (original behavior)
        if (this.trackingNodeId && this.getNodePos) {
            const pos = this.getNodePos(this.trackingNodeId);
            if (pos) {
                const screenW = this.app.screen.width;
                const screenH = this.app.screen.height;
                const targetWCX = (screenW / 2) - pos.x * this.currentZoom;
                const targetWCY = (screenH / 2) - pos.y * this.currentZoom;

                const lerp = 0.1;
                this.worldContainer.x += (targetWCX - this.worldContainer.x) * lerp;
                this.worldContainer.y += (targetWCY - this.worldContainer.y) * lerp;
            }
        }
    }

    pan(dx: number, dy: number) {
        if (dx === 0 && dy === 0) return;
        this.stopTracking();
        // Kill automated movements
        gsap.killTweensOf(this.worldContainer);
        this.worldContainer.x += dx;
        this.worldContainer.y += dy;
    }

    throwMomentum(vx: number, vy: number) {
        this.stopTracking();
        gsap.to(this.worldContainer, {
            x: `+=${vx * 10}`,
            y: `+=${vy * 10}`,
            duration: 0.8,
            ease: "power2.out"
        });
    }

    getCurrentZoomLevelDef(): ZoomLevelDef {
        for (const def of Object.values(ZOOM_LEVELS)) {
            if (this.currentZoom >= def.min && this.currentZoom < def.max) {
                return def;
            }
        }
        return ZOOM_LEVELS.CARDS_FULL;
    }
    
    syncZoomLevel() {
        const currentLevelDef = this.getCurrentZoomLevelDef();
        if (currentLevelDef.name !== this.lastLevelName) {
            this.lastLevelName = currentLevelDef.name;
            useGraphStore.getState().setZoomLevel(this.currentZoom);
        }
    }
    
    getWorldTransform() {
        return { x: this.worldContainer.x, y: this.worldContainer.y, scale: this.worldContainer.scale.x };
    }

    isBoundsTrackingActive(): boolean {
        return this.trackingBounds !== null;
    }
}
```

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, RenderMode, CardScaleConfig } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';

export class RenderSystem {
    // Containers & Graphics
    app: PIXI.Application;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    guidesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;

    // Visual State
    nodeSprites: PIXI.Container[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';
    cardScale: CardScaleConfig = { mini: 1.0, full: 1.0 };

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, { 
        x: number, 
        y: number, 
        radius: number,
        scale: number, // 0 to 1 multiplier for entrance/exit
        isExiting: boolean
    }> = new Map();

    // Guide/Navigation State
    private activeGuides: PIXI.Container[] = [];
    private guidePool: PIXI.Container[] = [];
    private onNavigate: ((targetId: string | number) => void) | null = null;

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;

        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.guidesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();

        this.edgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();

        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.guidesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.groupLabels);

        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
    }

    setNavigationHandler(handler: (targetId: string | number) => void) {
        this.onNavigate = handler;
    }

    private getGuideFromPool(): PIXI.Container {
        let guide = this.guidePool.pop();
        if (!guide) {
            guide = new PIXI.Container();
            guide.eventMode = 'static';
            guide.cursor = 'pointer';

            // Hit Area / Background
            const bg = new PIXI.Graphics();
            bg.circle(0, 0, 11);
            bg.fill({ color: COLORS.bgLight, alpha: 1 });
            bg.stroke({ color: COLORS.edgeActive, width: 2 });
            guide.addChild(bg);

            // Arrow Icon
            const arrow = new PIXI.Graphics();
            arrow.moveTo(-3, -4);
            arrow.lineTo(5, 0);
            arrow.lineTo(-3, 4);
            arrow.stroke({ color: COLORS.guide, width: 2, cap: 'round', join: 'round' });
            guide.addChild(arrow);

            // Use pointertap for reliable click detection
            guide.on('pointertap', (e) => {
                e.stopPropagation();
                const targetId = (guide as any).targetId;
                if (this.onNavigate && targetId !== undefined) {
                    this.onNavigate(targetId);
                }
            });
        }
        guide.visible = true;
        guide.alpha = 0; // Fade in
        return guide;
    }

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupVisuals.clear();
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        data.nodes.forEach((node, index) => {
            const sprite = this.createNodeSprite(node, index, onHover);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });
    }

    createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void) {
        const container = new PIXI.Container();
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Start invisible/small for entrance animation
        container.scale.set(0);

        (container as any).nodeData = node;
        (container as any).nodeIndex = index;

        // Level 1: Heat dot
        const heatDot = new PIXI.Graphics();
        const heatColor = lerpColor(COLORS.heatLow, COLORS.heatHigh, node.heat);
        heatDot.circle(0, 0, 8);
        heatDot.fill({ color: heatColor, alpha: 0.8 });
        heatDot.label = 'heatDot';
        container.addChild(heatDot);

        // Level 2: Glow dot
        const glowDot = new PIXI.Graphics();
        glowDot.circle(0, 0, 16);
        glowDot.fill({ color: (COLORS as any)[node.type], alpha: 0.6 });
        glowDot.circle(0, 0, 12);
        glowDot.fill({ color: (COLORS as any)[node.type], alpha: 0.9 });
        glowDot.label = 'glowDot';
        glowDot.visible = false;
        container.addChild(glowDot);

        // Level 3: Badge
        const badge = new PIXI.Container();
        const badgeGfx = new PIXI.Graphics();
        const badgeRadius = 24;
        const badgeColor = (COLORS as any)[node.type];

        // Background Circle
        badgeGfx.circle(0, 0, badgeRadius);
        badgeGfx.fill({ color: COLORS.bgLight });

        // Progress Track (Dimmed) & Value (Active)
        badgeGfx.stroke({ color: badgeColor, width: 3, alpha: 0.2 }); // Track

        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + ((Math.PI * 2) * (node.progress / 100));

        if (node.progress > 0) {
            badgeGfx.beginPath();
            badgeGfx.arc(0, 0, badgeRadius, startAngle, endAngle);
            badgeGfx.stroke({ color: badgeColor, width: 3, cap: 'round' });
        }

        badge.addChild(badgeGfx);

        const badgeIcon = new PIXI.Text({
            text: getTypeIcon(node.type),
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 22,
                fill: badgeColor,
            },
            resolution: window.devicePixelRatio * 2
        });
        badgeIcon.anchor.set(0.5);
        badge.addChild(badgeIcon); // Add text on top of graphics

        badge.label = 'badge';
        badge.visible = false;
        container.addChild(badge);

        // Selection ring (Moved before cards so it renders behind them)
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

        // Level 4: Pixi Mini Card (Hidden by default)
        const miniCard = createPixiMiniCard(node);
        miniCard.label = 'miniCard';
        miniCard.scale.set(this.cardScale.mini);
        miniCard.visible = false;
        container.addChild(miniCard);

        // Level 5: Pixi Full Card (Hidden by default)
        const fullCard = createPixiFullCard(node);
        fullCard.label = 'fullCard';
        fullCard.scale.set(this.cardScale.full);
        fullCard.visible = false;
        container.addChild(fullCard);

        container.on('pointerover', () => {
            onHover(node.id);
            this.animateHover(container, true);
        });
        container.on('pointerout', () => {
            onHover(null);
            this.animateHover(container, false);
        });

        // Entrance Animation
        gsap.to(container.scale, {
            x: 1, y: 1,
            duration: 0.6,
            ease: "back.out(1.7)",
            delay: Math.random() * 0.3 // Stagger slightly
        });

        return container;
    }

    animateHover(container: PIXI.Container, isHovered: boolean) {
        // Don't animate hidden/hiding nodes
        if ((container as any).isHiding) return;
        if (container.scale.x < 0.01) return;

        gsap.to(container.scale, {
            x: isHovered ? 1.2 : 1.0,
            y: isHovered ? 1.2 : 1.0,
            duration: 0.3,
            ease: "back.out(2)"
        });
    }

    setRenderMode(mode: RenderMode, cameraSystem?: CameraSystem) {
        this.renderMode = mode;
        // Force refresh if we have a camera (either passed or cached)
        const cam = cameraSystem || this.lastCameraSystem;
        if (cam) {
            // Reset cache to force update
            this.lastDetailLevel = -1;
            this.updateDetailLevel(cam, true);
        }
    }

    syncSprites(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];
                sprite.x = node.x;
                sprite.y = node.y;
            }
        });
    }

    updateVisibility(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            const sprite = this.nodeSprites[i];
            if (!sprite) return;

            const shouldBeVisible = !(node as any)._isHidden;
            
            if (shouldBeVisible) {
                if (!sprite.visible || (sprite as any).isHiding) {
                    sprite.visible = true;
                    (sprite as any).isHiding = false;
                    sprite.eventMode = 'static';
                    gsap.to(sprite.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(1.7)", overwrite: 'auto' });
                }
            } else {
                if (sprite.visible && !(sprite as any).isHiding) {
                    (sprite as any).isHiding = true;
                    sprite.eventMode = 'none'; // Disable interactions immediately
                    gsap.to(sprite.scale, { 
                        x: 0, y: 0, 
                        duration: 0.3, 
                        ease: "power2.in", 
                        overwrite: 'auto',
                        onComplete: () => { if ((sprite as any).isHiding) sprite.visible = false; } 
                    });
                }
            }
        });
    }

    updateCardScale(scale: CardScaleConfig) {
        this.cardScale = scale;
        // Update existing sprites
        this.nodeSprites.forEach(sprite => {
            const mini = sprite.getChildByLabel('miniCard');
            const full = sprite.getChildByLabel('fullCard');
            if (mini) mini.scale.set(scale.mini);
            if (full) full.scale.set(scale.full);
        });
        // Re-calculate hit areas immediately
        if (this.lastCameraSystem) this.updateDetailLevel(this.lastCameraSystem, true);
    }

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: any[]) {
        this.connectedNodes.clear();

        // Return old guides to pool
        this.activeGuides.forEach(g => {
            g.visible = false;
            g.removeAllListeners('pointerover');
            this.guidePool.push(g);
        });
        this.activeGuides = [];
        this.guidesContainer.removeChildren();

        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        if (selectedId !== null) {
            const index = nodes.findIndex(n => n.id === selectedId);
            if (index !== -1) {
                this.selectedNodeSprite = this.nodeSprites[index];
                this.connectedNodes.add(index);
                edges.forEach(edge => {
                    if (edge.source === index) this.connectedNodes.add(edge.target);
                    else if (edge.target === index) this.connectedNodes.add(edge.source);
                });

                // Create guides for connected nodes
                edges.forEach(edge => {
                    let targetIndex = -1;
                    if (edge.source === index) targetIndex = edge.target;
                    else if (edge.target === index) targetIndex = edge.source;

                    if (targetIndex !== -1) {
                        const targetNode = nodes[targetIndex];
                        // Don't show guides to hidden nodes
                        if ((targetNode as any)._isHidden) return;

                        const guide = this.getGuideFromPool();
                        (guide as any).targetIndex = targetIndex;
                        (guide as any).targetId = targetNode.id;
                        (guide as any).sourceIndex = index;

                        this.guidesContainer.addChild(guide);
                        this.activeGuides.push(guide);

                        // Fade in animation
                        gsap.to(guide, { alpha: 1, duration: 0.3, delay: 0.1 });
                    }
                });
            }
        }

        if (hoveredId !== null) {
            const index = nodes.findIndex(n => n.id === hoveredId);
            if (index !== -1) {
                this.hoveredNodeSprite = this.nodeSprites[index];
            }
        }

        // Force update detail to refresh dimming state
        if (this.lastCameraSystem) {
            this.updateDetailLevel(this.lastCameraSystem, true);
        }
    }

    render(data: GraphData, groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        this.drawGroups(groupSystem, cameraSystem, isGroupingEnabled);
        this.drawEdges(data, cameraSystem);
        this.syncGuides(data.nodes);
        this.updateDetailLevel(cameraSystem);
    }

    resetNodeVisuals() {
        this.nodeSprites.forEach(sprite => {
            if (!sprite.visible || (sprite as any).isHiding) return;
            
            // Pop effect: Scale to 0 then back to 1
            gsap.killTweensOf(sprite.scale);
            sprite.scale.set(0);
            
            gsap.to(sprite.scale, {
                x: 1, y: 1,
                duration: 0.5,
                delay: Math.random() * 0.15,
                ease: "back.out(1.5)"
            });
        });
    }

    private drawGroups(groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        if (!isGroupingEnabled) {
            this.groupsGraphics.clear();
            this.groupLabels.visible = false;
            this.groupVisuals.clear();
            this.groupTextMap.forEach(l => l.visible = false);
            return;
        }
        this.groupLabels.visible = true;
        this.groupsGraphics.clear();
        const zoomLevel = cameraSystem.getCurrentZoomLevelDef();

        const currentIds = new Set<string>();

        // 1. Sync Computed Groups -> Visuals (Enter & Update)
        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;
            currentIds.add(group.id);

            let visual = this.groupVisuals.get(group.id);
            if (!visual) {
                // ENTER: "Blackhole" open
                visual = { 
                    x: group.x, 
                    y: group.y, 
                    radius: group.radius, 
                    scale: 0, 
                    isExiting: false 
                };
                this.groupVisuals.set(group.id, visual);
            }

            if (visual.isExiting) {
                visual.isExiting = false;
                gsap.killTweensOf(visual);
            }

            // Persist color/label data on visual for exit phase
            (visual as any)._color = group.color;
            (visual as any)._label = group.label;
            (visual as any)._count = group.nodes.length;

            gsap.to(visual, {
                x: group.x,
                y: group.y,
                radius: group.radius,
                scale: 1,
                duration: 0.6,
                overwrite: 'auto',
                ease: "back.out(0.6)"
            });
        });

        // 2. Handle Exits
        this.groupVisuals.forEach((visual, id) => {
            if (!currentIds.has(id) && !visual.isExiting) {
                visual.isExiting = true;
                // EXIT: "Blackhole" close
                gsap.to(visual, {
                    scale: 0,
                    duration: 0.4,
                    ease: "back.in(0.6)",
                    onComplete: () => {
                        this.groupVisuals.delete(id);
                        const label = this.groupTextMap.get(id);
                        if (label) label.visible = false;
                    }
                });
            }
        });

        // 3. Draw Active Visuals
        this.groupVisuals.forEach((visual, id) => {
            if (visual.scale < 0.01) return;

            const color = (visual as any)._color || COLORS.project;
            const labelText = (visual as any)._label || id;
            const count = (visual as any)._count || 0;

            const r = visual.radius * visual.scale;
            const alphaScale = visual.scale;

            const alpha = (zoomLevel.detail >= 4 ? 0.03 : 0.08) * alphaScale;
            const borderAlpha = (zoomLevel.detail >= 4 ? 0.08 : 0.2) * alphaScale;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(visual.x, visual.y, r);
            this.groupsGraphics.fill({ color, alpha });
            this.groupsGraphics.stroke({ color, width: 2, alpha: borderAlpha });
            this.groupsGraphics.stroke({ color, width: r * 0.1, alpha: 0.03 * alphaScale });
            this.groupsGraphics.closePath();

            let label = this.groupTextMap.get(id);
            if (!label) {
                label = new PIXI.Text({
                    text: '',
                    style: {
                        fontFamily: 'SF Mono, monospace',
                        fontSize: 14,
                        fill: color,
                        fontWeight: 'bold',
                        letterSpacing: 1,
                        align: 'center'
                    },
                    resolution: window.devicePixelRatio * 2
                });
                label.anchor.set(0.5);
                this.groupLabels.addChild(label);
                this.groupTextMap.set(id, label);
            }

            label.visible = true;
            label.style.fill = color;
            label.x = visual.x;
            label.y = visual.y - r - 20;
            label.text = `${labelText.toUpperCase()}\n${count}`;
            label.alpha = (zoomLevel.detail === 5 ? 0.15 : 0.9) * alphaScale;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem) {
        this.edgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if ((source as any)._isHidden || (target as any)._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && ((this.selectedNodeSprite as any).nodeIndex === edge.source || (this.selectedNodeSprite as any).nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && ((this.hoveredNodeSprite as any).nodeIndex === edge.source || (this.hoveredNodeSprite as any).nodeIndex === edge.target));

            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;

            this.edgesGraphics.moveTo(source.x, source.y);
            this.edgesGraphics.lineTo(target.x, target.y);
            this.edgesGraphics.stroke({ color, width, alpha });
        });
    }

    private syncGuides(nodes: NodeData[]) {
        if (this.activeGuides.length === 0) return;

        const offsetDist = 90; // Increased distance from center

        this.activeGuides.forEach(guide => {
            const source = nodes[(guide as any).sourceIndex];
            const target = nodes[(guide as any).targetIndex];

            if (!source || !target) return;

            const angle = Math.atan2(target.y - source.y, target.x - source.x);

            guide.x = source.x + Math.cos(angle) * offsetDist;
            guide.y = source.y + Math.sin(angle) * offsetDist;
            guide.rotation = angle;
        });
    }

    private updateDetailLevel(cameraSystem: CameraSystem, forceUpdate = false) {
        this.lastCameraSystem = cameraSystem;
        const level = cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const currentZoom = cameraSystem.currentZoom;
        const usePixiCards = this.renderMode === 'pixi';

        // Check if anything significant changed to warrant a GSAP dispatch
        // We check detail level, render mode, and per-node focus changes
        const detailChanged = detail !== this.lastDetailLevel;
        const modeChanged = this.renderMode !== this.lastRenderMode;

        if (!detailChanged && !modeChanged && !forceUpdate) {
            // Light update: Just selection rings and hit areas if needed (usually cheap)
            this.updateSelectionRings(currentZoom);
            return;
        }

        this.lastDetailLevel = detail;
        this.lastRenderMode = this.renderMode;

        // Determine Hit Area once per level
        let currentHitArea: PIXI.Circle | PIXI.Rectangle;
        if (detail <= 3) {
            const radius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
            currentHitArea = new PIXI.Circle(0, 0, radius);
        } else if (detail === 4) {
            const { w, h } = { w: CARD_DIMENSIONS.MINI.w * this.cardScale.mini, h: CARD_DIMENSIONS.MINI.h * this.cardScale.mini };
            currentHitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
        } else {
            const { w, h } = { w: CARD_DIMENSIONS.FULL.w * this.cardScale.full, h: CARD_DIMENSIONS.FULL.h * this.cardScale.full };
            currentHitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
        }

        this.nodeSprites.forEach((sprite, index) => {
            sprite.hitArea = currentHitArea;

            // Check focus state change
            const isFocused = this.isNodeFocused(index);
            const focusAlpha = isFocused ? 1.0 : 0.15;

            // Only update if focus changed or global level changed
            // For now, since we have GSAP, we can just fire "to" tweens, GSAP handles overwrites efficiently.

            const heatDot = sprite.getChildByLabel('heatDot')!;
            const glowDot = sprite.getChildByLabel('glowDot')!;
            const badge = sprite.getChildByLabel('badge')!;
            const miniCard = sprite.getChildByLabel('miniCard')!;
            const fullCard = sprite.getChildByLabel('fullCard')!;

            // Standard levels
            const targetHeat = detail === 1 ? focusAlpha : 0;
            const targetGlow = detail === 2 ? focusAlpha : 0;
            const targetBadge = detail === 3 ? focusAlpha : 0;

            // Card levels (Only if using Pixi mode)
            const targetMini = (detail === 4 && usePixiCards) ? focusAlpha : 0;
            const targetFull = (detail === 5 && usePixiCards) ? focusAlpha : 0;

            const animateChild = (child: PIXI.Container, target: number) => {
                const isVisible = target > 0.01;

                // If aiming for invisible and already invisible, skip
                if (!isVisible && child.alpha < 0.01) {
                    child.visible = false;
                    return;
                }

                // If appearing, make visible immediately
                if (isVisible) child.visible = true;

                gsap.to(child, {
                    alpha: target,
                    duration: 0.4,
                    overwrite: 'auto',
                    onComplete: () => {
                        if (target < 0.01) child.visible = false;
                    }
                });
            };

            animateChild(heatDot, targetHeat);
            animateChild(glowDot, targetGlow);
            animateChild(badge, targetBadge);
            animateChild(miniCard, targetMini);
            animateChild(fullCard, targetFull);
        });

        this.updateSelectionRings(currentZoom);
    }

    private updateSelectionRings(currentZoom: number) {
        this.nodeSprites.forEach((sprite) => {
            const selectionRing = sprite.getChildByLabel('selectionRing') as PIXI.Graphics;
            if (sprite === this.selectedNodeSprite || sprite === this.hoveredNodeSprite) {
                selectionRing.visible = true;
                const ringSize = this.getInterpolatedRingSize(currentZoom);
                selectionRing.clear();
                selectionRing.circle(0, 0, ringSize);
                selectionRing.stroke({
                    color: sprite === this.selectedNodeSprite ? COLORS.project : COLORS.textMuted,
                    width: 2,
                    alpha: 0.6
                });
            } else {
                selectionRing.visible = false;
            }
        });
    }

    public isNodeFocused(nodeIndex: number): boolean {
        if (!this.selectedNodeSprite) return true;
        return this.connectedNodes.has(nodeIndex);
    }

    private getInterpolatedRingSize(zoom: number): number {
        const zoomPoints = [
            { zoom: 0.1, size: 15 },
            { zoom: 0.25, size: 25 },
            { zoom: 0.5, size: 35 },
            { zoom: 1.0, size: 60 },
            { zoom: 2.0, size: 90 },
            { zoom: 5.0, size: 120 },
        ];

        for (let i = 0; i < zoomPoints.length - 1; i++) {
            if (zoom >= zoomPoints[i].zoom && zoom < zoomPoints[i + 1].zoom) {
                const t = (zoom - zoomPoints[i].zoom) / (zoomPoints[i + 1].zoom - zoomPoints[i].zoom);
                return zoomPoints[i].size + (zoomPoints[i + 1].size - zoomPoints[i].size) * t;
            }
        }
        return zoom < zoomPoints[0].zoom ? zoomPoints[0].size : zoomPoints[zoomPoints.length - 1].size;
    }
}
```

## File: src/components/WorkforceGraph.tsx
```typescript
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
    
    // Filter syncing is now managed internally by the GraphEngine via store subscription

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
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig } from '../types';
import { ZOOM_LEVELS } from '../utils/constants';
import type { GraphEngine } from '../engine/GraphEngine';

interface GraphState {
  // Data
  data: GraphData;
  setData: (data: GraphData) => void;

  // Engine Reference
  engine: GraphEngine | null;
  setEngine: (engine: GraphEngine | null) => void;

  // Viewport State
  zoomLevel: number;
  currentLevelDef: ZoomLevelDef;
  setZoomLevel: (level: number) => void;
  
  // Visual Sync
  visualVersion: number;
  triggerVisualUpdate: () => void;

  // Selection & Interaction
  selectedNodeId: string | number | null;
  hoveredNodeId: string | number | null;
  setSelectedNode: (id: string | number | null) => void;
  setHoveredNode: (id: string | number | null) => void;

  // Controls
  isGroupingEnabled: boolean;
  toggleGrouping: () => void;
  isTunnelVisionEnabled: boolean;
  toggleTunnelVision: () => void;
  renderMode: import('../types').RenderMode;
  setRenderMode: (mode: import('../types').RenderMode) => void;
  activePanel: 'none' | 'settings' | 'filters';
  setActivePanel: (panel: 'none' | 'settings' | 'filters') => void;

  // Physics & Advanced Controls
  physicsConfig: PhysicsConfig;
  groupingField: GroupingField;
  setPhysicsConfig: (config: Partial<PhysicsConfig>) => void;
  setGroupingField: (field: GroupingField) => void;
  
  // Card Settings
  cardScale: CardScaleConfig;
  setCardScale: (scale: Partial<CardScaleConfig>) => void;

  // Engine Actions (Proxies)
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  fitToFocusedNode: () => void;
}

const withEngine = (get: () => GraphState, fn: (engine: GraphEngine) => void) => {
    const engine = get().engine;
    if (engine) fn(engine);
};

export const useGraphStore = create<GraphState>((set, get) => ({
  data: { nodes: [], edges: [], groups: [] },
  
  setData: (data) => {
    set({ data });
    withEngine(get, (e) => e.setData(data));
  },

  engine: null,
  setEngine: (engine) => set({ engine }),

  zoomLevel: 0.5,
  currentLevelDef: ZOOM_LEVELS.BADGES, // Default
  setZoomLevel: (level) => {
    // Calculate new level definition
    let currentDef = ZOOM_LEVELS.CARDS_FULL;
    for (const def of Object.values(ZOOM_LEVELS)) {
        if (level >= def.min && level < def.max) {
            currentDef = def;
            break;
        }
    }
    set({ zoomLevel: level, currentLevelDef: currentDef });
  },

  visualVersion: 0,
  triggerVisualUpdate: () => set((state) => ({ visualVersion: state.visualVersion + 1 })),

  selectedNodeId: null,
  hoveredNodeId: null,
  
  setSelectedNode: (id) => {
    if (get().selectedNodeId === id) return;
    set({ selectedNodeId: id });
    withEngine(get, (e) => e.handleStoreSelectionChange(id));
  },
  
  setHoveredNode: (id) => {
    set({ hoveredNodeId: id });
    withEngine(get, (e) => e.handleStoreHoverChange(id));
  },

  isGroupingEnabled: true,
  toggleGrouping: () => {
    const newState = !get().isGroupingEnabled;
    set({ isGroupingEnabled: newState });
    withEngine(get, (e) => e.setGroupingEnabled(newState));
  },

  isTunnelVisionEnabled: false,
  toggleTunnelVision: () => {
      const nextState = !get().isTunnelVisionEnabled;
      set({ isTunnelVisionEnabled: nextState });
      withEngine(get, (e) => {
          if (nextState && get().selectedNodeId) {
              e.cameraSystem.trackNode(get().selectedNodeId);
          }
      });
  },

  renderMode: 'react',
  setRenderMode: (mode) => {
    set({ renderMode: mode });
    withEngine(get, (e) => e.setRenderMode(mode));
  },

  activePanel: 'none',
  setActivePanel: (panel) => set({ activePanel: panel }),

  physicsConfig: {
    gravity: 0.25,
    friction: 0.85,
    repulsion: 0.8,
    stiffness: 0.05,
    collisionRadius: 80,
    groupingForce: 0.8,
    groupDistance: 100,
    orbitSpeed: 1.0
  },

  groupingField: 'groupId',

  setPhysicsConfig: (config) => {
    set((state) => ({ physicsConfig: { ...state.physicsConfig, ...config } }));
    withEngine(get, (e) => e.updatePhysicsConfig(get().physicsConfig));
  },

  setGroupingField: (field) => {
    set({ groupingField: field });
    withEngine(get, (e) => e.setGroupingField(field));
  },

  cardScale: { mini: 1.0, full: 1.0 },
  
  setCardScale: (scale) => {
    set((state) => ({ cardScale: { ...state.cardScale, ...scale } }));
    withEngine(get, (e) => e.updateCardScale(get().cardScale));
  },

  zoomIn: () => withEngine(get, (e) => e.zoomIn()),
  zoomOut: () => withEngine(get, (e) => e.zoomOut()),
  fitView: () => withEngine(get, (e) => e.fitView()),
  
  fitToFocusedNode: () => {
    const id = get().selectedNodeId;
    if (id) withEngine(get, (e) => e.fitToFocusedNode(id));
  }
}));
```

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig } from '../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { FilterEngine } from './FilterEngine';
import { FilterState } from '../types/filter';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;

    // Systems
    groupSystem: GroupSystem;
    physicsSystem: PhysicsSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    filterEngine: FilterEngine;

    // Data & Config
    graphData: GraphData;
    physicsConfig: PhysicsConfig;
    groupingField: GroupingField = 'groupId';
    isGroupingEnabled: boolean = true;

    // Sync
    public onTick: (() => void) | null = null;
    private unsubscribeFilterStore: (() => void) | null = null;
    private lastFilterState: Partial<FilterState> = {};
    private isInitialized = false;
    private isDestroyed = false;

    // Caching for smart diffing
    private lastVisibleNodeIds: Set<string | number> | null = null;

    constructor(container: HTMLElement) {
        this.container = container;
        this.app = new PIXI.Application();
        this.graphData = { nodes: [], edges: [], groups: [] };

        this.worldContainer = new PIXI.Container();
        this.overlayContainer = new PIXI.Container();

        const state = useGraphStore.getState();
        this.physicsConfig = state.physicsConfig;
        this.groupingField = state.groupingField;
        this.isGroupingEnabled = state.isGroupingEnabled;

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.cameraSystem,
            this.hitTestNode.bind(this)
        );

        // Restore Tunnel Vision state if active
        if (state.isTunnelVisionEnabled) {
            this.setTunnelVision(true);
            if (state.selectedNodeId) {
                this.cameraSystem.trackNode(state.selectedNodeId);
            }
        }

        // Subscribe to Filter Store for automatic updates
        this.unsubscribeFilterStore = useFilterStore.subscribe((state) => {
            if (this.hasFilterStateChanged(state)) {
                this.updateFilters(state);
            }
        });

        // Navigation Handler (Clicking an arrow guide)
        this.renderSystem.setNavigationHandler((targetId) => {
            // Prevent the tap from being registered as a background click
            this.inputSystem.cancelTap();

            // Update Store
            useGraphStore.getState().setSelectedNode(targetId);
        });

        // Register data getter for camera tracking
        this.cameraSystem.registerNodePositionGetter((id) => {
            const n = this.graphData.nodes.find(node => node.id === id);
            return n ? { x: n.x, y: n.y } : undefined;
        });

        // Register all nodes getter for bounds tracking
        this.cameraSystem.registerAllNodesGetter(() => this.graphData.nodes);
    }

    async init(data: GraphData) {
        if (this.isDestroyed) return;

        await this.app.init({
            background: COLORS.bg,
            resizeTo: this.container,
            antialias: true,
            resolution: Math.max(window.devicePixelRatio, 2),
            autoDensity: true,
        });

        if (this.isDestroyed) {
            this.app.destroy(true, { children: true });
            return;
        }

        this.isInitialized = true;
        this.app.canvas.style.width = '100%';
        this.app.canvas.style.height = '100%';
        this.app.canvas.style.touchAction = 'none';
        this.container.appendChild(this.app.canvas);
        this.app.stage.addChild(this.worldContainer);
        // Ensure overlay is always on top
        this.app.stage.addChild(this.overlayContainer);

        // Explicit resize to ensure mobile viewport is caught immediately
        this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);

        this.worldContainer.eventMode = 'static';
        this.overlayContainer.eventMode = 'none'; // Click-through

        this.cameraSystem.init();
        this.setData(data);
        this.inputSystem.bindEvents();
        useGraphStore.getState().setZoomLevel(0.5);

        window.addEventListener('resize', () => {
            if (this.isInitialized) this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;

            this.stepPhysics();

            const edgePan = this.inputSystem.getEdgePanVelocity(this.app.screen.width, this.app.screen.height);

            if (edgePan.x !== 0 || edgePan.y !== 0) {
                // Manual pan overrides other movements
                this.cameraSystem.pan(edgePan.x, edgePan.y);
            }

            // 2. Camera (Now handled via GSAP internal ticker, just sync if needed)
            // Nothing to do here explicitly for camera update

            // 3. Render
            this.renderSystem.syncSprites(this.graphData.nodes);
            this.renderSystem.render(
                this.graphData,
                this.groupSystem,
                this.cameraSystem,
                this.isGroupingEnabled
            );

            this.onTick?.();
        });

        // Force an initial render so Minimap has content to grab immediately
        this.app.render();
    }

    setData(data: GraphData) {
        this.graphData = data;
        this.lastVisibleNodeIds = null; // Reset cache on new data
        this.filterEngine.setData(data);
        this.graphData.nodes.forEach(node => {
            if (typeof node.vx === 'undefined') node.vx = 0;
            if (typeof node.vy === 'undefined') node.vy = 0;
            (node as any).isSleeping = false;
            (node as any)._isHidden = false;
        });

        // Apply current filters immediately to ensure consistency
        this.updateFilters(useFilterStore.getState());

        this.renderSystem.setData(data, (id) => {
            if (this.inputSystem.isDragging) return;

            const state = useGraphStore.getState();
            // If Tunnel Vision is ON and a node is selected, ignore hovers on other nodes
            if (state.isTunnelVisionEnabled && state.selectedNodeId) {
                return;
            }
            state.setHoveredNode(id);
        });

        // Note: updateFilters already calls updateGroupStructure, so we don't need to call it explicitly here
        this.warmup();

        // Initialize counts
        useFilterStore.getState().setVisibleCount(data.nodes.length, data.nodes.length);
    }

    warmup() {
        const originalGravity = this.physicsConfig.gravity;
        const originalFriction = this.physicsConfig.friction;
        this.physicsConfig.gravity = 1.0;
        this.physicsConfig.friction = 0.70;

        for (let i = 0; i < 150; i++) {
            this.stepPhysics();
        }

        this.physicsConfig.gravity = originalGravity;
        this.physicsConfig.friction = originalFriction;
    }

    stepPhysics() {
        this.physicsSystem.applyPhysics(this.graphData, this.groupSystem, this.physicsConfig, this.isGroupingEnabled, this.groupingField);
        this.physicsSystem.resolveCollisions(this.graphData, this.physicsConfig);
        this.groupSystem.applyGroupForces(this.physicsConfig);
    }

    updateGroupStructure(shouldResetVisuals: boolean = false) {
        this.groupSystem.recomputeGroups(
            this.graphData,
            this.groupingField,
            this.isGroupingEnabled,
            this.physicsConfig.collisionRadius
        );

        if (shouldResetVisuals && this.isGroupingEnabled) {
            // Teleport nodes to avoid cross-screen flying and trigger pop-in
            this.groupSystem.computedGroups.forEach(group => {
                group.nodes.forEach(node => {
                    // Random scatter within new group
                    const angle = Math.random() * Math.PI * 2;
                    const r = Math.sqrt(Math.random()) * (group.radius * 0.4);
                    node.x = group.x + Math.cos(angle) * r;
                    node.y = group.y + Math.sin(angle) * r;
                    node.vx = 0;
                    node.vy = 0;
                });
            });
            this.renderSystem.resetNodeVisuals();
        }

        this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        useGraphStore.getState().triggerVisualUpdate();
    }

    private hasFilterStateChanged(state: FilterState): boolean {
        const changed = 
            state.nodeFilters !== this.lastFilterState.nodeFilters ||
            state.edgeFilters !== this.lastFilterState.edgeFilters ||
            state.relationshipDepth !== this.lastFilterState.relationshipDepth ||
            state.depthOrigin !== this.lastFilterState.depthOrigin ||
            state.composition !== this.lastFilterState.composition ||
            state.presets !== this.lastFilterState.presets;

        if (changed) {
            this.lastFilterState = {
                nodeFilters: state.nodeFilters,
                edgeFilters: state.edgeFilters,
                relationshipDepth: state.relationshipDepth,
                depthOrigin: state.depthOrigin,
                composition: state.composition,
                presets: state.presets
            };
        }
        return changed;
    }

    setGroupingEnabled(enabled: boolean) {
        this.isGroupingEnabled = enabled;
        this.updateGroupStructure(true);
    }

    setGroupingField(field: GroupingField) {
        if (this.groupingField === field) return;
        this.groupingField = field;
        this.updateGroupStructure(true);
    }

    setTunnelVision(_enabled: boolean) {
        // Logic moved to camera system or not needed if tracking is GSAP based
        // We can adjust tween duration in CameraSystem if we want 'tight' vs 'loose'
    }

    setRenderMode(mode: import('../types').RenderMode) {
        this.renderSystem.setRenderMode(mode, this.cameraSystem);
    }

    updatePhysicsConfig(config: PhysicsConfig) {
        const prevRadius = this.physicsConfig.collisionRadius;
        this.physicsConfig = config;

        // Only recompute structure if collisionRadius changes (affects group size).
        // Other physics changes (orbit, gravity) are applied continuously.
        if (this.isGroupingEnabled && Math.abs(prevRadius - config.collisionRadius) > 0.1) {
            this.updateGroupStructure(false);
        } else {
            this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        }
    }

    updateCardScale(scale: CardScaleConfig) {
        this.renderSystem.updateCardScale(scale);
    }

    updateFilters(state: FilterState) {
        if (this.isDestroyed) return;

        const { visibleNodes } = this.filterEngine.computeVisibleSet(state);
        const selectedId = useGraphStore.getState().selectedNodeId;
        
        // 1. Construct the Effective Visible Set (Filters + Force-Show Selected)
        const effectiveVisibleSet = new Set(visibleNodes);
        if (selectedId !== null) {
            effectiveVisibleSet.add(selectedId);
        }

        // 2. Smart Diff: If the set of visible nodes hasn't changed, 
        // don't wake up physics or re-compute groups.
        if (this.isVisibleSetEqual(effectiveVisibleSet)) {
            return;
        }
        this.lastVisibleNodeIds = effectiveVisibleSet;

        let visibleCount = 0;
        this.graphData.nodes.forEach(node => {
            // Use the effective set which already includes the selected node logic
            const isHidden = !effectiveVisibleSet.has(node.id);
            
            (node as any)._isHidden = isHidden;
            if (!isHidden) {
                visibleCount++;
                // Only wake up visible nodes to settle new layout
                (node as any).isSleeping = false;
            }
        });

        // Update count in store for UI
        // The subscription guard prevents infinite loops
        useFilterStore.getState().setVisibleCount(visibleCount, this.graphData.nodes.length);

        // Recompute groups because empty groups should disappear
        // No visual reset needed here (standard filtering animation is handled by updateVisibility)
        this.updateGroupStructure(false);

        // Force visual sync immediately (optional, but good for responsiveness)
        this.renderSystem.syncSprites(this.graphData.nodes);
        
        // Handle exit/enter animations for smoother transitions
        this.renderSystem.updateVisibility(this.graphData.nodes);
    }

    getMinimapData() {
        const nodes = this.graphData.nodes.filter(n => (n as any)._isHidden !== true);
        const groups = Array.from(this.groupSystem.computedGroups.values()).filter(g => g.visible);
        return { nodes, groups };
    }

    private isVisibleSetEqual(newSet: Set<string | number>): boolean {
        if (!this.lastVisibleNodeIds) return false;
        if (this.lastVisibleNodeIds.size !== newSet.size) return false;
        
        for (const id of newSet) {
            if (!this.lastVisibleNodeIds.has(id)) return false;
        }
        
        return true;
    }

    hitTestNode(x: number, y: number): string | number | null {
        // Delegate to RenderSystem's sprites via basic hit logic or pass to RenderSystem if complex
        // For now, duplicate basic logic here or move hit logic to RenderSystem?
        // Let's implement hit logic here using camera transform and detail level
        const t = this.cameraSystem.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;

        const level = this.cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const hitPadding = NODE_HIT_RADII.PADDING;
        const scale = useGraphStore.getState().cardScale;

        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            if ((node as any)._isHidden) continue;

            const dx = wx - node.x;
            const dy = wy - node.y;

            let isHit = false;
            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                const { w, h } = CARD_DIMENSIONS.MINI;
                const hw = (w * scale.mini) / 2 + hitPadding;
                const hh = (h * scale.mini) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            } else {
                const { w, h } = CARD_DIMENSIONS.FULL;
                const hw = (w * scale.full) / 2 + hitPadding;
                const hh = (h * scale.full) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            }
            if (isHit) return node.id;
        }
        return null;
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        this.cameraSystem.trackNode(nodeId);

        // Sync Depth Origin to Selection
        // This enables "Focus + Depth" exploration flow
        useFilterStore.getState().setDepthOrigin(nodeId);

        // Selection affects visibility (Force-Show), so we must update filters to ensure selected node is unhidden
        this.updateFilters(useFilterStore.getState());

        this.renderSystem.updateSelectionState(
            nodeId,
            useGraphStore.getState().hoveredNodeId,
            this.graphData.nodes,
            this.graphData.edges
        );
    }

    handleStoreHoverChange(nodeId: string | number | null) {
        this.renderSystem.updateSelectionState(
            useGraphStore.getState().selectedNodeId,
            nodeId,
            this.graphData.nodes,
            this.graphData.edges
        );
    }

    zoomIn() { this.cameraSystem.zoomIn(); }
    zoomOut() { this.cameraSystem.zoomOut(); }
    fitView() { this.cameraSystem.fitView(); }
    fitToFocusedNode(nodeId: string | number) {
        this.cameraSystem.fitToFocusedNode(nodeId, this.graphData.nodes, this.graphData.edges);
    }
    panTo(x: number, y: number) { this.cameraSystem.panTo(x, y); }
    getCurrentZoomLevelDef(): ZoomLevelDef { return this.cameraSystem.getCurrentZoomLevelDef(); }
    getWorldTransform() { return this.cameraSystem.getWorldTransform(); }
    get currentZoom() { return this.cameraSystem.currentZoom; }
    get computedGroups() { return this.groupSystem.computedGroups; }
    isNodeFocusedByIndex(index: number) {
        return this.renderSystem.isNodeFocused(index);
    }

    destroy() {
        if (this.unsubscribeFilterStore) {
            this.unsubscribeFilterStore();
        }
        this.isDestroyed = true;
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```
