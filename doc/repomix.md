# Directory Structure
```
src/
  components/
    controls/
      inspector/
        AgentPanel.tsx
        CameraPanel.tsx
        ParallaxPanel.tsx
        PhysicsPanel.tsx
        VisualPanel.tsx
      FilterPanel.tsx
      GraphInspector.tsx
      GroupPanel.tsx
      LayerPanel.tsx
      PhysicsSlider.tsx
    filters/
      PropertyFilter.tsx
    GraphCard.tsx
    GraphControls.tsx
    GraphOverlay.tsx
    MiniCard.tsx
    SearchBar.tsx
    WorkforceGraph.tsx
    ZoomControls.tsx
  engine/
    core/
      events.ts
      SignalBus.ts
      System.ts
    systems/
      agent/
        AgentLogic.ts
        AgentRenderer.ts
      AgentSystem.ts
      BackgroundSystem.ts
      CameraSystem.ts
      GroupSystem.ts
      InputSystem.ts
      ParallaxSystem.ts
      PhysicsSystem.ts
      RenderSystem.ts
    visuals/
      PixiFullCard.ts
      PixiMiniCard.ts
      shared.ts
    FilterEngine.ts
    GraphEngine.ts
  store/
    filterStore.ts
    graphStore.ts
  types/
    agent.ts
    filter.ts
  utils/
    constants.ts
    helpers.ts
    mockData.ts
  index.css
  index.ts
  main.tsx
  types.ts
biome.json
index.html
package.json
postcss.config.js
tailwind.config.js
tsconfig.json
vite.config.d.ts
vite.config.ts
```

# Files

## File: src/components/controls/inspector/ParallaxPanel.tsx
```typescript
import React from 'react';
import { PhysicsSlider } from '../PhysicsSlider';
import { ParallaxConfig } from '../../../types';
import { Layers, Move3d, Maximize2, Box, Users, GitBranch, Hexagon } from 'lucide-react';
⋮----
interface Props {
    parallaxConfig: ParallaxConfig;
    setParallaxConfig: (config: Partial<ParallaxConfig>) => void;
}
⋮----
{/* Master Toggle */}
⋮----
onClick=
⋮----
{/* Global Settings */}
⋮----
{/* Element Toggles */}
⋮----
{/* Node Depth */}
⋮----
{/* Info */}
```

## File: src/components/controls/inspector/PhysicsPanel.tsx
```typescript
import React from 'react';
import { RotateCcw } from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { PhysicsConfig } from '../../../types';
⋮----
interface Props {
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}
```

## File: src/components/controls/inspector/VisualPanel.tsx
```typescript
import React from 'react';
import { PhysicsSlider } from '../PhysicsSlider';
import { BackgroundConfig } from '../../../types';
⋮----
interface Props {
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    backgroundConfig: BackgroundConfig;
    setBackgroundConfig: (c: Partial<BackgroundConfig>) => void;
}
⋮----
<PhysicsSlider label="Density" value=
<PhysicsSlider label="Flow Speed" value=
<PhysicsSlider label="Opacity" value=
```

## File: src/components/controls/GroupPanel.tsx
```typescript
import React from 'react';
import { Group, X, ChevronRight } from 'lucide-react';
import { GroupingField } from '../../types';
⋮----
interface GroupPanelProps {
    isOpen: boolean;
    onClose: () => void;
    isGroupingEnabled: boolean;
    toggleGrouping: () => void;
    groupingField: GroupingField;
    setGroupingField: (field: GroupingField) => void;
}
⋮----
{/* Grouping Toggle */}
⋮----
{/* Grouping Field Selection */}
```

## File: src/components/controls/LayerPanel.tsx
```typescript
import React from 'react';
import { Layers, Eye, EyeOff, ChevronUp, ChevronDown, GripVertical, X } from 'lucide-react';
import { useGraphStore } from '../../store/graphStore';
import { LayerType } from '../../types';
⋮----
interface LayerPanelProps {
    isOpen: boolean;
    onClose: () => void;
}
⋮----
{/* Header */}
⋮----
{/* Graph Layers (Sortable) */}
⋮----
{/* Ordering Controls */}
⋮----
onClick=
⋮----
{/* Label */}
⋮----
{/* Visibility Toggle */}
⋮----
{/* Divider */}
⋮----
{/* Background Layer (Fixed) */}
```

## File: src/components/filters/PropertyFilter.tsx
```typescript
import React from 'react';
import { Trash2 } from 'lucide-react';
import { PropertyFilter as IPropertyFilter } from '../../types/filter';
⋮----
interface PropertyFilterProps {
    filter: IPropertyFilter;
    type: string; // 'number' | 'select' | 'text'
    onUpdate: (updates: Partial<IPropertyFilter>) => void;
    onRemove: () => void;
    options?: string[]; // For select type
}
⋮----
type: string; // 'number' | 'select' | 'text'
⋮----
options?: string[]; // For select type
⋮----
{/* Simplified Range Slider (Dual inputs for now) */}
⋮----
onChange=
```

## File: src/engine/core/SignalBus.ts
```typescript
type Listener = (...args: any[]) => void;
⋮----
export class SignalBus
⋮----
on(event: string, fn: Listener): this
⋮----
off(event: string, fn: Listener): this
⋮----
emit(event: string, ...args: any[]): boolean
⋮----
// Copy list to ensure safety if listeners are removed during emit
⋮----
removeAllListeners(event?: string): this
```

## File: src/engine/core/System.ts
```typescript
import { SignalBus } from './SignalBus';
⋮----
export interface ISystem {
    init?(): void;
    update?(delta: number, time: number): void;
    resize?(width: number, height: number): void;
    destroy?(): void;
}
⋮----
init?(): void;
update?(delta: number, time: number): void;
resize?(width: number, height: number): void;
destroy?(): void;
⋮----
export abstract class BaseSystem implements ISystem
⋮----
constructor(bus: SignalBus)
⋮----
init(): void
update(_delta: number, _time: number): void
resize(_width: number, _height: number): void
destroy(): void
```

## File: src/engine/systems/BackgroundSystem.ts
```typescript
import { NEBULA_COLORS } from '../../utils/constants';
import { BackgroundConfig } from '../../types';
⋮----
interface Layer {
    sprite: PIXI.TilingSprite;
    speed: number;
    scaleBase: number;
    alphaBase: number;
    mode: 'nebula' | 'stars' | 'dust';
}
⋮----
export class BackgroundSystem
⋮----
// Config State
⋮----
constructor(app: PIXI.Application)
⋮----
init(width: number, height: number)
⋮----
resize(width: number, height: number)
⋮----
updateConfig(config: BackgroundConfig)
⋮----
// Immediate visual updates
⋮----
// Density affects alpha of nebula layers mainly
// We map density 0-1 to a multiplier for the base alpha
⋮----
/**
     * Creates a soft radial gradient texture (a "puff") to be used as a stamp.
     */
private createBrushTexture(radius: number, color: number): PIXI.Texture
⋮----
// Convert hex color to string
⋮----
/**
     * Generates a seamless cloud texture by stamping soft brushes randomly.
     */
private createCloudTexture(color: number, count: number, scaleRange: [number, number]): PIXI.Texture
⋮----
// Create a brush for this cloud set
const brushTex = this.createBrushTexture(128, color); // Base radius 128
⋮----
// We need to draw multiple times to handle wrapping manually for seamless tiling
const wrapDraw = (x: number, y: number, scale: number, alpha: number) =>
⋮----
sprite.blendMode = 'add'; // Additive blending for gas effect
⋮----
// Draw center
⋮----
// Check wrapping
const r = 128 * scale; // Approx visual radius
⋮----
// Corners
⋮----
resolution: 0.5, // Lower resolution for soft blurry clouds is fine and performs better
⋮----
// Cleanup
⋮----
private createLayers(w: number, h: number)
⋮----
// Background Fill
⋮----
// 1. Deep Primary Nebula (Indigo/Blue)
// Large, slow moving, forms the "body"
⋮----
// 2. Secondary Highlights (Teal/Green)
// Smaller details, slightly faster
⋮----
// 3. Dust / Noise (Subtle grit)
// Uses simple noise for texture
⋮----
// 4. Stars
⋮----
private addLayer(texture: PIXI.Texture, config: Omit<Layer, 'sprite'>, w: number, h: number)
⋮----
sprite.blendMode = 'add'; // Additive blending for that glowing look
⋮----
sprite.alpha = config.alphaBase; // Initial alpha
⋮----
update(worldX: number, worldY: number, zoom: number)
⋮----
// Parallax movement
⋮----
// Depth Zoom effect:
// As we zoom in, the layers should scale up slightly to feel like we are moving "into" them.
// But we limit it so it doesn't get too blurry.
// Pivot around 0.5 zoom
⋮----
// Dynamic Alpha based on zoom (fade out stars when zoomed in too much to focus on data)
⋮----
// Fade out background layers when very deep to avoid visual noise behind cards
⋮----
destroy()
```

## File: src/engine/visuals/shared.ts
```typescript
export function createCardBg(w: number, h: number, r: number): PIXI.Graphics
⋮----
export function createMaskedBar(w: number, h: number, r: number, color: number, isVertical: boolean): PIXI.Container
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
⋮----
export type FilterValue = string | number | boolean | Date | [number, number] | [Date, Date] | (string | number)[];
⋮----
export interface PropertyFilter {
    id: string;
    property: string; // e.g., 'type', 'status', 'heat', 'progress'
    operator: FilterOperator;
    value: FilterValue;
    enabled: boolean;
    label?: string; // Optional custom label
}
⋮----
property: string; // e.g., 'type', 'status', 'heat', 'progress'
⋮----
label?: string; // Optional custom label
⋮----
export interface FilterPreset {
    id: string;
    name: string;
    filters: PropertyFilter[];
    relationshipDepth: number;
    composition: 'AND' | 'OR';
}
⋮----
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
⋮----
// Depth settings
relationshipDepth: number; // -1 for infinite/all, 0 for none, 1, 2, ...
depthOrigin: string | number | null; // Node ID to calculate depth from
⋮----
// Logic
⋮----
// Presets
⋮----
// Counts (managed by engine, read by UI)
```

## File: src/utils/mockData.ts
```typescript
import { GraphData, NodeData, EdgeData, GroupData } from '../types';
import { COLORS } from './constants';
⋮----
export const generateGraphData = (): GraphData =>
```

## File: biome.json
```json
{
    "$schema": "https://biomejs.dev/schemas/1.9.4/schema.json",
    "vcs": {
        "enabled": false,
        "clientKind": "git",
        "useIgnoreFile": false
    },
    "files": {
        "ignoreUnknown": false,
        "ignore": ["dist", "node_modules", ".relay", "relay.config.json", "repomix.config.json"]
    },
    "formatter": {
        "enabled": false
    },
    "organizeImports": {
        "enabled": false
    },
    "linter": {
        "enabled": true,
        "rules": {
            "recommended": false,
            "style": {
                "useImportType": "off",
                "useNumberNamespace": "off",
                "useSingleVarDeclarator": "off",
                "useNodejsImportProtocol": "off",
                "useTemplate": "off",
                "useSelfClosingElements": "off"
            },
            "a11y": {
                "useButtonType": "off",
                "useKeyWithClickEvents": "off",
                "noLabelWithoutControl": "off"
            },
            "complexity": {
                "useOptionalChain": "off",
                "noForEach": "off",
                "noUselessConstructor": "off"
            },
            "suspicious": {
                "noExplicitAny": "error",
                "noArrayIndexKey": "off",
                "noDoubleEquals": "off",
                "noExtraNonNullAssertion": "off"
            },
            "correctness": {
                "useExhaustiveDependencies": "off"
            }
        }
    }
}
```

## File: index.html
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Workforce Graph Dev</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## File: postcss.config.js
```javascript

```

## File: tailwind.config.js
```javascript
/** @type {import('tailwindcss').Config} */
```

## File: tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

## File: vite.config.d.ts
```typescript

```

## File: vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
```

## File: src/components/controls/FilterPanel.tsx
```typescript
import React, { useState } from 'react';
import { Filter, X, Plus, Layers, Search } from 'lucide-react';
import { useFilterStore } from '../../store/filterStore';
import { useGraphStore } from '../../store/graphStore';
import { PropertyFilter } from '../filters/PropertyFilter';
import { NodeData } from '../../types';
⋮----
interface FilterPanelProps {
    isOpen: boolean;
    onClose: () => void;
}
⋮----
const handleAddFilter = (property: string) =>
⋮----
operator: 'eq', // Default
value: '', // Default
⋮----
{/* 1. Depth Control */}
⋮----
{/* 2. Active Filters */}
⋮----
// Simple extraction of unique values
⋮----
onUpdate=
⋮----
onRemove=
⋮----
{/* Add Filter UI */}
⋮----
onClick=
```

## File: src/components/controls/PhysicsSlider.tsx
```typescript
import React from 'react';
⋮----
interface PhysicsSliderProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (val: number) => void;
}
⋮----
export const PhysicsSlider: React.FC<PhysicsSliderProps> = ({ label, value, min, max, step, onChange }) => (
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
            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-graph-teal [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-125 touch-action-none"
        />
    </div>
);
⋮----
onChange=
```

## File: src/components/GraphOverlay.tsx
```typescript
import { forwardRef } from 'react';
import { NodeData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { useGraphStore } from '../store/graphStore';
⋮----
interface GraphOverlayProps {
    nodes: NodeData[];
    setNodeRef: (id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => void;
}
```

## File: src/components/SearchBar.tsx
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { Search, X, CornerDownLeft, Command } from 'lucide-react';
import { useGraphStore } from '../store/graphStore';
import { searchNodes, getTypeIcon, getColorString } from '../utils/helpers';
import { NodeData } from '../types';
⋮----
// Store Actions
⋮----
// Search Logic
⋮----
setActiveIndex(-1); // Reset selection on new query
⋮----
// Keyboard Shortcuts
⋮----
const handleKeyDown = (e: KeyboardEvent) =>
⋮----
// Command/Ctrl + K to focus
⋮----
// Click Outside
⋮----
const handleClickOutside = (event: MouseEvent) =>
⋮----
const handleSelect = (node: NodeData) =>
⋮----
// Small delay to allow store update before flying
⋮----
onClick=
⋮----
{/* Dropdown Results */}
⋮----
{/* Node Icon / Avatar */}
⋮----
{/* Text Info */}
⋮----
{/* Enter hint */}
⋮----
{/* Footer / Legend */}
⋮----
// Helper to escape regex special characters
⋮----
// Helper to highlight text
⋮----
const getStatusColor = (status: string) =>
```

## File: src/engine/core/events.ts
```typescript
export type EventType = typeof EVENTS[keyof typeof EVENTS][keyof typeof EVENTS[keyof typeof EVENTS]];
```

## File: src/engine/systems/ParallaxSystem.ts
```typescript
import { ParallaxConfig } from '../../types';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';
⋮----
export class ParallaxSystem extends BaseSystem
⋮----
constructor(bus: SignalBus)
⋮----
/**
     * Centralized utility to calculate parallax offset from world coordinates.
     * Handles the World -> Screen -> NDC pipeline.
     */
getWorldOffset(
        worldX: number,
        worldY: number,
        zDepth: number,
        cameraTransform: { x: number, y: number, scale: number },
        screen: { width: number, height: number }
):
⋮----
// World to Screen
⋮----
// Screen to NDC (-1 to 1)
⋮----
updateConfig(config: Partial<ParallaxConfig>)
⋮----
/**
     * Standard parallax offset calculation
     * @param distX Normalized distance from center X (-1 to 1)
     * @param distY Normalized distance from center Y (-1 to 1)
     * @param zDepth Z-Depth (0 to 1)
     */
getOffset(distX: number, distY: number, zDepth: number):
⋮----
// Base multiplier 100 matches the previous standard in systems
⋮----
/**
     * Standard parallax scale calculation
     * @param zDepth Z-Depth (0 to 1)
     * @param strengthMultiplier Optional multiplier for specific elements (default 4)
     */
getScale(zDepth: number, strengthMultiplier: number = 4): number
```

## File: src/store/filterStore.ts
```typescript
import { create } from 'zustand';
import { FilterState, PropertyFilter } from '../types/filter';
⋮----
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
⋮----
// Filter Management
addNodeFilter: (filter: Omit<PropertyFilter, 'id' | 'enabled'>) => string; // Returns new ID
⋮----
toggleEdgeFilter: (id: string) => void; // Fixed: was toggleNodeFilter in comment reference
⋮----
// Depth Management
⋮----
// Global Logic
⋮----
// Presets
⋮----
// Reset
⋮----
// Counts (set by engine)
⋮----
type FilterStore = FilterState & FilterStoreActions;
⋮----
const generateId = ()
⋮----
// Generic Reducers
const addItem = <T>(list: T[], item: Omit<T, 'id' | 'enabled'>):
const removeItem = <T extends
const toggleItem = <T extends
const updateItem = <T extends
⋮----
// Initial State
⋮----
// Node Filters Actions
⋮----
// Edge Filters Actions
⋮----
// Depth
⋮----
// Logic
⋮----
// Presets
⋮----
nodeFilters: [...preset.filters], // Clone to avoid ref issues
```

## File: src/components/controls/inspector/AgentPanel.tsx
```typescript
import React, { useState } from 'react';
import { 
    Bot, Target, ZapOff, LogOut, LogOut as LogOutAll, 
    ChevronDown, ChevronRight, Settings2, Move, Eye, 
    Zap, Orbit, Clock, Users, MousePointer, Hexagon
} from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { AgentConfig } from '../../../types';
⋮----
interface Props {
    agentConfig: AgentConfig;
    setAgentConfig: (c: Partial<AgentConfig>) => void;
    assignRandomTargets: () => void;
    clearAllTargets: () => void;
    exitRandomAgents: (count?: number) => void;
    exitAllAgents: () => void;
}
⋮----
type SectionKey = 'movement' | 'visual' | 'avoidance' | 'beaming' | 'warp' | 'idle' | 'types' | 'formation' | 'interaction';
⋮----
interface SectionProps {
    title: string;
    icon: React.ReactNode;
    isOpen: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}
⋮----
const toggleSection = (key: SectionKey) =>
⋮----
{/* Header */}
⋮----
<div className=
⋮----
{/* Basic Controls */}
⋮----
{/* Movement Section */}
⋮----
{/* Visual Section */}
⋮----
{/* Avoidance Section */}
⋮----
{/* Laser Beaming Section */}
⋮----
{/* Warp Section */}
⋮----
{/* Idle Section */}
⋮----
{/* Agent Types Section */}
⋮----
{/* Formation Section */}
⋮----
{/* Interaction Section */}
⋮----
{/* Demo Controls */}
⋮----
<button onClick=
```

## File: src/components/controls/inspector/CameraPanel.tsx
```typescript
import React from 'react';
import { Move, Keyboard, Zap, Settings2, FlipHorizontal, FlipVertical } from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { CameraConfig } from '../../../types';
⋮----
interface Props {
    cameraConfig: CameraConfig;
    setCameraConfig: (config: Partial<CameraConfig> | ((prev: CameraConfig) => Partial<CameraConfig>)) => void;
}
⋮----
const updatePanning = (updates: Partial<CameraConfig['panning']>) =>
⋮----
{/* Header */}
⋮----
{/* Main Panning Toggle */}
⋮----
onClick=
⋮----
{/* Mode Selection: Edge vs Cursor */}
⋮----
{/* Active Mode Selection */}
⋮----
{/* Activation Key Selection (only for keyhold/keytoggle) */}
⋮----
{/* Mode-specific settings */}
⋮----
{/* Speed Settings */}
⋮----
{/* Smoothing */}
⋮----
{/* Invert Directions */}
⋮----
{/* Zoom Settings */}
⋮----
onChange=
⋮----
{/* Drag Panning Settings */}
```

## File: src/components/GraphCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { getColorString } from '../utils/helpers';
⋮----
interface GraphCardProps {
    node: NodeData;
    style?: React.CSSProperties;
    scale?: number;
}
⋮----
{/* Top colored bar */}
```

## File: src/components/MiniCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { getTypeIcon, getColorString } from '../utils/helpers';
⋮----
interface MiniCardProps {
    node: NodeData;
    style?: React.CSSProperties;
}
⋮----
{/* Colored left edge */}
⋮----
{/* Icon */}
⋮----
{/* Content */}
⋮----
{/* Status dot */}
```

## File: src/engine/visuals/PixiFullCard.ts
```typescript
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';
⋮----
export function createPixiFullCard(node: NodeData): PIXI.Container
⋮----
// Bg
⋮----
// Top Bar
⋮----
// Tag (Type)
⋮----
// Status
⋮----
// Name
⋮----
// Stats Row
// Assignees
⋮----
// Priority
⋮----
// Progress Text
⋮----
// Progress Bar
```

## File: src/engine/visuals/PixiMiniCard.ts
```typescript
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { getTypeIcon, truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';
⋮----
export function createPixiMiniCard(node: NodeData): PIXI.Container
⋮----
// Bg
⋮----
// Left Edge
⋮----
// Icon
⋮----
icon.position.set(16, h/2 - 9); // pl-4 (16px) + gap
⋮----
// Name
⋮----
// Type Label
⋮----
// Status Dot
```

## File: src/engine/FilterEngine.ts
```typescript
import { GraphData, NodeData } from '../types';
import { FilterState, PropertyFilter } from '../types/filter';
⋮----
export class FilterEngine
⋮----
constructor()
⋮----
setData(data: GraphData)
⋮----
// Main computation method
computeVisibleSet(state: FilterState, alwaysVisible?: Set<string | number>):
⋮----
// Filter out disabled or filters without valid values
⋮----
// 1. Apply Node Property Filters
⋮----
// If no active filters, start with all nodes
⋮----
// 2. Apply Depth Logic (if active)
⋮----
// Intersection: Node must be in matched property set AND reachable
⋮----
// Always ensure origin is visible
⋮----
// 3. Apply Always Visible Overrides (e.g. Selected Nodes)
⋮----
// 4. Compute Edges that connect visible nodes
⋮----
private evaluateFilter(item: NodeData, filter: PropertyFilter): boolean
⋮----
private hasValidValue(filter: PropertyFilter): boolean
⋮----
private computeReachableNodes(originId: string | number, maxDepth: number): Set<string | number>
⋮----
// Pre-build adjacency list for BFS
⋮----
// BFS
```

## File: src/index.ts
```typescript

```

## File: package.json
```json
{
  "name": "workforce-graph-visual",
  "version": "1.0.0",
  "type": "module",
  "files": ["dist"],
  "main": "./dist/workforce-graph.umd.js",
  "module": "./dist/workforce-graph.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/workforce-graph.es.js",
      "require": "./dist/workforce-graph.umd.js"
    }
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "check": "bun tsc -b",
    "lint": "bun biome check .",
    "lint:fix": "bun biome check --write .",
    "typecheck": "bun tsc -b --noEmit",
    "validate": "bun tsc -b && bun biome check ."
  },
  "peerDependencies": {
    "react": "18.3.1",
    "react-dom": "18.3.1"
  },
  "dependencies": {
    "clsx": "2.1.1",
    "gsap": "^3.12.5",
    "lucide-react": "^0.563.0",
    "pixi.js": "8.15.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@biomejs/biome": "1.9.4",
    "@types/react": "18.3.27",
    "@types/react-dom": "18.3.7",
    "@types/node": "20.19.30",
    "@vitejs/plugin-react-swc": "3.11.0",
    "autoprefixer": "10.4.23",
    "postcss": "8.5.6",
    "tailwindcss": "3.4.19",
    "typescript": "5.9.3",
    "vite": "5.4.21",
    "react": "18.3.1",
    "react-dom": "18.3.1"
  }
}
```

## File: src/engine/systems/agent/AgentLogic.ts
```typescript
import { AgentData } from '../../../types/agent';
import { NodeData } from '../../../types';
⋮----
export interface AgentLogicConfig {
    humanRatio: number;
    orbitSpeedBase: number;
    floatSpeedBase: number;
    speedMultiplier: number;
    orbitRadiusMultiplier: number;
    worldBounds: { width: number; height: number };
    nodeAvoidanceRadius: number;
    avoidanceStrength: number;
    entranceDuration: number;
    exitDuration: number;
    edgeMargin: number;
    beamApproachDistance: number;
    beamApproachDuration: number;
    hoverDistance: number;
    hoverOrbitSpeed: number;
    trailLength: number;
    warpTrailLength: number; // Longer trails for entrance/exit comet effect
    beamEnabled: boolean;
    beamIntensity: number;
    beamPulseSpeed: number;
}
⋮----
warpTrailLength: number; // Longer trails for entrance/exit comet effect
⋮----
export class AgentLogic
⋮----
constructor(private config: AgentLogicConfig)
⋮----
updateConfig(config: AgentLogicConfig)
⋮----
getEdgePosition(edge: 'top' | 'bottom' | 'left' | 'right'):
⋮----
update(agent: AgentData, delta: number, time: number, nodes: NodeData[])
⋮----
// Entrance
⋮----
// Exit
⋮----
// Approach
⋮----
// Hover & Beam
⋮----
// Idle near last target (after beaming ends but no new target assigned)
⋮----
// Standard Orbit
⋮----
private handleEntrance(agent: AgentData, delta: number)
⋮----
// Easing for more fluid movement - ease out cubic
⋮----
// Add some curve to the entrance path for more fleet-like movement
⋮----
// Fleet formation rotation - face movement direction
⋮----
// Add velocity for trail effect
⋮----
// Update trail for comet effect during entrance
⋮----
private handleExit(agent: AgentData, delta: number)
⋮----
// Easing for more fluid movement - ease in cubic
⋮----
// Add some curve to the exit path for more fleet-like movement
⋮----
// Fleet formation rotation - face movement direction
⋮----
// Add velocity for trail effect
⋮----
// Update trail for comet effect during exit
⋮----
private handleApproach(agent: AgentData, delta: number, nodes: NodeData[])
⋮----
// Initialize approach start position on first frame to prevent jump
⋮----
// Clear trail during approach to prevent line artifacts from position jumps
⋮----
private handleHover(agent: AgentData, delta: number, time: number, nodes: NodeData[])
⋮----
private handleOrbit(agent: AgentData, delta: number, time: number, nodes: NodeData[])
⋮----
private handleIdle(agent: AgentData, delta: number, time: number, nodes: NodeData[])
⋮----
// Orbit around the last target node position
⋮----
// Fallback to standard orbit if last target no longer exists
⋮----
private updateTrail(agent: AgentData)
⋮----
// Use longer trail length during warp (entrance/exit) for comet effect
⋮----
private fadeBeam(agent: AgentData, delta: number)
⋮----
private calculateNodeAvoidance(agent: AgentData, nodes: NodeData[]):
```

## File: src/main.tsx
```typescript
import React from 'react';
import { createRoot } from 'react-dom/client';
import { WorkforceGraph } from './components/WorkforceGraph';
import { generateGraphData } from './utils/mockData';
```

## File: src/types/agent.ts
```typescript
export interface AgentData {
  id: string;
  x: number;
  y: number;
  zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
  vx: number;
  vy: number;
  type: 'human' | 'ai';
  name: string;
  energy: number;
  targetNodeId?: string | number | null;
  isBeaming: boolean;
  beamProgress: number;
  color: number;
  size: number;
  pulsePhase: number;
  rotation: number;
  rotationSpeed: number;
  orbitCenterX: number;
  orbitCenterY: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  floatOffset: number;
  floatSpeed: number;
  trail: { x: number; y: number; alpha: number }[];
  // Edge entrance/exit
  isEntering: boolean;
  isExiting: boolean;
  entranceProgress: number;
  exitProgress: number;
  entranceEdge: 'top' | 'bottom' | 'left' | 'right';
  exitEdge: 'top' | 'bottom' | 'left' | 'right';
  // Collision avoidance
  avoidanceVector: { x: number; y: number };
  avoidanceStrength: number;
  // Target approach behavior
  isApproaching: boolean;
  approachProgress: number;
  approachOffset: { x: number; y: number };
  // Beam effects
  beamIntensity: number;
  beamPulsePhase: number;
  // Idle behavior after beaming
  lastTargetNodeId?: string | number | null;
  idleStartTime?: number;
  // Interaction state
  isHovered: boolean;
  isSelected: boolean;
  // Runtime properties
  entranceEdgePosition?: { x: number; y: number } | null;
  exitEdgePosition?: { x: number; y: number } | null;
  exitStartPosition?: { x: number; y: number } | null;
  approachPosition?: { x: number; y: number } | null;
  approachStartPosition?: { x: number; y: number } | null;
  hasReachedApproach?: boolean;
}
⋮----
zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
⋮----
// Edge entrance/exit
⋮----
// Collision avoidance
⋮----
// Target approach behavior
⋮----
// Beam effects
⋮----
// Idle behavior after beaming
⋮----
// Interaction state
⋮----
// Runtime properties
```

## File: src/utils/helpers.ts
```typescript
import { COLORS } from './constants';
import { NodeData } from '../types';
⋮----
export function getTypeIcon(type: string): string
⋮----
export function truncate(str: string, len: number): string
⋮----
export function lerpColor(c1: number, c2: number, t: number): number
⋮----
export function getHashColor(str: string, colors: number[] = [COLORS.project, COLORS.task, COLORS.person, COLORS.milestone, COLORS.blocker]): number
⋮----
// Monotone Chain Convex Hull Algorithm
export function getConvexHull(points:
⋮----
const cross = (o:
⋮----
export function getColorHex(type: string): number
⋮----
export function getColorString(type: string): string
⋮----
export function searchNodes(nodes: NodeData[], query: string): NodeData[]
⋮----
// Prioritize Exact Matches or "Starts With"
⋮----
.slice(0, 8); // Max 8 results
```

## File: src/engine/systems/PhysicsSystem.ts
```typescript
import { GraphData, PhysicsConfig, GroupingField } from '../../types';
import { GroupSystem } from './GroupSystem';
⋮----
export class PhysicsSystem
⋮----
applyPhysics(
        data: GraphData,
        groupSystem: GroupSystem,
        config: PhysicsConfig,
        isGroupingEnabled: boolean,
        groupingField: GroupingField
)
⋮----
// 1. Apply Edge Springs (Intra-group only)
⋮----
// Only apply edge forces within the same valid group
⋮----
// 2. Node Forces
⋮----
// Sleep check or Filter check
⋮----
// Aggressive sleep threshold
⋮----
// Centripetal: Pull to group center
⋮----
// Tangential: Orbital Rotation
⋮----
// Loose center drift if grouping off OR node is ungrouped
⋮----
// Repel from all groups if grouping is enabled to keep space clear
⋮----
const avoidR = g.radius + 150; // Soft buffer (Increased to prevent visual crowding)
⋮----
const force = (avoidR - dist) * 0.05; // Stronger repulsion force
⋮----
// Speed Limit
⋮----
// Hard Group Boundary Constraint
⋮----
// Hard keep-out for ungrouped nodes
⋮----
const limitR = g.radius + 60; // Hard buffer (Strict visual separation)
⋮----
resolveCollisions(data: GraphData, config: PhysicsConfig)
```

## File: src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
⋮----
html, body, #root {
⋮----
canvas {
⋮----
.blinders-vignette {
⋮----
z-index: 30; /* Above canvas/overlay (0-10), below UI (40-50) */
⋮----
/* Stronger black gradient for clear visibility */
⋮----
will-change: background-position; /* Optimize repaint */
⋮----
.blinders-vignette.active {
⋮----
/* Custom Scrollbar for Search Dropdown */
.custom-scrollbar::-webkit-scrollbar {
⋮----
.custom-scrollbar::-webkit-scrollbar-track {
⋮----
.custom-scrollbar::-webkit-scrollbar-thumb {
⋮----
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
⋮----
.animate-slide-down {
⋮----
.animate-slide-right {
```

## File: src/engine/systems/agent/AgentRenderer.ts
```typescript
import { AgentData } from '../../../types/agent';
import { NodeData, ParallaxConfig } from '../../../types';
import { ParallaxSystem } from '../ParallaxSystem';
⋮----
export interface AgentRendererConfig {
    colors: {
        human: number;
        ai: number;
        beamHuman: number;
        beamAI: number;
        beamCore: number;
        impactGlow: number;
    };
    sizeMultiplier: number;
    entranceDuration: number;
    exitDuration: number;
    beamEnabled: boolean;
    beamWidthBase: number;
    beamCoreWidth: number;
    impactRippleCount: number;
    impactRippleSpeed: number;
}
⋮----
export class AgentRenderer
⋮----
// Pools
⋮----
constructor(private config: AgentRendererConfig)
⋮----
updateConfig(config: AgentRendererConfig)
⋮----
/**
     * Calculate z-depth for an agent based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
private calculateAgentZDepth(agent: AgentData): number
⋮----
// Base depth from energy (higher energy = closer)
⋮----
// Type-based depth adjustment (AI agents appear closer)
⋮----
// Size-based depth (larger agents appear closer)
⋮----
// Interaction state bonus (hovered/selected agents appear closer)
⋮----
// Clamp to 0-1 range
⋮----
/**
     * Calculate parallax offset for an agent based on its z-depth and screen position
     * Returns {x, y} offset in world coordinates
     */
public calculateParallaxOffset(agent: AgentData, screenCenter:
⋮----
// Calculate agent's screen position
⋮----
// Distance from center (normalized -1 to 1)
⋮----
/**
     * Set parallax system
     */
setParallaxSystem(system: ParallaxSystem)
⋮----
createVisual(agent: AgentData): PIXI.Container
⋮----
updateVisual(agent: AgentData, sprite: PIXI.Container, time: number, screenCenter?:
⋮----
// Calculate and store z-depth if not already set
⋮----
// Unified parallax offset calculation
⋮----
// Optimized parallax scale calculation (inline for performance)
⋮----
// Increased scale strength for much stronger depth perception
// Clamp to minimum 0.3 to prevent negative scale (mirroring effect)
⋮----
// Calculate base scale with hover/selection effects
⋮----
// Apply parallax offset to position
⋮----
// Enhanced halo for hover/selection
⋮----
// Change halo color for selection
⋮----
halo.fill({ color: 0xffd700, alpha: 0.3 }); // Gold glow for selected
⋮----
// Make ring more visible on hover/selection
⋮----
// Brighten core on hover/selection
⋮----
// Show label on hover or selection
⋮----
renderTrails(graphics: PIXI.Graphics, agents: AgentData[], screenCenter?:
⋮----
// Render trails for all states including entrance/exit for comet effect
// Skip only during approach phase to prevent artifacts
⋮----
// Unified parallax offset calculation
⋮----
// Apply parallax offset to trail positions
⋮----
// Comet effect: longer, more visible trails during warp
⋮----
// Add glow effect for comet tail during warp
⋮----
// Apply parallax offset to glow positions
⋮----
renderBeams(graphics: PIXI.Graphics, agents: AgentData[], nodes: NodeData[], time: number, screenCenter?:
⋮----
// Calculate parallax offset for agent
⋮----
// Calculate parallax offset for target node (using node's z-depth)
⋮----
// Glow
⋮----
// Core
⋮----
// Particles
⋮----
// Impact
⋮----
// Ripples
⋮----
/**
     * Calculate parallax offset for a node (used by beam rendering)
     */
private calculateNodeParallaxOffset(node: NodeData, screenCenter:
⋮----
// Calculate node's screen position
⋮----
// Distance from center (normalized -1 to 1)
⋮----
private getFromPool<T>(pool: T[], factory: () => T): T
⋮----
private drawHalo(g: PIXI.Graphics, agent: AgentData)
⋮----
private drawBody(g: PIXI.Graphics, agent: AgentData)
⋮----
private drawCore(g: PIXI.Graphics, agent: AgentData)
⋮----
private drawRing(g: PIXI.Graphics, agent: AgentData)
```

## File: src/utils/constants.ts
```typescript
// Node type colors
project: 0x38bdba,    // Teal
task: 0xf59e42,       // Amber
person: 0xa78bfa,     // Purple
milestone: 0x34d399,  // Green
blocker: 0xef4444,    // Red
⋮----
// UI colors
⋮----
// Heat map gradient
⋮----
void: 0x050505,       // Deepest background
dust: 0x1e293b,       // Subtle particulate
nebulaPrimary: 0x312e81, // Deep Indigo
nebulaSecondary: 0x115e59 // Deep Teal
⋮----
// Adjusted zoom thresholds to allow seeing stable clusters before details pop in
⋮----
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
⋮----
strength: 3.0,              // How much z-depth affects visual position (0-10)
scaleStrength: 2.0,         // How much z-depth affects scale (0-10)
nodeDepthEnabled: true,     // Enable parallax for nodes
agentDepthEnabled: true,    // Enable parallax for agents
groupDepthEnabled: true,    // Enable parallax for groups
edgeDepthEnabled: true      // Enable parallax for edges
```

## File: src/components/ZoomControls.tsx
```typescript
import React, { useRef } from 'react';
import { useGraphStore } from '../store/graphStore';
⋮----
export const ZoomControls: React.FC = () =>
⋮----
const handleCenter = (e: React.MouseEvent) =>
⋮----
// Prevent event from bubbling to canvas (which would trigger InputSystem's double-tap)
⋮----
// Reset if too much time has passed
⋮----
// Clear existing timer
⋮----
// Wait to distinguish single vs double click
⋮----
// Single click behavior
⋮----
// Check if we're currently in bounds tracking mode
⋮----
// User wants to switch from bounds tracking to single node tracking
⋮----
// Normal single-click: Track selected node
⋮----
// Double click: Fit to focused node with edges and relations
⋮----
// On mobile: Hide controls if a panel is open to prevent overlap with bottom sheet
⋮----
{/* Info Box: Top-Left (Desktop), Top-Center (Mobile) */}
⋮----
{/* Zoom Buttons: Bottom Right Navigation Cluster */}
```

## File: src/engine/systems/GroupSystem.ts
```typescript
import { GraphData, NodeData, PhysicsConfig, GroupingField } from '../../types';
import { COLORS } from '../../utils/constants';
import { getHashColor } from '../../utils/helpers';
⋮----
export interface ComputedGroup {
    id: string;
    label: string;
    color: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    visible: boolean;
    nodes: NodeData[];
    zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
}
⋮----
zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
⋮----
export class GroupSystem
⋮----
recomputeGroups(data: GraphData, groupingField: GroupingField, isGroupingEnabled: boolean, collisionRadius: number)
⋮----
// 1. Determine all potential groups from the full dataset (ignoring visibility)
// This ensures the macro-layout (circle slots) remains stable during filtering
⋮----
// 2. Group *visible* nodes by the selected field
⋮----
// 3. Calculate Group Centers based on the stable keys
⋮----
// Increased layout radius to ensure non-overlapping groups with large cards
⋮----
// Determine Color
⋮----
// Calculate Group Position (Circular Layout)
⋮----
// Use current collision radius to determine group size
⋮----
// Keep a minimal radius for empty groups to maintain the force graph structure
// This prevents "collapse" of the slot
⋮----
applyGroupForces(physicsConfig: PhysicsConfig)
⋮----
// Stronger center pull (0.005 base), scaled by gravity to allow warmup boost
⋮----
// 1. Apply Forces
⋮----
// Solar Gravity (Attract to World Center 0,0)
⋮----
// Gentle Orbital Motion
⋮----
// 2. Resolve Hard Collisions (Groups never overlap)
⋮----
/**
     * Calculate z-depth for a group based on its properties
     * Groups with more nodes or larger radius appear closer to camera
     */
calculateGroupZDepth(group: ComputedGroup): number
⋮----
// Base depth on node count (more nodes = closer)
⋮----
// Base depth on radius (larger groups = closer)
⋮----
// Base depth on distance from center (center groups = closer)
⋮----
// Combine factors (0-1 range)
```

## File: src/components/GraphControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';
import { Settings, Group, Filter, Layers } from 'lucide-react';
import { PhysicsConfig } from '../types';
import { GraphInspector } from './controls/GraphInspector';
import { FilterPanel } from './controls/FilterPanel';
import { GroupPanel } from './controls/GroupPanel';
import { LayerPanel } from './controls/LayerPanel';
⋮----
export const GraphControls: React.FC = () =>
⋮----
// Global State
⋮----
const handlePhysicsChange = (key: keyof PhysicsConfig, value: number) =>
⋮----
const resetPhysics = () =>
⋮----
const togglePanel = (panel: 'settings' | 'filters' | 'group' | 'layers') =>
⋮----
{/* 
              DOCK / TOOLBAR 
              Desktop: Vertical on Left
              Mobile: Horizontal on Bottom
              z-index: 40 (Below Panels, Above Canvas)
            */}
⋮----
/* Mobile: Bottom Dock */
⋮----
/* Desktop: Left Sidebar Dock */
⋮----
onClick=
⋮----
{/* Tooltip (Desktop Only) */}
⋮----
{/* Panels Container - z-index 50 (Highest) */}
```

## File: src/engine/systems/InputSystem.ts
```typescript
import { DEFAULT_CAMERA_CONFIG } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { CameraConfig } from '../../types';
import { SignalBus } from '../core/SignalBus';
import { BaseSystem } from '../core/System';
import { EVENTS } from '../core/events';
⋮----
export interface HitTestCallback {
    (x: number, y: number): string | number | null;
}
⋮----
export interface HitTestAgentCallback {
    (x: number, y: number): string | null;
}
⋮----
export interface ViewportState {
    x: number;
    y: number;
    zoom: number;
}
⋮----
export class InputSystem extends BaseSystem
⋮----
// Interaction State
⋮----
// Edge Panning
⋮----
// Pointer State
⋮----
// Velocity Tracking
⋮----
private cursorPanVelocity = { x: 0, y: 0 }; // State for joystick momentum
⋮----
// Hit Testing State
⋮----
// Pinch State
⋮----
// Double Tap State
⋮----
// Keyboard State
⋮----
private toggleActive = false;  // For keytoggle mode
⋮----
constructor(app: PIXI.Application, bus: SignalBus, hitTestNode: HitTestCallback, getViewport: () => ViewportState, hitTestAgent?: HitTestAgentCallback)
⋮----
setAgentHitTest(hitTestAgent: HitTestAgentCallback)
⋮----
updateConfig(config: CameraConfig)
⋮----
bindEvents()
⋮----
// Handle agent hover when not dragging
⋮----
// Update store with hovered agent
⋮----
// Change cursor if hovering an agent
⋮----
const onPointerUp = (e: PointerEvent) =>
⋮----
const onPointerLeave = (e: PointerEvent) =>
⋮----
// Keyboard events for modifiers
⋮----
// Handle keytoggle mode - toggle on key press (not hold)
⋮----
// Key was just pressed (not already held)
⋮----
// Clear keys on blur to avoid stuck keys
⋮----
handlePointerDown()
⋮----
// Immediate hit test on interaction start (crucial for moving nodes)
⋮----
// Also check for agent hit if no node was pressed
⋮----
handlePointerMove()
⋮----
// Emit direct zoom set for smooth pinch
⋮----
handlePointerUp()
⋮----
// Apply momentum if the fling was recent (within 50ms)
⋮----
cancelTap()
⋮----
handleTap(x: number, y: number)
⋮----
handleSingleTap(x: number, y: number)
⋮----
// Use the node we pressed on, OR check if we clicked a new one (rare, but if node moved INTO cursor)
// Prioritize pressedNodeId to solve "fast moving node" issue
⋮----
// Handle agent selection
⋮----
handleDoubleTap(x: number, y: number)
⋮----
// Logic same as single tap for target resolution
⋮----
zoomStep(x: number, y: number, dir: 1 | -1)
⋮----
getCentroid()
⋮----
processAutoPan(width: number, height: number):
⋮----
// Check if enabled
⋮----
// Check activation mode
⋮----
// Keyhold: must hold key to pan
⋮----
// Decelerate if in cursor mode with momentum
⋮----
// Keytoggle: press key once to toggle on/off
⋮----
// Decelerate if in cursor mode with momentum
⋮----
// Disable if dragging camera or if mouse is not over canvas
⋮----
// Quick decay to stop
⋮----
// --- CURSOR / JOYSTICK MODE ---
⋮----
// Normalize distance relative to screen size (using smallest dimension for consistent circular deadzone)
⋮----
// Re-map 0..1 from deadzone edge to screen edge
⋮----
// Apply response curve
⋮----
// S-curve for smooth acceleration/deceleration
⋮----
// Power curve: Small movements = very slow precision. Large movements = fast.
⋮----
// Interpolate between min and max speed
⋮----
// Calculate direction
⋮----
// Apply inversion if enabled
⋮----
// Opposite direction: Negate the offset to pull the world toward the cursor
⋮----
// Apply Momentum (Smoothing)
const alpha = conf.smoothing; // e.g. 0.1
⋮----
// --- EDGE MODE (Classic) ---
⋮----
const ease = (t: number)
⋮----
// X axis
⋮----
// Y axis
⋮----
// No momentum state for edge panning (usually preferred snappy)
```

## File: src/engine/systems/AgentSystem.ts
```typescript
import gsap from 'gsap';
import { NodeData, AgentConfig } from '../../types';
import { AgentData } from '../../types/agent';
import { AgentLogic } from './agent/AgentLogic';
import { AgentRenderer } from './agent/AgentRenderer';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';
⋮----
export class AgentSystem extends BaseSystem
⋮----
public get agentRenderer(): AgentRenderer
⋮----
// Defaults matching logic config
⋮----
// ...other base defaults used for initialization
⋮----
constructor(app: PIXI.Application, bus: SignalBus, worldBounds?:
⋮----
// Initialize Logic & Renderer with defaults
⋮----
public updateConfig(newConfig: AgentConfig)
⋮----
// Map store config to internal config objects
⋮----
// Force update of sprite visuals immediately
⋮----
private createLogicConfig(overrides: Partial<AgentConfig>)
⋮----
// Mapping logic... simplified for brevity, assumes defaults are managed
⋮----
warpTrailLength: 20, // Longer trails for comet effect during warp
⋮----
private createRendererConfig(overrides: Partial<AgentConfig>)
⋮----
private reinitializeAgents(count: number)
⋮----
private initializeAgents(count: number = 12)
⋮----
updateAgents(delta: number, nodes: NodeData[])
⋮----
// Check for idle timeout (5 minutes = 300000ms) and auto-exit
⋮----
if (idleDuration >= 300000) { // 5 minutes
⋮----
// Get screen center and world scale for parallax calculation
⋮----
private exitAgent(agent: AgentData)
⋮----
// Clear idle state
⋮----
// Public Control API
setAgentTarget(agentId: string, nodeId: string | number | null)
⋮----
// If clearing target and agent was beaming, save the last target for idle behavior
⋮----
// Clear idle state when getting a new target
⋮----
// Clear trail to prevent artifacts when starting approach
⋮----
setRandomTargets(nodes: NodeData[])
⋮----
clearAllTargets()
⋮----
exitRandomAgents(count: number = 3)
⋮----
exitAllAgents()
⋮----
// Agent interaction methods
hitTestAgent(screenX: number, screenY: number): string | null
⋮----
// Convert screen coordinates to world coordinates using the container's world transform
⋮----
// Get screen center and world scale for parallax calculation
⋮----
const hitRadius = 30; // Slightly larger than visual size for better UX
⋮----
// Calculate parallax offset for hit testing
⋮----
setAgentHovered(agentId: string | null)
⋮----
setAgentSelected(agentId: string | null)
⋮----
getHoveredAgent(): AgentData | null
⋮----
getSelectedAgent(): AgentData | null
⋮----
destroy()
```

## File: src/types.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';
⋮----
export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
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
  _isHidden?: boolean;
  isSleeping?: boolean;
  [key: string]: string | number | boolean | object | null | undefined;
}
⋮----
zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
⋮----
export interface EdgeData {
  source: number; // Index in nodes array
  target: number; // Index in nodes array
  strength: number;
}
⋮----
source: number; // Index in nodes array
target: number; // Index in nodes array
⋮----
export interface GroupStats {
  totalNodes: number;
  avgProgress: number;
  avgHeat: number;
}
⋮----
export interface GroupData {
  id: string;
  name: string;
  color: number; // Hex color
  stats?: GroupStats;
  [key: string]: string | number | boolean | object | null | undefined;
}
⋮----
color: number; // Hex color
⋮----
export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
  groups: GroupData[];
}
⋮----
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
⋮----
export type GroupingField = 'type' | 'status' | 'priority' | 'groupId';
⋮----
export type RenderMode = 'react' | 'pixi';
⋮----
export interface CardScaleConfig {
  mini: number;
  full: number;
}
⋮----
export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}
⋮----
export interface BackgroundConfig {
  enabled: boolean;
  speed: number;
  opacity: number;
  nebulaDensity: number;
}
⋮----
export interface ParallaxConfig {
  enabled: boolean;
  strength: number; // How much z-depth affects visual position (0-10)
  scaleStrength: number; // How much z-depth affects scale (0-10)
  nodeDepthEnabled: boolean; // Enable parallax for nodes
  agentDepthEnabled: boolean; // Enable parallax for agents
  groupDepthEnabled: boolean; // Enable parallax for groups
  edgeDepthEnabled: boolean; // Enable parallax for edges
}
⋮----
strength: number; // How much z-depth affects visual position (0-10)
scaleStrength: number; // How much z-depth affects scale (0-10)
nodeDepthEnabled: boolean; // Enable parallax for nodes
agentDepthEnabled: boolean; // Enable parallax for agents
groupDepthEnabled: boolean; // Enable parallax for groups
edgeDepthEnabled: boolean; // Enable parallax for edges
⋮----
export type LayerType = 'agents' | 'nodes' | 'edges' | 'groups';
⋮----
export interface GraphLayer {
  type: LayerType;
  label: string;
  visible: boolean;
}
⋮----
export interface CameraConfig {
  zoomSensitivity: number;
  panMomentum: boolean;
  panFriction: number;     // 0.0 to 1.0 (For drag flinging)
  panning: {
    enabled: boolean;
    mode: 'edge' | 'cursor'; // 'edge' = Classic RTS, 'cursor' = Joystick/Touchpad feel
    activeMode: 'always' | 'keyhold' | 'keytoggle'; // 'always' = always on, 'keyhold' = hold key to pan, 'keytoggle' = press to toggle
    activationKey: 'Control' | 'Shift' | 'Alt' | 'Space' | 'Meta';
    speed: number;        // Max speed
    zoneSize: number;     // Pixel distance for Edge mode
    deadzone: number;     // 0.0-1.0% radius for Cursor mode
    smoothing: number;    // 0.0-1.0, Lower = more momentum/slide
    // Granular speed control
    minSpeed: number;     // Minimum speed (for fine control at edge of deadzone)
    speedCurve: number;   // 1.0 = linear, 2.0+ = exponential curve for precision
    // Edge mode specific
    edgePower: number;    // Easing power for edge panning (1.0 = linear, 2.0+ = ease-in)
    // Cursor mode specific
    cursorResponse: 'linear' | 'exponential' | 'sigmoid'; // Response curve type
    // Invert directions
    invertX: boolean;
    invertY: boolean;
  };
}
⋮----
panFriction: number;     // 0.0 to 1.0 (For drag flinging)
⋮----
mode: 'edge' | 'cursor'; // 'edge' = Classic RTS, 'cursor' = Joystick/Touchpad feel
activeMode: 'always' | 'keyhold' | 'keytoggle'; // 'always' = always on, 'keyhold' = hold key to pan, 'keytoggle' = press to toggle
⋮----
speed: number;        // Max speed
zoneSize: number;     // Pixel distance for Edge mode
deadzone: number;     // 0.0-1.0% radius for Cursor mode
smoothing: number;    // 0.0-1.0, Lower = more momentum/slide
// Granular speed control
minSpeed: number;     // Minimum speed (for fine control at edge of deadzone)
speedCurve: number;   // 1.0 = linear, 2.0+ = exponential curve for precision
// Edge mode specific
edgePower: number;    // Easing power for edge panning (1.0 = linear, 2.0+ = ease-in)
// Cursor mode specific
cursorResponse: 'linear' | 'exponential' | 'sigmoid'; // Response curve type
// Invert directions
⋮----
export interface AgentConfig {
  enabled: boolean;
  count: number;

  // === MOVEMENT ===
  speed: number;
  acceleration: number;      // How quickly agents reach max speed
  deceleration: number;      // How quickly agents slow down
  turnSpeed: number;         // How quickly agents can change direction
  orbitSpeed: number;
  orbitRadius: number;
  orbitTilt: number;         // Orbit plane tilt (0-1)
  orbitVariation: number;    // Random variation in orbit radius

  // === VISUAL ===
  size: number;
  sizeVariation: number;     // Random size variation
  glowIntensity: number;     // Halo glow strength
  glowSize: number;          // Halo size multiplier
  trailLength: number;
  trailWidth: number;        // Trail thickness
  trailFade: number;         // How quickly trail fades (0-1)
  pulseSpeed: number;        // Pulsing animation speed

  // === COLLISION AVOIDANCE ===
  avoidanceRadius: number;
  avoidanceStrength: number;
  avoidanceSmoothing: number; // Smoothing factor for avoidance vectors
  separationWeight: number;   // How much agents avoid each other
  alignmentWeight: number;    // How much agents align with neighbors
  cohesionWeight: number;     // How much agents group together

  // === LASER BEAMING ===
  beamEnabled: boolean;
  beamIntensity: number;
  beamWidth: number;
  beamRange: number;
  beamPulseSpeed: number;     // Beam pulsing animation speed
  beamColorShift: number;     // Color variation in beam (0-1)
  approachSpeed: number;      // Speed when approaching target
  approachCurve: number;      // Curvature of approach path (0-1)
  hoverSpeed: number;         // Speed when hovering around target
  hoverRadius: number;        // Hover orbit radius
  hoverJitter: number;        // Random movement when hovering

  // === ENTRANCE/EXIT (WARP) ===
  warpSpeed: number;
  warpCurve: number;          // Curvature of warp path
  entranceSpread: number;     // How spread out entrance positions are
  exitSpread: number;         // How spread out exit positions are
  cometTrailLength: number;   // Trail length during warp
  cometGlowIntensity: number; // Glow intensity during warp

  // === IDLE BEHAVIOR ===
  idleTimeout: number;        // Seconds before auto-exit (0 = disabled)
  idleOrbitSpeed: number;     // Orbit speed when idle
  idleOrbitRadius: number;    // Orbit radius when idle
  idleWander: number;         // Random wandering when idle

  // === AGENT TYPES ===
  humanRatio: number;
  humanSpeedBonus: number;    // Speed multiplier for human agents
  aiSpeedBonus: number;       // Speed multiplier for AI agents
  humanColor: string;         // Human agent color (hex)
  aiColor: string;            // AI agent color (hex)

  // === FORMATION ===
  formationType: 'swarm' | 'v' | 'line' | 'circle' | 'random';
  formationTightness: number;  // How tight the formation is
  formationSpeed: number;     // Speed when in formation

  // === INTERACTION ===
  hoverScale: number;         // Scale multiplier on hover
  selectedScale: number;      // Scale multiplier when selected
  hitRadius: number;          // Hit test radius for interaction
}
⋮----
// === MOVEMENT ===
⋮----
acceleration: number;      // How quickly agents reach max speed
deceleration: number;      // How quickly agents slow down
turnSpeed: number;         // How quickly agents can change direction
⋮----
orbitTilt: number;         // Orbit plane tilt (0-1)
orbitVariation: number;    // Random variation in orbit radius
⋮----
// === VISUAL ===
⋮----
sizeVariation: number;     // Random size variation
glowIntensity: number;     // Halo glow strength
glowSize: number;          // Halo size multiplier
⋮----
trailWidth: number;        // Trail thickness
trailFade: number;         // How quickly trail fades (0-1)
pulseSpeed: number;        // Pulsing animation speed
⋮----
// === COLLISION AVOIDANCE ===
⋮----
avoidanceSmoothing: number; // Smoothing factor for avoidance vectors
separationWeight: number;   // How much agents avoid each other
alignmentWeight: number;    // How much agents align with neighbors
cohesionWeight: number;     // How much agents group together
⋮----
// === LASER BEAMING ===
⋮----
beamPulseSpeed: number;     // Beam pulsing animation speed
beamColorShift: number;     // Color variation in beam (0-1)
approachSpeed: number;      // Speed when approaching target
approachCurve: number;      // Curvature of approach path (0-1)
hoverSpeed: number;         // Speed when hovering around target
hoverRadius: number;        // Hover orbit radius
hoverJitter: number;        // Random movement when hovering
⋮----
// === ENTRANCE/EXIT (WARP) ===
⋮----
warpCurve: number;          // Curvature of warp path
entranceSpread: number;     // How spread out entrance positions are
exitSpread: number;         // How spread out exit positions are
cometTrailLength: number;   // Trail length during warp
cometGlowIntensity: number; // Glow intensity during warp
⋮----
// === IDLE BEHAVIOR ===
idleTimeout: number;        // Seconds before auto-exit (0 = disabled)
idleOrbitSpeed: number;     // Orbit speed when idle
idleOrbitRadius: number;    // Orbit radius when idle
idleWander: number;         // Random wandering when idle
⋮----
// === AGENT TYPES ===
⋮----
humanSpeedBonus: number;    // Speed multiplier for human agents
aiSpeedBonus: number;       // Speed multiplier for AI agents
humanColor: string;         // Human agent color (hex)
aiColor: string;            // AI agent color (hex)
⋮----
// === FORMATION ===
⋮----
formationTightness: number;  // How tight the formation is
formationSpeed: number;     // Speed when in formation
⋮----
// === INTERACTION ===
hoverScale: number;         // Scale multiplier on hover
selectedScale: number;      // Scale multiplier when selected
hitRadius: number;          // Hit test radius for interaction
```

## File: src/components/controls/GraphInspector.tsx
```typescript
import React, { useState } from 'react';
import { Sliders, X, Cpu, Zap, Eye, Video, Bot, Activity } from 'lucide-react';
import { PhysicsConfig, RenderMode } from '../../types';
import { useGraphStore } from '../../store/graphStore';
import { VisualPanel } from './inspector/VisualPanel';
import { AgentPanel } from './inspector/AgentPanel';
import { CameraPanel } from './inspector/CameraPanel';
import { PhysicsPanel } from './inspector/PhysicsPanel';
import { ParallaxPanel } from './inspector/ParallaxPanel';
import { PhysicsSlider } from './PhysicsSlider';
⋮----
interface GraphInspectorProps {
    isOpen: boolean;
    onClose: () => void;
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    renderMode: RenderMode;
    setRenderMode: (mode: RenderMode) => void;
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}
⋮----
type TabId = 'visuals' | 'camera' | 'agents' | 'physics';
⋮----
{/* Header */}
⋮----
{/* Main Body with Sidebar */}
⋮----
{/* Sidebar Tabs */}
⋮----
/* Mobile: Horizontal Top */
⋮----
/* Desktop: Vertical Left */
⋮----
{/* Tooltip */}
⋮----
{/* Content Area */}
⋮----
{/* VISUALS TAB */}
⋮----
{/* CAMERA TAB */}
⋮----
{/* AGENTS TAB */}
⋮----
{/* PHYSICS TAB */}
⋮----
onClick=
⋮----
{/* Footer */}
```

## File: src/engine/systems/CameraSystem.ts
```typescript
import gsap from 'gsap';
import { ZoomLevelDef, NodeData, EdgeData } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { EVENTS } from '../core/events';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';
⋮----
export class CameraSystem extends BaseSystem
⋮----
// Store the zoom level before focusing for restoration on defocus
⋮----
// GSAP Ticker reference for tracking
⋮----
constructor(app: PIXI.Application, worldContainer: PIXI.Container, bus: SignalBus)
⋮----
private bindEvents()
⋮----
init()
⋮----
// Initial set
⋮----
setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2)
⋮----
// Determine pivot point in world space
⋮----
// Stop tracking if manually zooming (optional preference, but cleaner)
⋮----
// Kill any existing zoom tweens to avoid conflicts
⋮----
// Optimized for direct manipulation (pinch)
setZoomImmediate(zoom: number, centerX: number, centerY: number)
⋮----
// Calculate pivot based on current transform
⋮----
private updateWorldTransform(centerX: number, centerY: number, worldPointX: number, worldPointY: number)
⋮----
private handleZoomStep(x: number, y: number, dir: 1 | -1)
⋮----
zoomIn()
zoomOut()
⋮----
fitView()
⋮----
// Reset zoom and center at (0,0) world coordinates
⋮----
// Parallel animations for zoom and position
⋮----
fitToFocusedNode(nodeId: string | number, nodes: NodeData[], edges: EdgeData[])
⋮----
// Find the focused node
⋮----
// Find all connected node indices and IDs
⋮----
// Collect all node IDs to track (focused + connected)
⋮----
// Set up bounds tracking with the node IDs
⋮----
// Start the tracking ticker if not already running
⋮----
panTo(x: number, y: number)
⋮----
trackNode(nodeId: string | number | null)
⋮----
// Kill manual pan tweens
⋮----
// Store current zoom before focusing (only if not already tracking)
⋮----
// CINEMATIC ZOOM IN: Slight zoom in (8%) with smooth easing
⋮----
// Start ticker if not running
⋮----
// On defocus: restore to pre-focus zoom level with smooth easing
⋮----
/**
     * Animate camera zoom with specified duration and easing
     * Creates a smooth, cinematic zoom effect
     */
private animateCameraZoom(targetZoom: number, duration: number, ease: string)
⋮----
// Stop any existing zoom tweens to avoid conflicts
⋮----
stopTracking()
⋮----
registerNodePositionGetter(fn: (id: string | number) =>
⋮----
registerAllNodesGetter(fn: () => NodeData[])
⋮----
private updateTracking()
⋮----
// Track bounds (fit to area with connected nodes)
⋮----
// Calculate current bounds
⋮----
// Add padding
⋮----
// Calculate target zoom
⋮----
// Calculate target position
⋮----
// Smooth lerp for both position and zoom
⋮----
// Track single node (original behavior)
⋮----
pan(dx: number, dy: number)
⋮----
// Kill automated movements
⋮----
throwMomentum(vx: number, vy: number, friction: number = 0.92)
⋮----
getCurrentZoomLevelDef(): ZoomLevelDef
⋮----
syncZoomLevel()
⋮----
getWorldTransform()
⋮----
/**
     * Converts world coordinates to screen coordinates
     */
worldToScreen(worldX: number, worldY: number):
⋮----
/**
     * Converts world coordinates to Normalized Device Coordinates (-1 to 1) relative to screen center.
     * Used for parallax calculations.
     */
worldToNDC(worldX: number, worldY: number):
⋮----
isBoundsTrackingActive(): boolean
⋮----
setPosition(worldX: number, worldY: number)
⋮----
// Center the world coordinate: T = Center - World * Scale
```

## File: src/engine/systems/RenderSystem.ts
```typescript
import gsap from 'gsap';
import { GraphData, NodeData, EdgeData, RenderMode, CardScaleConfig, NodeType, ParallaxConfig } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { ParallaxSystem } from './ParallaxSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';
⋮----
// Extended type definitions for PIXI.Container with custom properties
interface NodeSprite extends PIXI.Container {
    nodeData: NodeData;
    nodeIndex: number;
    isHiding?: boolean;
    _lastParallaxScale?: number;
}
⋮----
interface GuideSprite extends PIXI.Container {
    targetId?: string | number;
    targetIndex?: number;
    sourceIndex?: number;
}
⋮----
interface GroupVisual {
    x: number;
    y: number;
    radius: number;
    scale: number;
    isExiting: boolean;
    _color?: number;
    _label?: string;
    _count?: number;
}
⋮----
export class RenderSystem extends BaseSystem
⋮----
// Containers & Graphics
⋮----
// Visual State
⋮----
// Selection State (Synced from Engine/Store)
⋮----
// Group Visuals Cache (GSAP managed)
⋮----
// Guide/Navigation State
⋮----
// Caching for Optimization
⋮----
// 3D Parallax System
⋮----
// Filters
⋮----
constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container, bus: SignalBus, parallaxSystem: ParallaxSystem)
⋮----
/**
     * Calculate z-depth for a node based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
private calculateNodeZDepth(node: NodeData): number
⋮----
// Base depth from heat (higher heat = closer)
⋮----
// Priority adds depth (higher priority = closer)
⋮----
// Progress adds depth (more complete = closer)
⋮----
// Type-based depth adjustment
⋮----
// Clamp to 0-1 range
⋮----
/**
     * Calculate parallax offset for a node based on its z-depth and camera position
     * Returns {x, y} offset in world coordinates
     */
public calculateParallaxOffset(node: NodeData, cameraSystem: CameraSystem):
⋮----
/**
     * Calculate scale multiplier based on z-depth
     * Nodes closer to camera appear larger
     */
public calculateParallaxScale(node: NodeData): number
⋮----
setNavigationHandler(handler: (targetId: string | number) => void)
⋮----
private getGuideFromPool(): GuideSprite
⋮----
// Hit Area / Background
⋮----
// Arrow Icon
⋮----
// Use pointertap for reliable click detection
⋮----
guide.alpha = 0; // Fade in
⋮----
private batchSize = 10; // Process 10 nodes per frame
⋮----
setData(data: GraphData, onHover: (id: string | number | null) => void)
⋮----
// Store nodes for batch processing instead of creating all at once
⋮----
processBatch(): boolean
⋮----
createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void): NodeSprite
⋮----
// Start invisible/small for entrance animation
⋮----
// Level 1: Heat dot
⋮----
// Level 2: Glow dot
⋮----
// Level 3: Badge
⋮----
// Background Circle
⋮----
// Progress Track (Dimmed) & Value (Active)
badgeGfx.stroke({ color: badgeColor, width: 3, alpha: 0.2 }); // Track
⋮----
badge.addChild(badgeIcon); // Add text on top of graphics
⋮----
// Selection ring (Moved before cards so it renders behind them)
⋮----
// Level 4: Pixi Mini Card (Hidden by default)
⋮----
// Level 5: Pixi Full Card (Hidden by default)
⋮----
// Entrance Animation
⋮----
delay: Math.random() * 0.3 // Stagger slightly
⋮----
animateHover(container: NodeSprite, isHovered: boolean)
⋮----
// Don't animate hidden/hiding nodes
⋮----
setRenderMode(mode: RenderMode, cameraSystem?: CameraSystem)
⋮----
// Force refresh if we have a camera (either passed or cached)
⋮----
// Reset cache to force update
⋮----
syncSprites(nodes: NodeData[], groupSystem?: GroupSystem)
⋮----
// Apply parallax scale to all child elements for depth effect at all levels
⋮----
// Apply scale to individual elements for depth effect at all levels
⋮----
updateVisibility(nodes: NodeData[])
⋮----
sprite.eventMode = 'none'; // Disable interactions immediately
⋮----
updateCardScale(scale: CardScaleConfig)
⋮----
// Update existing sprites
⋮----
// Re-calculate hit areas immediately
⋮----
updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: EdgeData[])
⋮----
// Return old guides to pool
⋮----
// Apply Blur to Background Layers
⋮----
// Create guides for connected nodes
⋮----
// Don't show guides to hidden nodes
⋮----
// Fade in animation
⋮----
// Sort nodes into focused/unfocused containers
⋮----
// Keep connected nodes and hovered node sharp
⋮----
// Reset: Move everything back to nodesContainer
⋮----
// Force update detail to refresh dimming state
⋮----
render(data: GraphData, groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean)
⋮----
this.drawEdges(data, cameraSystem, groupSystem); // Pass group system for parallax consistency
this.syncGuides(data.nodes, groupSystem); // Pass group system for parallax consistency
this.syncSprites(data.nodes, groupSystem); // Apply parallax effect with group system
⋮----
resetNodeVisuals()
⋮----
// Pop effect: Scale to 0 then back to 1
⋮----
private drawGroups(groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean)
⋮----
// Cache camera transform for parallax calculations
⋮----
// 1. Sync Computed Groups -> Visuals (Enter & Update)
⋮----
// Calculate and store z-depth if not already set
⋮----
// ENTER: "Blackhole" open
⋮----
// Persist color/label data on visual for exit phase
⋮----
// 2. Handle Exits
⋮----
// EXIT: "Blackhole" close
⋮----
// 3. Draw Active Visuals with Parallax
⋮----
// Calculate parallax offset for group
⋮----
// Parallax offset (groups move differently based on depth)
⋮----
// Parallax scale (closer groups appear larger) - LIMITED to prevent overlapping
// Use smaller multiplier (1 instead of 4) to keep groups from overlapping
// Clamp to minimum 0.5 to prevent negative scale (mirroring effect)
⋮----
// Apply parallax offset to group position
⋮----
// Apply parallax offset to label position
⋮----
private drawEdges(data: GraphData, cameraSystem: CameraSystem, groupSystem?: GroupSystem)
⋮----
// Cache camera transform for performance
⋮----
// Optimized parallax offset calculation (inline for performance)
⋮----
// Use group's z-depth for parallax offset if node belongs to a group
// This ensures edges stay consistent with group parallax
⋮----
// Calculate average z-depth for edge styling
⋮----
// Adjust alpha and width based on z-depth (closer = more visible)
⋮----
private syncGuides(nodes: NodeData[], groupSystem?: GroupSystem)
⋮----
const offsetDist = 90; // Increased distance from center
⋮----
// Cache camera transform for performance
⋮----
// Calculate parallax offset for source node (guides should stick to the edge line)
⋮----
// Use group's z-depth for parallax offset if node belongs to a group
⋮----
private updateDetailLevel(cameraSystem: CameraSystem, forceUpdate = false)
⋮----
// Check if anything significant changed to warrant a GSAP dispatch
// We check detail level, render mode, and per-node focus changes
⋮----
// Light update: Just selection rings and hit areas if needed (usually cheap)
⋮----
// Determine Hit Area once per level
⋮----
// Check focus state change
⋮----
// Only update if focus changed or global level changed
// For now, since we have GSAP, we can just fire "to" tweens, GSAP handles overwrites efficiently.
⋮----
// Standard levels
⋮----
// Card levels (Only if using Pixi mode)
⋮----
const animateChild = (child: PIXI.Container, target: number) =>
⋮----
// If aiming for invisible and already invisible, skip
⋮----
// If appearing, make visible immediately
⋮----
private updateSelectionRings(currentZoom: number)
⋮----
public isNodeFocused(nodeIndex: number): boolean
⋮----
private getInterpolatedRingSize(zoom: number): number
⋮----
/**
     * Perform a hit test against all nodes, accounting for current camera and parallax
     */
public hitTest(x: number, y: number, nodes: NodeData[], cameraSystem: CameraSystem): string | number | null
⋮----
// Calculate parallax offset for hit testing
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
import { GraphOverlay } from './GraphOverlay';
import { SearchBar } from './SearchBar';
⋮----
export interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}
⋮----
// Reactive State for Vignette Stability
// We subscribe here so the component reacts immediately to UI changes
⋮----
// Engine reference is managed via store subscription
// Filter syncing is now managed internally by the GraphEngine via store subscription
⋮----
// Viewport Culling for React Components
// We only calculate this if we are in React mode and at a zoom level where cards are visible
⋮----
// Throttle the bounding box calculation and state update
⋮----
// Add padding to prevent pop-in during panning (in world units)
⋮----
// Sort to ensure stable key generation if needed, but ID string check is enough
⋮----
// If overlay is hidden or using Pixi render mode, clear React nodes to save memory
⋮----
// If Pixi mode is active, hide the entire overlay layer
⋮----
// Direct DOM manipulation for performance
⋮----
// Access state directly for performance in tick loop
⋮----
// Get current scales from state to apply during animation loop
⋮----
// The active class is now managed by useEffect, but we still update position here
⋮----
// Sync positions for visible nodes
⋮----
// Calculate parallax offset for 3D effect
⋮----
// Base position with parallax offset
⋮----
// Base visibility logic: Highlight connected nodes, dim others
⋮----
opacity = isFocused ? '1' : '0.2'; // Slightly brighter dim to allow vignette to do the work
⋮----
// Dedicated Effect for Vignette State Stability
// This ensures that even if the engine tick is busy or delayed, the UI state is respected immediately.
// Vignette is temporarily deactivated during bounds tracking (when viewing focused node + connections)
⋮----
// Deactivate vignette if bounds tracking is active, otherwise respect tunnel vision state
⋮----
// Poll for bounds tracking state changes (since it's not in store)
⋮----
const checkBoundsTracking = () =>
⋮----
// Update vignette state based on bounds tracking
⋮----
// Check periodically for bounds tracking state
⋮----
{/* Search Bar - Top Left (Desktop) / Top Center (Mobile) */}
⋮----
{/* Main Dock and Panels (Highest Priority) */}
⋮----
{/* Navigation Layer (Fade out when panels open on mobile) */}
⋮----
{/* Minimap Wrapper */}
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig, AgentConfig, ParallaxConfig, GraphLayer, LayerType } from '../types';
import { ZOOM_LEVELS, DEFAULT_CAMERA_CONFIG, DEFAULT_PARALLAX_CONFIG } from '../utils/constants';
import type { GraphEngine } from '../engine/GraphEngine';
⋮----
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
    activePanel: 'none' | 'settings' | 'filters' | 'group' | 'layers';
    setActivePanel: (panel: 'none' | 'settings' | 'filters' | 'group' | 'layers') => void;

  // Physics & Advanced Controls
  physicsConfig: PhysicsConfig;
  groupingField: GroupingField;
  setPhysicsConfig: (config: Partial<PhysicsConfig>) => void;
  setGroupingField: (field: GroupingField) => void;
  
  // Card Settings
  cardScale: CardScaleConfig;
  setCardScale: (scale: Partial<CardScaleConfig>) => void;

  // Background Settings
  backgroundConfig: BackgroundConfig;
  setBackgroundConfig: (config: Partial<BackgroundConfig>) => void;

  // Camera Settings
  cameraConfig: CameraConfig;
  setCameraConfig: (config: Partial<CameraConfig> | ((prev: CameraConfig) => Partial<CameraConfig>)) => void;

  // Agent Settings
  agentConfig: AgentConfig;
  setAgentConfig: (config: Partial<AgentConfig>) => void;

  // Parallax Settings
  parallaxConfig: ParallaxConfig;
  setParallaxConfig: (config: Partial<ParallaxConfig>) => void;

  // Layer Management
  layers: GraphLayer[];
  toggleLayer: (type: LayerType) => void;
  moveLayer: (type: LayerType, direction: 'up' | 'down') => void;

  // Agent Demo Actions
  assignRandomTargets: () => void;
  clearAllTargets: () => void;
  exitRandomAgents: (count?: number) => void;
  exitAllAgents: () => void;

  // Engine Actions (Proxies)
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  fitToFocusedNode: () => void;
}
⋮----
// Data
⋮----
// Engine Reference
⋮----
// Viewport State
⋮----
// Visual Sync
⋮----
// Selection & Interaction
⋮----
// Controls
⋮----
// Physics & Advanced Controls
⋮----
// Card Settings
⋮----
// Background Settings
⋮----
// Camera Settings
⋮----
// Agent Settings
⋮----
// Parallax Settings
⋮----
// Layer Management
⋮----
// Agent Demo Actions
⋮----
// Engine Actions (Proxies)
⋮----
const withEngine = (get: () => GraphState, fn: (engine: GraphEngine) => void) =>
⋮----
currentLevelDef: ZOOM_LEVELS.BADGES, // Default
⋮----
// Calculate new level definition
⋮----
// Deep merge for panning object to prevent overwrites
⋮----
// === MOVEMENT ===
⋮----
// === VISUAL ===
⋮----
// === COLLISION AVOIDANCE ===
⋮----
// === LASER BEAMING ===
⋮----
// === ENTRANCE/EXIT (WARP) ===
⋮----
// === IDLE BEHAVIOR ===
idleTimeout: 300,           // 5 minutes in seconds
⋮----
// === AGENT TYPES ===
⋮----
// === FORMATION ===
⋮----
// === INTERACTION ===
⋮----
// Agent Demo Actions
```

## File: src/engine/GraphEngine.ts
```typescript
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig, AgentConfig, ParallaxConfig, GraphLayer } from '../types';
import { CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';
⋮----
// Core
import { SignalBus } from './core/SignalBus';
import { EVENTS } from './core/events';
⋮----
// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { BackgroundSystem } from './systems/BackgroundSystem';
import { AgentSystem } from './systems/AgentSystem';
import { ParallaxSystem } from './systems/ParallaxSystem';
import { FilterEngine } from './FilterEngine';
import { FilterState } from '../types/filter';
⋮----
export class GraphEngine
⋮----
// Core
⋮----
// Systems
⋮----
// Data & Config
⋮----
// Sync
⋮----
// Caching for smart diffing
⋮----
constructor(container: HTMLElement)
⋮----
// Initialize Core
⋮----
// Initialize Systems
⋮----
// Init render mode from store
⋮----
// Input system needs access to hit testing which is now visual
⋮----
// Restore Tunnel Vision state if active
⋮----
// Apply initial background config
⋮----
// Subscribe to Filter Store for automatic updates
⋮----
// Navigation Handler (Clicking an arrow guide)
⋮----
// Prevent the tap from being registered as a background click
⋮----
// Update Store
⋮----
// Register data getter for camera tracking
⋮----
// Register all nodes getter for bounds tracking
⋮----
async init(data: GraphData)
⋮----
resolution: window.devicePixelRatio, // Don't force higher resolution
⋮----
// Agent System Setup
// We want agents to be part of the world (move with camera) but ALWAYS on top of nodes.
// We enable sorting on worldContainer and give agents a high z-index.
⋮----
// Initial Layer Apply
⋮----
// Ensure overlay is always on top
⋮----
// Explicit resize to ensure mobile viewport is caught immediately
⋮----
this.overlayContainer.eventMode = 'none'; // Click-through
⋮----
// Process initial batch of nodes
⋮----
// Process batch node creation if pending
⋮----
// Manual pan overrides other movements
⋮----
// 2. Update Background (Parallax)
⋮----
// 3. Update Agents (floating fleet)
// Use deltaMS for smoother animation regardless of FPS
const delta = this.app.ticker.deltaMS / 16.67; // Normalize to ~60fps
⋮----
// 4. Render
⋮----
// Force an initial render so Minimap has content to grab immediately
⋮----
setData(data: GraphData)
⋮----
this.lastVisibleNodeIds = null; // Reset cache on new data
⋮----
// Apply current filters immediately to ensure consistency
⋮----
// If Tunnel Vision is ON and a node is selected, ignore hovers on other nodes
⋮----
// Note: updateFilters already calls updateGroupStructure, so we don't need to call it explicitly here
⋮----
// Initialize counts
⋮----
warmup()
⋮----
// Reduced from 150 to 10 to prevent startup lag/freezing.
// The rest of the stabilization will happen visually.
⋮----
stepPhysics()
⋮----
updateGroupStructure(shouldResetVisuals: boolean = false)
⋮----
// Teleport nodes to avoid cross-screen flying and trigger pop-in
⋮----
// Random scatter within new group
⋮----
private hasFilterStateChanged(state: FilterState): boolean
⋮----
setGroupingEnabled(enabled: boolean)
⋮----
setGroupingField(field: GroupingField)
⋮----
setTunnelVision(_enabled: boolean)
⋮----
// Logic moved to camera system or not needed if tracking is GSAP based
// We can adjust tween duration in CameraSystem if we want 'tight' vs 'loose'
⋮----
setRenderMode(mode: import('../types').RenderMode)
⋮----
updatePhysicsConfig(config: PhysicsConfig)
⋮----
// Only recompute structure if collisionRadius changes (affects group size).
// Other physics changes (orbit, gravity) are applied continuously.
⋮----
updateCameraConfig(config: CameraConfig)
⋮----
updateCardScale(scale: CardScaleConfig)
⋮----
updateAgentConfig(config: AgentConfig)
⋮----
// Handle enabled state change
⋮----
updateBackgroundConfig(config: import('../types').BackgroundConfig)
⋮----
updateParallaxConfig(config: ParallaxConfig)
⋮----
updateLayerConfig(layers: GraphLayer[])
⋮----
// Map layer types to their respective containers
⋮----
// Apply z-index and visibility
// The array is ordered 0 (Top) to N (Bottom) in the UI usually,
// but standard zIndex is 0 (Bottom) to N (Top).
// If the UI list has index 0 as "Top", we need to reverse the index for zIndex.
// Let's assume the UI list is [Top, ..., Bottom].
⋮----
// Higher index in array = Lower zIndex (assuming UI list is Top-to-Bottom)
// OR Lower index in array = Top (standard Layer panel behavior)
⋮----
c.zIndex = zIndex + i; // +i ensures sub-containers (like focused nodes) sit slightly above regular
⋮----
// Special handling for nodes to manage the hiding state transition properly
⋮----
// If we just hid nodes, we might need to reset hover states
⋮----
updateFilters(state: FilterState)
⋮----
// Compute visibility (incorporating force-shown nodes directly)
⋮----
// Smart Diff: If the set of visible nodes hasn't changed, ignore
⋮----
// Only wake up visible nodes to settle new layout
⋮----
// Update count in store for UI
// The subscription guard prevents infinite loops
⋮----
// Recompute groups because empty groups should disappear
// No visual reset needed here (standard filtering animation is handled by updateVisibility)
⋮----
// Force visual sync immediately (optional, but good for responsiveness)
⋮----
// Handle exit/enter animations for smoother transitions
⋮----
getMinimapData()
⋮----
private isVisibleSetEqual(newSet: Set<string | number>): boolean
⋮----
hitTestNode(x: number, y: number): string | number | null
⋮----
handleStoreSelectionChange(nodeId: string | number | null)
⋮----
// Sync Depth Origin to Selection
// This enables "Focus + Depth" exploration flow
⋮----
// Selection affects visibility (Force-Show), so we must update filters to ensure selected node is unhidden
⋮----
handleStoreHoverChange(nodeId: string | number | null)
⋮----
hitTestAgent(x: number, y: number): string | null
⋮----
zoomIn()
zoomOut()
fitView()
fitToFocusedNode(nodeId: string | number)
panTo(x: number, y: number)
getCurrentZoomLevelDef(): ZoomLevelDef
getWorldTransform()
get currentZoom()
get computedGroups()
isNodeFocusedByIndex(index: number)
⋮----
destroy()
```
