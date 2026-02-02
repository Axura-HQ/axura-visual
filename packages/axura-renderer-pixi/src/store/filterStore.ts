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

// Generic Reducers
const addItem = <T>(list: T[], item: Omit<T, 'id' | 'enabled'>): { list: T[], id: string } => {
    const id = generateId();
    return { list: [...list, { ...item, id, enabled: true } as unknown as T], id };
};
const removeItem = <T extends { id: string }>(list: T[], id: string) => list.filter(i => i.id !== id);
const toggleItem = <T extends { id: string, enabled: boolean }>(list: T[], id: string) => list.map(i => i.id === id ? { ...i, enabled: !i.enabled } : i);
const updateItem = <T extends { id: string }>(list: T[], id: string, u: Partial<T>) => list.map(i => i.id === id ? { ...i, ...u } : i);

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

    // Node Filters Actions
    addNodeFilter: (f) => {
        const { list, id } = addItem(get().nodeFilters, f);
        set({ nodeFilters: list });
        return id;
    },
    removeNodeFilter: (id) => set(s => ({ nodeFilters: removeItem(s.nodeFilters, id) })),
    toggleNodeFilter: (id) => set(s => ({ nodeFilters: toggleItem(s.nodeFilters, id) })),
    updateNodeFilter: (id, u) => set(s => ({ nodeFilters: updateItem(s.nodeFilters, id, u) })),

    // Edge Filters Actions
    addEdgeFilter: (f) => {
        const { list, id } = addItem(get().edgeFilters, f);
        set({ edgeFilters: list });
        return id;
    },
    removeEdgeFilter: (id) => set(s => ({ edgeFilters: removeItem(s.edgeFilters, id) })),
    toggleEdgeFilter: (id) => set(s => ({ edgeFilters: toggleItem(s.edgeFilters, id) })),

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
