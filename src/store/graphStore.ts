import { create } from 'zustand';
import { ZOOM_LEVELS } from '../utils/constants';
import { ZoomLevelDef } from '../types';

interface GraphState {
  zoomLevel: number;
  currentLevelDef: ZoomLevelDef;
  selectedNodeId: string | number | null;
  hoveredNodeId: string | number | null;
  
  setZoomLevel: (level: number) => void;
  setSelectedNode: (id: string | number | null) => void;
  setHoveredNode: (id: string | number | null) => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  zoomLevel: 0.5,
  currentLevelDef: ZOOM_LEVELS.BADGES,
  selectedNodeId: null,
  hoveredNodeId: null,

  setZoomLevel: (level) => {
    let currentDef = ZOOM_LEVELS.CARDS_FULL;
    for (const def of Object.values(ZOOM_LEVELS)) {
        if (level >= def.min && level < def.max) {
            currentDef = def;
            break;
        }
    }
    set({ zoomLevel: level, currentLevelDef: currentDef });
  },
  
  setSelectedNode: (id) => set({ selectedNodeId: id }),
  setHoveredNode: (id) => set({ hoveredNodeId: id }),
}));