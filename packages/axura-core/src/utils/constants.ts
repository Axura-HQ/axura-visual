export const COLORS = {
  bg: 0x0a0c0f,
  bgLight: 0x1e293b,

  // Node type colors
  project: 0x38bdba,    // Teal
  task: 0xf59e42,       // Amber
  person: 0xa78bfa,     // Purple
  milestone: 0x34d399,  // Green
  blocker: 0xef4444,    // Red

  // UI colors
  edge: 0x2a3441,
  edgeActive: 0x38bdba,
  guide: 0xffffff,
  text: 0xe8f4f3,
  textMuted: 0x6b7280,

  // Heat map gradient
  heatLow: 0x1e3a5f,
  heatMid: 0x38bdba,
  heatHigh: 0xf59e42
};

export const NEBULA_COLORS = {
  void: 0x050505,       // Deepest background
  dust: 0x1e293b,       // Subtle particulate
  nebulaPrimary: 0x312e81, // Deep Indigo
  nebulaSecondary: 0x115e59 // Deep Teal
};

export const CARD_DIMENSIONS = {
  MINI: { w: 140, h: 48, r: 8 },
  FULL: { w: 200, h: 100, r: 8 }
};

export const NODE_HIT_RADII = {
  HEAT: 15,
  DOTS: 25,
  BADGES: 28,
  PADDING: 15
};

import type { ZoomLevelDef } from '@axura/schema';

export interface ZoomLevelDefTyped extends ZoomLevelDef {}

export const ZOOM_LEVELS: Record<string, ZoomLevelDefTyped> = {
  // Adjusted zoom thresholds to allow seeing stable clusters before details pop in
  HEAT: { min: 0.05, max: 0.2, name: 'HEAT MAP', detail: 1 },
  DOTS: { min: 0.2, max: 0.4, name: 'CLUSTERS', detail: 2 },
  BADGES: { min: 0.4, max: 0.8, name: 'BADGES', detail: 3 },
  CARDS_MINI: { min: 0.8, max: 1.5, name: 'MINI CARDS', detail: 4 },
  CARDS_FULL: { min: 1.5, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};

export const DEFAULT_CAMERA_CONFIG: import('@axura/schema').CameraConfig = {
  zoomSensitivity: 0.15,
  panMomentum: true,
  panFriction: 0.88,
  panning: {
    enabled: true,
    mode: 'cursor',           // Defaulting to the requested "Cursor/Touchpad" feel
    activeMode: 'always',     // 'always', 'keyhold', 'keytoggle'
    activationKey: 'Control', // 'Control', 'Shift', 'Alt', 'Space', 'Meta'
    speed: 12,                // Maximum pan speed
    minSpeed: 1,              // Minimum pan speed (for fine control)
    zoneSize: 100,            // Pixel distance for Edge mode
    deadzone: 0.15,           // 15% center deadzone for cursor mode
    smoothing: 0.08,          // Low value = high momentum/smoothness (0.01 - 0.5)
    speedCurve: 2.5,          // Exponential curve for precision control (1.0 - 5.0)
    edgePower: 2,             // Easing power for edge panning (1.0 - 4.0)
    cursorResponse: 'exponential', // Response curve: 'linear', 'exponential', 'sigmoid'
    invertX: false,
    invertY: false
  }
};

export const DEFAULT_PARALLAX_CONFIG: import('@axura/schema').ParallaxConfig = {
  enabled: true,
  strength: 3.0,              // How much z-depth affects visual position (0-10)
  scaleStrength: 2.0,         // How much z-depth affects scale (0-10)
  nodeDepthEnabled: true,     // Enable parallax for nodes
  agentDepthEnabled: true,    // Enable parallax for agents
  groupDepthEnabled: true,    // Enable parallax for groups
  edgeDepthEnabled: true      // Enable parallax for edges
};
