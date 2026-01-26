export const COLORS = {
    bg: 0x0a0c0f,
    bgLight: 0x0f1217,
    
    // Node type colors (high contrast, distinct)
    project: 0x38bdba,    // Teal - Primary
    task: 0xf59e42,       // Amber - Action items
    person: 0xa78bfa,     // Purple - People
    milestone: 0x34d399,  // Green - Success
    blocker: 0xef4444,    // Red - Attention
    
    // UI colors
    edge: 0x2a3441,
    edgeActive: 0x38bdba,
    text: 0xe8f4f3,
    textMuted: 0x6b7280,
    
    // Heat map gradient
    heatLow: 0x1e3a5f,
    heatMid: 0x38bdba,
    heatHigh: 0xf59e42
} as const;

export interface ZoomLevel {
    min: number;
    max: number;
    name: string;
    detail: number;
}

export const ZOOM_LEVELS: Record<string, ZoomLevel> = {
    HEAT: { min: 0.1, max: 0.25, name: 'HEAT MAP', detail: 1 },
    DOTS: { min: 0.25, max: 0.5, name: 'CLUSTERS', detail: 2 },
    BADGES: { min: 0.5, max: 1.0, name: 'BADGES', detail: 3 },
    CARDS_MINI: { min: 1.0, max: 2.0, name: 'MINI CARDS', detail: 4 },
    CARDS_FULL: { min: 2.0, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};