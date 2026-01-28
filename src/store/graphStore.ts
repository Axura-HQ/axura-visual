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

export const useGraphStore = create<GraphState>((set, get) => ({
  data: { nodes: [], edges: [], groups: [] },
  
  setData: (data) => {
    set({ data });
    // Sync to engine if it exists
    const engine = get().engine;
    if (engine) {
        engine.setData(data);
    }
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
    if (get().selectedNodeId === id) return; // Prevent loop/redundant updates
    set({ selectedNodeId: id });
    // Notify engine to update visuals
    const engine = get().engine;
    if (engine) {
        engine.handleStoreSelectionChange(id);
    }
  },
  
  setHoveredNode: (id) => {
    set({ hoveredNodeId: id });
    // Notify engine to update visuals
    const engine = get().engine;
    if (engine) {
        engine.handleStoreHoverChange(id);
    }
  },

  isGroupingEnabled: true,
  toggleGrouping: () => {
    const newState = !get().isGroupingEnabled;
    set({ isGroupingEnabled: newState });
    const engine = get().engine;
    if (engine) {
        engine.setGroupingEnabled(newState);
    }
  },

  isTunnelVisionEnabled: false,
  toggleTunnelVision: () => {
      const nextState = !get().isTunnelVisionEnabled;
      set({ isTunnelVisionEnabled: nextState });

      // If turning ON and we have a selection, ensure camera tracks it
      const { engine, selectedNodeId } = get();
      if (engine) {
          engine.setTunnelVision(nextState);

          if (nextState && selectedNodeId) {
              engine.cameraSystem.trackNode(selectedNodeId);
          }
      }
  },

  renderMode: 'react',
  setRenderMode: (mode) => {
    set({ renderMode: mode });
    const engine = get().engine;
    if (engine) {
        engine.setRenderMode(mode);
    }
  },

  activePanel: 'none',
  setActivePanel: (panel) => set({ activePanel: panel }),

  physicsConfig: {
    gravity: 0.25,
    friction: 0.85, // Higher friction (lower value) for better stability
    repulsion: 0.8,
    stiffness: 0.05,
    collisionRadius: 80, // Slightly smaller default to prevent huge spreads
    groupingForce: 0.8,
    groupDistance: 100, // Tighter default group spacing
    orbitSpeed: 1.0
  },

  groupingField: 'groupId',

  setPhysicsConfig: (config) => {
    set((state) => ({ physicsConfig: { ...state.physicsConfig, ...config } }));
    const engine = get().engine;
    if (engine) {
      engine.updatePhysicsConfig(get().physicsConfig);
    }
  },

  setGroupingField: (field) => {
    set({ groupingField: field });
    const engine = get().engine;
    if (engine) {
      engine.setGroupingField(field);
    }
  },

  cardScale: { mini: 1.0, full: 1.0 },
  
  setCardScale: (scale) => {
    set((state) => ({ cardScale: { ...state.cardScale, ...scale } }));
    const engine = get().engine;
    if (engine) {
      engine.updateCardScale(get().cardScale);
    }
  },

  zoomIn: () => {
    const engine = get().engine;
    if (engine) engine.zoomIn();
  },
  
  zoomOut: () => {
    const engine = get().engine;
    if (engine) engine.zoomOut();
  },
  
  fitView: () => {
    const engine = get().engine;
    if (engine) engine.fitView();
  },
  
  fitToFocusedNode: () => {
    const { engine, selectedNodeId } = get();
    if (engine && selectedNodeId) {
      engine.fitToFocusedNode(selectedNodeId);
    }
  }
}));