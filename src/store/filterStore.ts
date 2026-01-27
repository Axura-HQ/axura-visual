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

export const useFilterStore = create<FilterStore>((set, get) => ({
    // Initial State
    nodeFilters: [],
    edgeFilters: [],
    relationshipDepth: -1, // Default to all visible (based on Zoom limits)
    depthOrigin: null,
    composition: 'AND',
    presets: [],
    visibleCount: 0,
    totalCount: 0,

    // Node Filters
    addNodeFilter: (filter) => {
        const id = generateId();
        set((state) => ({
            nodeFilters: [
                ...state.nodeFilters,
                { ...filter, id, enabled: true }
            ]
        }));
        return id;
    },

    removeNodeFilter: (id) => {
        set((state) => ({
            nodeFilters: state.nodeFilters.filter(f => f.id !== id)
        }));
    },

    toggleNodeFilter: (id) => {
        set((state) => ({
            nodeFilters: state.nodeFilters.map(f =>
                f.id === id ? { ...f, enabled: !f.enabled } : f
            )
        }));
    },

    updateNodeFilter: (id, updates) => {
        set((state) => ({
            nodeFilters: state.nodeFilters.map(f =>
                f.id === id ? { ...f, ...updates } : f
            )
        }));
    },

    // Edge Filters
    addEdgeFilter: (filter) => {
        const id = generateId();
        set((state) => ({
            edgeFilters: [
                ...state.edgeFilters,
                { ...filter, id, enabled: true }
            ]
        }));
        return id;
    },

    removeEdgeFilter: (id) => {
        set((state) => ({
            edgeFilters: state.edgeFilters.filter(f => f.id !== id)
        }));
    },

    toggleEdgeFilter: (id) => {
        set((state) => ({
            edgeFilters: state.edgeFilters.map(f =>
                f.id === id ? { ...f, enabled: !f.enabled } : f
            )
        }));
    },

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
