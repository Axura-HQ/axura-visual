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
    DevTools.tsx
    GraphCard.tsx
    GraphControls.tsx
    GraphOverlay.tsx
    MiniCard.tsx
    Minimap.tsx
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
  hooks/
    useMinimap.ts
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
tsconfig.node.json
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

interface Props {
    parallaxConfig: ParallaxConfig;
    setParallaxConfig: (config: Partial<ParallaxConfig>) => void;
}

export const ParallaxPanel: React.FC<Props> = ({ parallaxConfig, setParallaxConfig }) => {
    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest flex items-center gap-2">
                    <Layers size={12} className="text-cyan-500" /> 3D Parallax Depth
                </label>
            </div>
            
            {/* Master Toggle */}
            <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                <div className="flex flex-col">
                    <span className="text-[11px] font-medium text-white">Enable Parallax</span>
                    <span className="text-[9px] text-gray-500">3D depth effect on pan/zoom</span>
                </div>
                <div 
                    className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.enabled ? 'bg-cyan-600' : 'bg-gray-700'}`} 
                    onClick={() => setParallaxConfig({ enabled: !parallaxConfig.enabled })}
                >
                    <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>

            {parallaxConfig.enabled && (
                <>
                    {/* Global Settings */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center gap-2 mb-1">
                            <Move3d size={12} className="text-cyan-400" />
                            <span className="text-[11px] font-medium text-white">Global Strength</span>
                        </div>
                        <PhysicsSlider 
                            label="Position Offset" 
                            value={parallaxConfig.strength} 
                            min={0} 
                            max={10} 
                            step={0.1} 
                            onChange={(v) => setParallaxConfig({ strength: v })} 
                        />
                        <PhysicsSlider 
                            label="Scale Depth" 
                            value={parallaxConfig.scaleStrength} 
                            min={0} 
                            max={10} 
                            step={0.1} 
                            onChange={(v) => setParallaxConfig({ scaleStrength: v })} 
                        />
                    </div>

                    {/* Element Toggles */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-2">
                        <div className="flex items-center gap-2 mb-2">
                            <Hexagon size={12} className="text-purple-400" />
                            <span className="text-[11px] font-medium text-white">Element Types</span>
                        </div>
                        
                        {/* Node Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <Box size={10} className="text-blue-400" />
                                <span className="text-[10px] text-gray-300">Nodes</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.nodeDepthEnabled ? 'bg-blue-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ nodeDepthEnabled: !parallaxConfig.nodeDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.nodeDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {/* Agent Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <Maximize2 size={10} className="text-green-400" />
                                <span className="text-[10px] text-gray-300">Agents</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.agentDepthEnabled ? 'bg-green-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ agentDepthEnabled: !parallaxConfig.agentDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.agentDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {/* Group Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <Users size={10} className="text-amber-400" />
                                <span className="text-[10px] text-gray-300">Groups</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.groupDepthEnabled ? 'bg-amber-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ groupDepthEnabled: !parallaxConfig.groupDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.groupDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {/* Edge Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <GitBranch size={10} className="text-pink-400" />
                                <span className="text-[10px] text-gray-300">Edges</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.edgeDepthEnabled ? 'bg-pink-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ edgeDepthEnabled: !parallaxConfig.edgeDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.edgeDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>
                    </div>

                    {/* Info */}
                    <div className="text-[9px] text-gray-500 px-1">
                        Higher strength values create more dramatic depth perception. Each element type can be independently enabled/disabled.
                    </div>
                </>
            )}
        </div>
    );
};
```

## File: src/components/controls/inspector/PhysicsPanel.tsx
```typescript
import React from 'react';
import { RotateCcw } from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { PhysicsConfig } from '../../../types';

interface Props {
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}

export const PhysicsPanel: React.FC<Props> = ({ physics, handlePhysicsChange, resetPhysics }) => (
    <div className="space-y-5">
        <div className="flex justify-between items-center">
            <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Physics Engine</label>
            <button onClick={resetPhysics} className="text-[9px] text-white/30 hover:text-white flex items-center gap-1 uppercase tracking-wider"><RotateCcw size={10} /> Reset</button>
        </div>
        <PhysicsSlider label="Gravity" value={physics.gravity} min={0} max={2} step={0.1} onChange={(v) => handlePhysicsChange('gravity', v)} />
        <PhysicsSlider label="Repulsion" value={physics.repulsion} min={0} max={2} step={0.1} onChange={(v) => handlePhysicsChange('repulsion', v)} />
        <PhysicsSlider label="Collision Radius" value={physics.collisionRadius} min={20} max={250} step={5} onChange={(v) => handlePhysicsChange('collisionRadius', v)} />
        <PhysicsSlider label="Friction (Decay)" value={physics.friction} min={0.5} max={0.99} step={0.01} onChange={(v) => handlePhysicsChange('friction', v)} />
        <PhysicsSlider label="Group Force" value={physics.groupingForce} min={0} max={1} step={0.05} onChange={(v) => handlePhysicsChange('groupingForce', v)} />
    </div>
);
```

## File: src/components/controls/inspector/VisualPanel.tsx
```typescript
import React from 'react';
import { PhysicsSlider } from '../PhysicsSlider';
import { BackgroundConfig } from '../../../types';

interface Props {
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    backgroundConfig: BackgroundConfig;
    setBackgroundConfig: (c: Partial<BackgroundConfig>) => void;
}

export const VisualPanel: React.FC<Props> = ({ isTunnelVisionEnabled, toggleTunnelVision, backgroundConfig, setBackgroundConfig }) => (
    <div className="space-y-3">
        <div className="flex justify-between items-center">
            <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Visuals</label>
        </div>
        <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
            <div className="flex flex-col">
                <span className="text-[11px] font-medium text-white">Tunnel Vision</span>
                <span className="text-[9px] text-gray-500">Focus mode (ADHD friendly)</span>
            </div>
            <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${isTunnelVisionEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`} onClick={toggleTunnelVision}>
                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${isTunnelVisionEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
            </div>
        </div>
        <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
            <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-white flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Atmosphere
                </span>
                <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${backgroundConfig.enabled ? 'bg-indigo-600' : 'bg-gray-700'}`} onClick={() => setBackgroundConfig({ enabled: !backgroundConfig.enabled })}>
                    <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${backgroundConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>
            {backgroundConfig.enabled && (
                <>
                    <PhysicsSlider label="Density" value={backgroundConfig.nebulaDensity} min={0} max={1} step={0.05} onChange={(v) => setBackgroundConfig({ nebulaDensity: v })} />
                    <PhysicsSlider label="Flow Speed" value={backgroundConfig.speed} min={0} max={3} step={0.1} onChange={(v) => setBackgroundConfig({ speed: v })} />
                    <PhysicsSlider label="Opacity" value={backgroundConfig.opacity} min={0} max={1} step={0.05} onChange={(v) => setBackgroundConfig({ opacity: v })} />
                </>
            )}
        </div>
    </div>
);
```

## File: src/components/controls/GroupPanel.tsx
```typescript
import React from 'react';
import { Group, X, ChevronRight } from 'lucide-react';
import { GroupingField } from '../../types';

interface GroupPanelProps {
    isOpen: boolean;
    onClose: () => void;
    isGroupingEnabled: boolean;
    toggleGrouping: () => void;
    groupingField: GroupingField;
    setGroupingField: (field: GroupingField) => void;
}

export const GroupPanel: React.FC<GroupPanelProps> = ({
    isOpen,
    onClose,
    isGroupingEnabled,
    toggleGrouping,
    groupingField,
    setGroupingField
}) => {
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
                    <Group size={14} className="text-graph-teal" />
                    Grouping
                </h2>
                <button onClick={onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-7 custom-scrollbar">
                {/* Grouping Toggle */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Enable Grouping</label>
                        <div
                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`}
                            onClick={toggleGrouping}
                        >
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                    <p className="text-[10px] text-gray-500">
                        Group nodes together based on shared properties to organize the graph layout.
                    </p>
                </div>

                <div className="h-px bg-white/10" />

                {/* Grouping Field Selection */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Group By</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                            <button
                                key={field}
                                onClick={() => setGroupingField(field)}
                                disabled={!isGroupingEnabled}
                                className={`px-3 py-2.5 rounded-lg border text-[10px] uppercase tracking-wide transition-all text-left flex items-center justify-between
                                    ${!isGroupingEnabled ? 'opacity-50 cursor-not-allowed' : ''}
                                    ${groupingField === field && isGroupingEnabled
                                        ? 'bg-graph-teal/10 border-graph-teal/50 text-graph-teal'
                                        : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                            >
                                <span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>
                                {groupingField === field && isGroupingEnabled && <ChevronRight size={12} />}
                            </button>
                        ))}
                    </div>
                    <p className="text-[10px] text-gray-500">
                        Select the property to use for grouping nodes.
                    </p>
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Workforce Graph v2.0 • Grouping Controls
            </div>
        </div>
    );
};
```

## File: src/components/controls/LayerPanel.tsx
```typescript
import React from 'react';
import { Layers, Eye, EyeOff, ChevronUp, ChevronDown, GripVertical, X } from 'lucide-react';
import { useGraphStore } from '../../store/graphStore';
import { LayerType } from '../../types';

interface LayerPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({ isOpen, onClose }) => {
    const layers = useGraphStore(state => state.layers);
    const toggleLayer = useGraphStore(state => state.toggleLayer);
    const moveLayer = useGraphStore(state => state.moveLayer);
    const backgroundConfig = useGraphStore(state => state.backgroundConfig);
    const setBackgroundConfig = useGraphStore(state => state.setBackgroundConfig);

    if (!isOpen) return null;

    return (
        <div
            className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[60vh] rounded-t-3xl border-b-0
                ${isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Floating Panel logic */
                md:h-auto md:w-[288px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
                ${isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
            `}
        >
            {/* Mobile Drag Handle */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                <div className="flex items-center gap-2 text-white">
                    <Layers size={18} className="text-graph-teal" />
                    <span className="font-medium text-sm tracking-wide">MAP LAYERS</span>
                </div>
                <button
                    onClick={onClose}
                    className="text-white/30 hover:text-white transition-colors"
                >
                    <X size={16} />
                </button>
            </div>

            <div className="p-2 space-y-1">
                {/* Graph Layers (Sortable) */}
                {layers.map((layer, index) => (
                    <div 
                        key={layer.type}
                        className="group flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all border border-transparent hover:border-white/5"
                    >
                        {/* Ordering Controls */}
                        <div className="flex flex-col gap-0.5 text-white/30">
                            <button 
                                onClick={() => moveLayer(layer.type, 'up')}
                                disabled={index === 0}
                                className="hover:text-white disabled:opacity-0 transition-colors"
                            >
                                <ChevronUp size={12} />
                            </button>
                            <button 
                                onClick={() => moveLayer(layer.type, 'down')}
                                disabled={index === layers.length - 1}
                                className="hover:text-white disabled:opacity-0 transition-colors"
                            >
                                <ChevronDown size={12} />
                            </button>
                        </div>

                        {/* Label */}
                        <div className="flex-1 text-sm font-medium text-gray-200">
                            {layer.label}
                        </div>

                        {/* Visibility Toggle */}
                        <button
                            onClick={() => toggleLayer(layer.type)}
                            className={`p-1.5 rounded-md transition-all ${
                                layer.visible 
                                    ? 'text-graph-teal bg-graph-teal/10 hover:bg-graph-teal/20' 
                                    : 'text-gray-500 hover:text-gray-300 bg-black/20'
                            }`}
                        >
                            {layer.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                        </button>
                    </div>
                ))}

                {/* Divider */}
                <div className="h-px bg-white/10 my-2 mx-1" />

                {/* Background Layer (Fixed) */}
                <div className="flex items-center gap-3 p-3 rounded-lg bg-black/20 border border-white/5 opacity-80">
                    <div className="w-4 flex justify-center text-white/20">
                        <GripVertical size={12} className="opacity-0" />
                    </div>
                    <div className="flex-1 text-sm font-medium text-gray-400">
                        Space Background
                    </div>
                    <button
                        onClick={() => setBackgroundConfig({ enabled: !backgroundConfig.enabled })}
                        className={`p-1.5 rounded-md transition-all ${
                            backgroundConfig.enabled
                                ? 'text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20' 
                                : 'text-gray-500 hover:text-gray-300 bg-black/20'
                        }`}
                    >
                        {backgroundConfig.enabled ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Use arrows to sort draw order
            </div>
        </div>
    );
};
```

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

## File: src/components/DevTools.tsx
```typescript
import React, { useEffect, useState, useRef } from 'react';
import { useGraphStore } from '../store/graphStore';
import { Activity, X, Bug, Cpu, Layers, MousePointer2, GripHorizontal } from 'lucide-react';

export const DevTools: React.FC = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [stats, setStats] = useState({ 
        fps: 0, 
        nodes: 0, 
        edges: 0, 
        zoom: 0,
        groups: 0,
        pointerX: 0,
        pointerY: 0
    });
    
    // Drag state
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const dragStart = useRef({ x: 0, y: 0 });
    const posStart = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        dragStart.current = { x: e.clientX, y: e.clientY };
        posStart.current = { ...position };

        const handleMouseMove = (e: MouseEvent) => {
            const dx = e.clientX - dragStart.current.x;
            const dy = e.clientY - dragStart.current.y;
            setPosition({
                x: posStart.current.x + dx,
                y: posStart.current.y + dy
            });
        };

        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    const engine = useGraphStore(state => state.engine);
    const data = useGraphStore(state => state.data);
    const requestRef = useRef<number>();

    useEffect(() => {
        if (!isVisible || !engine) return;

        const updateStats = () => {
            if (engine.app && engine.app.ticker) {
                const worldPos = engine.worldContainer ? { x: engine.worldContainer.x, y: engine.worldContainer.y } : { x: 0, y: 0 };
                
                setStats({
                    fps: Math.round(engine.app.ticker.FPS),
                    nodes: data.nodes.length,
                    edges: data.edges.length,
                    zoom: parseFloat(engine.currentZoom.toFixed(2)),
                    groups: engine.computedGroups.size,
                    pointerX: Math.round(worldPos.x),
                    pointerY: Math.round(worldPos.y)
                });
            }
            requestRef.current = requestAnimationFrame(updateStats);
        };

        requestRef.current = requestAnimationFrame(updateStats);

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [isVisible, engine, data]);

    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="fixed bottom-4 left-4 z-50 p-2.5 bg-black/20 hover:bg-black/80 text-gray-500 hover:text-green-400 rounded-lg transition-all backdrop-blur-sm border border-transparent hover:border-green-500/30 active:scale-95 shadow-sm"
                title="Open DevTools"
            >
                <Bug size={18} />
            </button>
        );
    }

    return (
        <div 
            className="fixed bottom-4 left-4 z-50 w-64 bg-[#0a0c0f]/95 border border-green-500/20 rounded-lg shadow-2xl backdrop-blur-md font-mono text-[10px] text-green-400 p-4 select-none animate-in slide-in-from-bottom-2 duration-200"
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        >
            <div 
                className="flex justify-between items-center mb-3 pb-2 border-b border-green-500/20 cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
                    <GripHorizontal size={14} className="text-green-500/30" />
                    <Activity size={14} />
                    Graph Stats
                </div>
                <button 
                    onClick={() => setIsVisible(false)} 
                    className="text-green-500/50 hover:text-green-400 transition-colors p-1"
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <X size={14} />
                </button>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                        <Cpu size={12} />
                        <span>FPS</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className={`font-bold text-sm ${stats.fps < 30 ? 'text-red-500' : 'text-green-400'}`}>
                            {stats.fps}
                        </span>
                        <span className="text-gray-600 text-[9px]">hz</span>
                    </div>
                </div>
                
                <div className="h-px bg-green-500/10 my-2" />

                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-500">Nodes</span>
                        <span className="text-gray-300">{stats.nodes}</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-gray-500">Edges</span>
                        <span className="text-gray-300">{stats.edges}</span>
                    </div>
                    <div className="flex items-center justify-between col-span-2">
                        <div className="flex items-center gap-2 text-gray-500">
                            <Layers size={12} />
                            <span>Active Groups</span>
                        </div>
                        <span className="text-gray-300">{stats.groups}</span>
                    </div>
                </div>
                
                 <div className="h-px bg-green-500/10 my-2" />
                 
                <div className="flex items-center justify-between">
                    <span className="text-gray-500">Zoom Level</span>
                    <span className="text-gray-300">{stats.zoom.toFixed(2)}x</span>
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                        <MousePointer2 size={12} />
                        <span>World Offset</span>
                    </div>
                    <span className="text-gray-300 font-mono">
                        {stats.pointerX}, {stats.pointerY}
                    </span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-500">Device Pixel Ratio</span>
                    <span className="text-gray-300">{window.devicePixelRatio}x</span>
                </div>
            </div>
            
            <div className="mt-4 pt-2 border-t border-green-500/10 text-[9px] text-green-500/30 text-center uppercase tracking-widest font-semibold">
                Workforce Graph Engine
            </div>
        </div>
    );
};
```

## File: src/engine/core/SignalBus.ts
```typescript
type Listener = (...args: any[]) => void;

export class SignalBus {
    private listeners: Map<string, Listener[]> = new Map();

    on(event: string, fn: Listener): this {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)!.push(fn);
        return this;
    }

    off(event: string, fn: Listener): this {
        const list = this.listeners.get(event);
        if (!list) return this;
        
        const index = list.indexOf(fn);
        if (index !== -1) {
            list.splice(index, 1);
        }
        return this;
    }

    emit(event: string, ...args: any[]): boolean {
        const list = this.listeners.get(event);
        if (list && list.length > 0) {
            // Copy list to ensure safety if listeners are removed during emit
            [...list].forEach(fn => fn(...args));
            return true;
        }
        return false;
    }

    removeAllListeners(event?: string): this {
        if (event) {
            this.listeners.delete(event);
        } else {
            this.listeners.clear();
        }
        return this;
    }
}
```

## File: src/engine/core/System.ts
```typescript
import { SignalBus } from './SignalBus';

export interface ISystem {
    init?(): void;
    update?(delta: number, time: number): void;
    resize?(width: number, height: number): void;
    destroy?(): void;
}

export abstract class BaseSystem implements ISystem {
    protected bus: SignalBus;

    constructor(bus: SignalBus) {
        this.bus = bus;
    }

    init(): void {}
    update(_delta: number, _time: number): void {}
    resize(_width: number, _height: number): void {}
    destroy(): void {}
}
```

## File: src/engine/systems/BackgroundSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { NEBULA_COLORS } from '../../utils/constants';
import { BackgroundConfig } from '../../types';

interface Layer {
    sprite: PIXI.TilingSprite;
    speed: number;
    scaleBase: number;
    alphaBase: number;
    mode: 'nebula' | 'stars' | 'dust';
}

export class BackgroundSystem {
    container: PIXI.Container;
    app: PIXI.Application;

    private layers: Layer[] = [];
    private generatedTextures: PIXI.Texture[] = [];

    // Config State
    private config: BackgroundConfig = {
        enabled: true,
        speed: 1.0,
        opacity: 1.0,
        nebulaDensity: 0.5
    };

    constructor(app: PIXI.Application) {
        this.app = app;
        this.container = new PIXI.Container();
        this.container.eventMode = 'none';
    }

    init(width: number, height: number) {
        this.createLayers(width, height);
    }

    resize(width: number, height: number) {
        this.layers.forEach(l => {
            l.sprite.width = width;
            l.sprite.height = height;
        });
    }

    updateConfig(config: BackgroundConfig) {
        this.config = config;
        this.container.visible = config.enabled;

        // Immediate visual updates
        this.layers.forEach(layer => {
            if (layer.mode === 'nebula') {
                // Density affects alpha of nebula layers mainly
                // We map density 0-1 to a multiplier for the base alpha
                const densityMult = 0.5 + (config.nebulaDensity * 1.0);
                layer.sprite.alpha = layer.alphaBase * config.opacity * densityMult;
            } else {
                layer.sprite.alpha = layer.alphaBase * config.opacity;
            }
        });
    }

    /**
     * Creates a soft radial gradient texture (a "puff") to be used as a stamp.
     */
    private createBrushTexture(radius: number, color: number): PIXI.Texture {
        const canvas = document.createElement('canvas');
        const size = radius * 2;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return PIXI.Texture.EMPTY;

        const cx = radius;
        const cy = radius;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);

        // Convert hex color to string
        const r = (color >> 16) & 0xFF;
        const g = (color >> 8) & 0xFF;
        const b = color & 0xFF;

        grad.addColorStop(0, `rgba(${r},${g},${b}, 1)`);
        grad.addColorStop(0.4, `rgba(${r},${g},${b}, 0.5)`);
        grad.addColorStop(1, `rgba(${r},${g},${b}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        return PIXI.Texture.from(canvas);
    }

    /**
     * Generates a seamless cloud texture by stamping soft brushes randomly.
     */
    private createCloudTexture(color: number, count: number, scaleRange: [number, number]): PIXI.Texture {
        const renderSize = 1024;
        // Create a brush for this cloud set
        const brushTex = this.createBrushTexture(128, color); // Base radius 128

        const tempContainer = new PIXI.Container();

        // We need to draw multiple times to handle wrapping manually for seamless tiling
        const wrapDraw = (x: number, y: number, scale: number, alpha: number) => {
            const sprite = new PIXI.Sprite(brushTex);
            sprite.anchor.set(0.5);
            sprite.x = x;
            sprite.y = y;
            sprite.scale.set(scale);
            sprite.alpha = alpha;
            sprite.blendMode = 'add'; // Additive blending for gas effect
            tempContainer.addChild(sprite);
        };

        for (let i = 0; i < count; i++) {
            const x = Math.random() * renderSize;
            const y = Math.random() * renderSize;
            const scale = scaleRange[0] + Math.random() * (scaleRange[1] - scaleRange[0]);
            const alpha = 0.05 + Math.random() * 0.1;

            // Draw center
            wrapDraw(x, y, scale, alpha);

            // Check wrapping
            const r = 128 * scale; // Approx visual radius
            if (x < r) wrapDraw(x + renderSize, y, scale, alpha);
            if (x > renderSize - r) wrapDraw(x - renderSize, y, scale, alpha);
            if (y < r) wrapDraw(x, y + renderSize, scale, alpha);
            if (y > renderSize - r) wrapDraw(x, y - renderSize, scale, alpha);

            // Corners
            if (x < r && y < r) wrapDraw(x + renderSize, y + renderSize, scale, alpha);
            if (x > renderSize - r && y > renderSize - r) wrapDraw(x - renderSize, y - renderSize, scale, alpha);
            if (x < r && y > renderSize - r) wrapDraw(x + renderSize, y - renderSize, scale, alpha);
            if (x > renderSize - r && y < r) wrapDraw(x - renderSize, y + renderSize, scale, alpha);
        }

        const texture = this.app.renderer.generateTexture({
            target: tempContainer,
            resolution: 0.5, // Lower resolution for soft blurry clouds is fine and performs better
            frame: new PIXI.Rectangle(0, 0, renderSize, renderSize)
        });

        // Cleanup
        brushTex.destroy(true);
        tempContainer.destroy({ children: true });

        this.generatedTextures.push(texture);
        return texture;
    }

    private createLayers(w: number, h: number) {
        // Background Fill
        const bg = new PIXI.Graphics();
        bg.rect(0, 0, w, h);
        bg.fill(NEBULA_COLORS.void);
        this.container.addChild(bg);

        this.app.renderer.on('resize', () => {
            bg.clear();
            bg.rect(0, 0, this.app.screen.width, this.app.screen.height);
            bg.fill(NEBULA_COLORS.void);
        });

        // 1. Deep Primary Nebula (Indigo/Blue)
        // Large, slow moving, forms the "body"
        this.addLayer(this.createCloudTexture(NEBULA_COLORS.nebulaPrimary, 40, [1.5, 3.0]), {
            speed: 0.05, scaleBase: 2.0, alphaBase: 0.5, mode: 'nebula'
        }, w, h);

        // 2. Secondary Highlights (Teal/Green)
        // Smaller details, slightly faster
        this.addLayer(this.createCloudTexture(NEBULA_COLORS.nebulaSecondary, 60, [1.0, 2.0]), {
            speed: 0.08, scaleBase: 1.5, alphaBase: 0.4, mode: 'nebula'
        }, w, h);

        // 3. Dust / Noise (Subtle grit)
        // Uses simple noise for texture
        const dustGfx = new PIXI.Graphics();
        dustGfx.rect(0, 0, 512, 512).fill({ alpha: 0 });
        for (let i = 0; i < 300; i++) {
            dustGfx.circle(Math.random() * 512, Math.random() * 512, Math.random()).fill({ color: 0xffffff, alpha: 0.1 });
        }
        const dustTex = this.app.renderer.generateTexture({ target: dustGfx });
        this.generatedTextures.push(dustTex);

        this.addLayer(dustTex, {
            speed: 0.15, scaleBase: 1.0, alphaBase: 0.3, mode: 'dust'
        }, w, h);

        // 4. Stars
        const starGfx = new PIXI.Graphics();
        starGfx.rect(0, 0, 1024, 1024).fill({ alpha: 0 });
        for (let i = 0; i < 150; i++) {
            const r = Math.random();
            const alpha = Math.random() * 0.8 + 0.2;
            starGfx.circle(Math.random() * 1024, Math.random() * 1024, r * 1.5).fill({ color: 0xffffff, alpha });
        }
        const starTex = this.app.renderer.generateTexture({ target: starGfx });
        this.generatedTextures.push(starTex);

        this.addLayer(starTex, {
            speed: 0.02, scaleBase: 1.0, alphaBase: 0.9, mode: 'stars'
        }, w, h);
    }

    private addLayer(texture: PIXI.Texture, config: Omit<Layer, 'sprite'>, w: number, h: number) {
        const sprite = new PIXI.TilingSprite({ texture, width: w, height: h });
        sprite.tileScale.set(config.scaleBase);

        if (config.mode === 'nebula') {
            sprite.blendMode = 'add'; // Additive blending for that glowing look
        }

        sprite.alpha = config.alphaBase; // Initial alpha
        this.container.addChild(sprite);
        this.layers.push({ ...config, sprite });
    }

    update(worldX: number, worldY: number, zoom: number) {
        if (!this.config.enabled) return;

        const globalSpeed = this.config.speed;

        this.layers.forEach(layer => {
            // Parallax movement
            const speed = layer.speed * globalSpeed;
            layer.sprite.tilePosition.x = -(worldX * speed);
            layer.sprite.tilePosition.y = -(worldY * speed);

            // Depth Zoom effect:
            // As we zoom in, the layers should scale up slightly to feel like we are moving "into" them.
            // But we limit it so it doesn't get too blurry.
            // Pivot around 0.5 zoom
            const depthFactor = (zoom - 0.5) * (layer.speed * 0.8);
            layer.sprite.tileScale.set(layer.scaleBase * (1 + depthFactor));

            // Dynamic Alpha based on zoom (fade out stars when zoomed in too much to focus on data)
            let targetAlpha = layer.alphaBase * this.config.opacity;

            if (layer.mode === 'nebula') {
                targetAlpha *= (0.5 + this.config.nebulaDensity);
            }

            // Fade out background layers when very deep to avoid visual noise behind cards
            if (zoom > 2.0) {
                targetAlpha *= Math.max(0.2, 1 - (zoom - 2.0) * 0.5);
            }

            layer.sprite.alpha = targetAlpha;
        });
    }

    destroy() {
        this.generatedTextures.forEach(t => t.destroy(true));
        this.container.destroy({ children: true });
    }
}
```

## File: src/engine/visuals/shared.ts
```typescript
import * as PIXI from 'pixi.js';

export const TEXT_STYLES = {
    BASE: { fontFamily: 'Inter, system-ui, sans-serif' },
    TAG: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fontWeight: 'bold' as const, letterSpacing: 1 },
    STATUS: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 8, fill: 0x6b7280 },
    NAME_FULL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '600' as const, fill: 0xffffff },
    NAME_MINI: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '500' as const, fill: 0xffffff },
    LABEL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0x6b7280 },
    VALUE: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0xffffff, fontWeight: '500' as const },
    ICON: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 18 },
    TYPE_MONO: { fontFamily: 'SF Mono, monospace', fontSize: 9, letterSpacing: 1 }
};

export function createCardBg(w: number, h: number, r: number): PIXI.Graphics {
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, r);
    bg.fill({ color: 0x0f1217, alpha: 1 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    return bg;
}

export function createMaskedBar(w: number, h: number, r: number, color: number, isVertical: boolean): PIXI.Container {
    const container = new PIXI.Container();
    const bar = new PIXI.Graphics();
    
    if (isVertical) {
        bar.rect(0, 0, 4, h);
    } else {
        bar.rect(0, 0, w, 4);
    }
    bar.fill({ color });

    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, r);
    mask.fill(0xffffff);
    
    bar.mask = mask;
    container.addChild(mask);
    container.addChild(bar);
    
    return container;
}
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

## File: src/utils/mockData.ts
```typescript
import { GraphData, NodeData, EdgeData, GroupData } from '../types';
import { COLORS } from './constants';

export const generateGraphData = (): GraphData => {
    const nodes: NodeData[] = [];
    const edges: EdgeData[] = [];
    const groups: GroupData[] = [];
    const types = ['project', 'task', 'person', 'milestone', 'blocker'] as const;
    const statuses = ['active', 'pending', 'completed', 'blocked'] as const;
    const names = [
        'API Integration', 'UI Redesign', 'Database Migration', 'Auth System',
        'Sarah Chen', 'Mike Ross', 'Alex Kim', 'Jordan Lee', 'Casey Brown',
        'Sprint Review', 'Launch v2.0', 'Q4 Goals', 'Security Audit',
        'Performance Fix', 'Bug Triage', 'Code Review', 'Deploy Pipeline'
    ];
    
    const groupDefinitions = [
        { id: 'g1', name: 'Core Platform', color: COLORS.project, x: 0, y: 0 },
        { id: 'g2', name: 'Mobile App', color: COLORS.person, x: 800, y: -400 },
        { id: 'g3', name: 'Analytics', color: COLORS.task, x: -600, y: 400 },
        { id: 'g4', name: 'Security', color: COLORS.blocker, x: 400, y: 600 },
        { id: 'g5', name: 'Design Sys', color: COLORS.milestone, x: -800, y: -300 }
    ];
    
    groups.push(...groupDefinitions.map(({id, name, color}) => ({ id, name, color })));
    
    for (let i = 0; i < 80; i++) {
        const groupIndex = Math.floor(Math.random() * groupDefinitions.length);
        const group = groupDefinitions[groupIndex];
        
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 300 + 50;
        
        nodes.push({
            id: `n-${i}`,
            x: group.x + Math.cos(angle) * dist,
            y: group.y + Math.sin(angle) * dist,
            type: types[Math.floor(Math.random() * types.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            name: names[Math.floor(Math.random() * names.length)],
            priority: Math.floor(Math.random() * 5) + 1,
            progress: Math.floor(Math.random() * 100),
            assignees: Math.floor(Math.random() * 4) + 1,
            heat: Math.random(),
            groupId: group.id
        });
    }
    
    for (let i = 0; i < nodes.length; i++) {
        const numConnections = Math.floor(Math.random() * 3) + 1;
        for (let j = 0; j < numConnections; j++) {
            const target = Math.floor(Math.random() * nodes.length);
            if (target !== i) {
                edges.push({
                    source: i,
                    target: target,
                    strength: Math.random() * 0.5 + 0.5
                });
            }
        }
    }
    
    return { nodes, edges, groups };
};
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
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

## File: tailwind.config.js
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['SF Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        graph: {
          bg: '#0a0c0f',
          panel: 'rgba(15, 18, 23, 0.9)',
          teal: '#38bdba',
          amber: '#f59e42',
          text: '#e8f4f3',
          muted: '#6b7280'
        }
      }
    },
  },
  plugins: [],
}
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

## File: tsconfig.node.json
```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

## File: vite.config.d.ts
```typescript
declare const _default: import("vite").UserConfig;
export default _default;
```

## File: vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'WorkforceGraph',
      fileName: (format) => `workforce-graph.${format}.js`
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM'
        }
      }
    }
  }
});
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

## File: src/components/controls/PhysicsSlider.tsx
```typescript
import React from 'react';

interface PhysicsSliderProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (val: number) => void;
}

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
```

## File: src/components/GraphOverlay.tsx
```typescript
import { forwardRef } from 'react';
import { NodeData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { useGraphStore } from '../store/graphStore';

interface GraphOverlayProps {
    nodes: NodeData[];
    setNodeRef: (id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => void;
}

export const GraphOverlay = forwardRef<HTMLDivElement, GraphOverlayProps>(({ nodes, setNodeRef }, ref) => {
    const { mini, full } = useGraphStore(state => state.cardScale);
    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-full h-full pointer-events-none origin-top-left will-change-transform opacity-0 transition-opacity duration-200"
        >
            <div id="mini-overlay" style={{ display: 'none' }}>
                {nodes.map(node => (
                    <MiniCard
                        key={`mini-${node.id}`}
                        node={node}
                        ref={(el) => setNodeRef(node.id, 'mini', el)}
                        style={{ transform: `translate(${node.x}px, ${node.y}px) scale(${mini})` }}
                    />
                ))}
            </div>
            
            <div id="full-overlay" style={{ display: 'none' }}>
                {nodes.map(node => (
                    <GraphCard
                        key={`full-${node.id}`}
                        node={node}
                        ref={(el) => setNodeRef(node.id, 'full', el)}
                        style={{ transform: `translate(${node.x}px, ${node.y}px) scale(${full})` }}
                    />
                ))}
            </div>
        </div>
    );
});
GraphOverlay.displayName = 'GraphOverlay';
```

## File: src/components/SearchBar.tsx
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { Search, X, CornerDownLeft, Command } from 'lucide-react';
import { useGraphStore } from '../store/graphStore';
import { searchNodes, getTypeIcon, getColorString } from '../utils/helpers';
import { NodeData } from '../types';

export const SearchBar: React.FC = () => {
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [results, setResults] = useState<NodeData[]>([]);
    
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Store Actions
    const nodes = useGraphStore(state => state.data.nodes);
    const setSelectedNode = useGraphStore(state => state.setSelectedNode);
    const fitToFocusedNode = useGraphStore(state => state.fitToFocusedNode);

    // Search Logic
    useEffect(() => {
        if (!query) {
            setResults([]);
            setIsOpen(false);
            return;
        }
        const matches = searchNodes(nodes, query);
        setResults(matches);
        setIsOpen(matches.length > 0);
        setActiveIndex(-1); // Reset selection on new query
    }, [query, nodes]);

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Command/Ctrl + K to focus
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                inputRef.current?.focus();
            }

            if (!isOpen) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeIndex >= 0 && results[activeIndex]) {
                    handleSelect(results[activeIndex]);
                } else if (results.length > 0) {
                    handleSelect(results[0]);
                }
            } else if (e.key === 'Escape') {
                setIsOpen(false);
                inputRef.current?.blur();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, results, activeIndex]);

    // Click Outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (node: NodeData) => {
        setSelectedNode(node.id);
        
        // Small delay to allow store update before flying
        setTimeout(() => fitToFocusedNode(), 10);
        
        setQuery(''); 
        setIsOpen(false);
        inputRef.current?.blur();
    };

    const isExpanded = isOpen || query.length > 0;

    return (
        <div 
            ref={containerRef}
            className={`fixed z-50 transition-all duration-300 ease-out font-sans pointer-events-auto
                /* Mobile: Top center with margin, preventing overlap with top-right elements */
                top-4 left-4 right-16
                /* Desktop: Top Left specific width */
                md:top-6 md:left-6 md:right-auto
                ${isExpanded ? 'md:w-96' : 'md:w-12 hover:md:w-96 focus-within:md:w-96'}
            `}
        >
            {/* Input Container */}
            <div className={`
                relative flex items-center bg-[#1c1f26]/90 backdrop-blur-xl border border-white/10 
                rounded-2xl shadow-2xl transition-all duration-200 group overflow-hidden
                ${isOpen ? 'rounded-b-none border-b-0 bg-[#1c1f26]' : 'hover:bg-[#1c1f26]'}
            `}>
                <div className="w-12 flex justify-center items-center text-gray-400 group-focus-within:text-graph-teal transition-colors shrink-0">
                    <Search size={20} />
                </div>
                
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => query && setResults.length > 0 && setIsOpen(true)}
                    placeholder="Search..."
                    className="w-full bg-transparent text-white px-3 py-3.5 outline-none placeholder-gray-500 font-sans"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck="false"
                />

                <div className="pr-3 flex items-center gap-2 shrink-0">
                    {query ? (
                        <button 
                            onClick={() => { setQuery(''); inputRef.current?.focus(); }}
                            className="p-1 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                        >
                            <X size={16} />
                        </button>
                    ) : (
                        <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded bg-white/5 border border-white/5 text-[10px] text-gray-500 font-mono select-none pointer-events-none">
                            <Command size={10} />
                            <span>K</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Dropdown Results */}
            {isOpen && (
                <div className="absolute top-full left-0 w-full bg-[#1c1f26]/95 backdrop-blur-xl border border-t-0 border-white/10 rounded-b-2xl shadow-xl overflow-hidden animate-slide-down">
                    <div className="max-h-[60vh] overflow-y-auto custom-scrollbar py-1">
                        {results.length > 0 ? (
                            <>
                                <div className="px-4 py-2 text-[10px] uppercase tracking-wider text-gray-500 font-semibold select-none">
                                    Best Matches
                                </div>
                                {results.map((node, index) => {
                                    const isActive = index === activeIndex;
                                    const color = getColorString(node.type);
                                    
                                    return (
                                        <button
                                            key={node.id}
                                            onClick={() => handleSelect(node)}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            className={`
                                                w-full px-4 py-3 flex items-center gap-3 text-left transition-all duration-150
                                                ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}
                                            `}
                                        >
                                            {/* Node Icon / Avatar */}
                                            <div 
                                                className="w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-lg shrink-0 transition-transform duration-200"
                                                style={{ 
                                                    backgroundColor: `${color}30`, 
                                                    color: color, 
                                                    border: `1px solid ${color}60`,
                                                    transform: isActive ? 'scale(1.1)' : 'scale(1)'
                                                }}
                                            >
                                                {getTypeIcon(node.type)}
                                            </div>

                                            {/* Text Info */}
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm text-gray-200 font-medium truncate">
                                                    {highlightMatch(node.name, query)}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${getStatusColor(node.status)}`}></span>
                                                    <span className="text-[10px] text-gray-500 uppercase tracking-wide truncate">
                                                        {node.type} • {node.status}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Enter hint */}
                                            {isActive && (
                                                <div className="text-gray-500 hidden sm:block">
                                                    <CornerDownLeft size={14} />
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </>
                        ) : (
                            <div className="p-8 text-center text-gray-500">
                                <p className="text-sm">No results found for "{query}"</p>
                            </div>
                        )}
                    </div>
                    
                    {/* Footer / Legend */}
                    <div className="px-4 py-2 bg-black/20 border-t border-white/5 flex items-center justify-between text-[10px] text-gray-500">
                         <span>Navigate <span className="font-mono text-gray-400">↑↓</span></span>
                         <span>Select <span className="font-mono text-gray-400">↵</span></span>
                    </div>
                </div>
            )}
        </div>
    );
};

// Helper to escape regex special characters
const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); 
};

// Helper to highlight text
const highlightMatch = (text: string, query: string) => {
    if (!query) return text;
    const escapedQuery = escapeRegExp(query);
    const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));
    return (
        <span>
            {parts.map((part, i) => 
                part.toLowerCase() === query.toLowerCase() ? (
                    <span key={i} className="text-white font-bold underline decoration-graph-teal decoration-2 underline-offset-2">{part}</span>
                ) : (
                    <span key={i}>{part}</span>
                )
            )}
        </span>
    );
};

const getStatusColor = (status: string) => {
    switch (status) {
        case 'active': return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]';
        case 'blocked': return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]';
        case 'completed': return 'bg-blue-500';
        default: return 'bg-gray-500';
    }
};
```

## File: src/engine/core/events.ts
```typescript
export const EVENTS = {
    APP: {
        INIT: 'APP:INIT',
        RESIZE: 'APP:RESIZE',
        DESTROY: 'APP:DESTROY',
        TICK: 'APP:TICK'
    },
    GRAPH: {
        DATA_SET: 'GRAPH:DATA_SET',
        DATA_UPDATED: 'GRAPH:DATA_UPDATED',
        NODE_SELECTED: 'GRAPH:NODE_SELECTED',
        NODE_HOVERED: 'GRAPH:NODE_HOVERED',
        FILTERS_UPDATED: 'GRAPH:FILTERS_UPDATED'
    },
    INPUT: {
        TAP: 'INPUT:TAP',
        DRAG_START: 'INPUT:DRAG_START',
        DRAG_END: 'INPUT:DRAG_END',
        ZOOM: 'INPUT:ZOOM',
        PAN: 'INPUT:PAN'
    },
    CAMERA: {
        PAN: 'CAMERA:PAN',
        ZOOM_SET: 'CAMERA:ZOOM_SET',
        ZOOM_SCALE: 'CAMERA:ZOOM_SCALE',
        ZOOM_STEP: 'CAMERA:ZOOM_STEP',
        MOMENTUM: 'CAMERA:MOMENTUM',
        STOP_TRACKING: 'CAMERA:STOP_TRACKING'
    },
    SYSTEM: {
        PHYSICS_CONFIG_UPDATE: 'SYSTEM:PHYSICS_CONFIG_UPDATE',
        RENDER_CONFIG_UPDATE: 'SYSTEM:RENDER_CONFIG_UPDATE',
        INPUT_CONFIG_UPDATE: 'SYSTEM:INPUT_CONFIG_UPDATE',
        AGENT_CONFIG_UPDATE: 'SYSTEM:AGENT_CONFIG_UPDATE',
        BACKGROUND_CONFIG_UPDATE: 'SYSTEM:BACKGROUND_CONFIG_UPDATE'
    }
} as const;

export type EventType = typeof EVENTS[keyof typeof EVENTS][keyof typeof EVENTS[keyof typeof EVENTS]];
```

## File: src/engine/systems/ParallaxSystem.ts
```typescript
import { ParallaxConfig } from '../../types';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

const DEFAULT_CONFIG: ParallaxConfig = {
    enabled: true,
    strength: 3.5,
    scaleStrength: 2.5,
    nodeDepthEnabled: true,
    agentDepthEnabled: true,
    groupDepthEnabled: true,
    edgeDepthEnabled: true
};

export class ParallaxSystem extends BaseSystem {
    config: ParallaxConfig = { ...DEFAULT_CONFIG };

    constructor(bus: SignalBus) {
        super(bus);
    }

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
    ): { x: number, y: number } {
        if (!this.config.enabled) return { x: 0, y: 0 };

        // World to Screen
        const sx = worldX * cameraTransform.scale + cameraTransform.x;
        const sy = worldY * cameraTransform.scale + cameraTransform.y;

        // Screen to NDC (-1 to 1)
        const distX = (sx - screen.width / 2) / (screen.width / 2);
        const distY = (sy - screen.height / 2) / (screen.height / 2);

        return this.getOffset(distX, distY, zDepth);
    }

    updateConfig(config: Partial<ParallaxConfig>) {
        this.config = { ...this.config, ...config };
    }

    /**
     * Standard parallax offset calculation
     * @param distX Normalized distance from center X (-1 to 1)
     * @param distY Normalized distance from center Y (-1 to 1)
     * @param zDepth Z-Depth (0 to 1)
     */
    getOffset(distX: number, distY: number, zDepth: number): { x: number, y: number } {
        if (!this.config.enabled) return { x: 0, y: 0 };
        // Base multiplier 100 matches the previous standard in systems
        const factor = zDepth * this.config.strength * 100;
        return {
            x: distX * factor,
            y: distY * factor
        };
    }

    /**
     * Standard parallax scale calculation
     * @param zDepth Z-Depth (0 to 1)
     * @param strengthMultiplier Optional multiplier for specific elements (default 4)
     */
    getScale(zDepth: number, strengthMultiplier: number = 4): number {
        if (!this.config.enabled) return 1;
        return Math.max(0.3, 1 + (zDepth - 0.5) * this.config.scaleStrength * strengthMultiplier);
    }
}
```

## File: src/hooks/useMinimap.ts
```typescript
import { useEffect, useRef, useState } from 'react';
import { COLORS } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';

export const useMinimap = (expanded: boolean) => {
    const data = useGraphStore(state => state.data);
    const engine = useGraphStore(state => state.engine);
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();
    
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const minimapDragStart = useRef({ x: 0, y: 0 });
    const positionStart = useRef({ x: 0, y: 0 });
    
    const transformRef = useRef<{
        scale: number;
        offsetX: number;
        offsetY: number;
        bounds: { minX: number; minY: number; maxX: number; maxY: number };
    }>({ scale: 1, offsetX: 0, offsetY: 0, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } });
    
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const width = expanded ? 300 : 200;
        const height = expanded ? 200 : 150;
        
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        if (data.nodes.length > 0) {
            data.nodes.forEach(node => {
                minX = Math.min(minX, node.x);
                minY = Math.min(minY, node.y);
                maxX = Math.max(maxX, node.x);
                maxY = Math.max(maxY, node.y);
            });
        } else {
            minX = -100; minY = -100; maxX = 100; maxY = 100;
        }
        
        const padding = 50;
        const contentWidth = maxX - minX + padding * 2;
        const contentHeight = maxY - minY + padding * 2;
        const margin = 20;
        const scale = Math.min((width - margin * 2) / contentWidth, (height - margin * 2) / contentHeight);
        
        const offsetX = (width - contentWidth * scale) / 2 - minX * scale + padding * scale;
        const offsetY = (height - contentHeight * scale) / 2 - minY * scale + padding * scale;
        
        transformRef.current = { scale, offsetX, offsetY, bounds: { minX, minY, maxX, maxY } };
        
        const render = () => {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = 'rgba(10, 12, 15, 0.5)';
            ctx.fillRect(0, 0, width, height);
            
            data.nodes.forEach(node => {
                const cx = node.x * scale + offsetX;
                const cy = node.y * scale + offsetY;
                if (cx < -5 || cx > width + 5 || cy < -5 || cy > height + 5) return;
                
                const colorHex = COLORS[node.type as keyof typeof COLORS] as number;
                const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;
                ctx.beginPath();
                ctx.arc(cx, cy, expanded ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = colorString;
                ctx.fill();
            });
            
            if (engine && engine.app.renderer) {
                const wt = engine.getWorldTransform();
                const vpX = (-wt.x / wt.scale) * scale + offsetX;
                const vpY = (-wt.y / wt.scale) * scale + offsetY;
                const vpW = (engine.app.screen.width / wt.scale) * scale;
                const vpH = (engine.app.screen.height / wt.scale) * scale;
                
                ctx.strokeStyle = '#38bdba';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(vpX, vpY, vpW, vpH);
                ctx.fillStyle = 'rgba(56, 189, 186, 0.1)';
                ctx.fillRect(vpX, vpY, vpW, vpH);
            }
            animationRef.current = requestAnimationFrame(render);
        };
        render();
        return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
    }, [data, engine, expanded]);

    // Handlers... (drag, pan) - condensed for brevity but functional
    const handleMinimapMouseDown = (e: React.MouseEvent) => {
        minimapDragStart.current = { x: e.clientX, y: e.clientY };
        positionStart.current = { ...position };
        const mm = (ev: MouseEvent) => {
            setPosition({
                x: positionStart.current.x + (ev.clientX - minimapDragStart.current.x),
                y: positionStart.current.y + (ev.clientY - minimapDragStart.current.y)
            });
        };
        const mu = () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
        window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };

    const handleCanvasMouseDown = (e: React.MouseEvent) => {
        if (!engine) return;
        const start = { x: e.clientX, y: e.clientY };
        const wStart = engine.getWorldTransform();
        const mm = (ev: MouseEvent) => {
            const dx = (ev.clientX - start.x) / transformRef.current.scale;
            const dy = (ev.clientY - start.y) / transformRef.current.scale;
            engine.worldContainer.x = wStart.x - dx * engine.currentZoom;
            engine.worldContainer.y = wStart.y - dy * engine.currentZoom;
        };
        const mu = (ev: MouseEvent) => {
            window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
            if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) {
                const rect = canvasRef.current!.getBoundingClientRect();
                const wx = (ev.clientX - rect.left - transformRef.current.offsetX) / transformRef.current.scale;
                const wy = (ev.clientY - rect.top - transformRef.current.offsetY) / transformRef.current.scale;
                engine.panTo(wx, wy);
            }
        };
        window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };

    return { canvasRef, position, handleMinimapMouseDown, handleCanvasMouseDown };
};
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

interface Props {
    agentConfig: AgentConfig;
    setAgentConfig: (c: Partial<AgentConfig>) => void;
    assignRandomTargets: () => void;
    clearAllTargets: () => void;
    exitRandomAgents: (count?: number) => void;
    exitAllAgents: () => void;
}

type SectionKey = 'movement' | 'visual' | 'avoidance' | 'beaming' | 'warp' | 'idle' | 'types' | 'formation' | 'interaction';

interface SectionProps {
    title: string;
    icon: React.ReactNode;
    isOpen: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}

const CollapsibleSection: React.FC<SectionProps> = ({ title, icon, isOpen, onToggle, children }) => (
    <div className="border border-white/5 rounded-lg overflow-hidden">
        <button 
            onClick={onToggle}
            className="w-full flex items-center justify-between p-2 bg-white/5 hover:bg-white/10 transition-colors"
        >
            <div className="flex items-center gap-2">
                {icon}
                <span className="text-[10px] font-medium text-gray-300 uppercase tracking-wider">{title}</span>
            </div>
            {isOpen ? <ChevronDown size={12} className="text-gray-500" /> : <ChevronRight size={12} className="text-gray-500" />}
        </button>
        {isOpen && (
            <div className="p-3 space-y-3 bg-black/20">
                {children}
            </div>
        )}
    </div>
);

export const AgentPanel: React.FC<Props> = ({ 
    agentConfig, 
    setAgentConfig, 
    assignRandomTargets, 
    clearAllTargets, 
    exitRandomAgents, 
    exitAllAgents 
}) => {
    const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
        movement: true,
        visual: false,
        avoidance: false,
        beaming: false,
        warp: false,
        idle: false,
        types: false,
        formation: false,
        interaction: false
    });

    const toggleSection = (key: SectionKey) => {
        setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3 max-h-[70vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-white flex items-center gap-2">
                    <Bot size={12} className="text-purple-400" /> Agent Fleet
                </span>
                <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.enabled ? 'bg-purple-600' : 'bg-gray-700'}`} onClick={() => setAgentConfig({ enabled: !agentConfig.enabled })}>
                    <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>

            {agentConfig.enabled && (
                <>
                    {/* Basic Controls */}
                    <div className="space-y-2 pb-2 border-b border-white/10">
                        <PhysicsSlider label="Count" value={agentConfig.count} min={0} max={50} step={1} onChange={(v) => setAgentConfig({ count: v })} />
                    </div>

                    {/* Movement Section */}
                    <CollapsibleSection 
                        title="Movement" 
                        icon={<Move size={12} className="text-blue-400" />}
                        isOpen={openSections.movement}
                        onToggle={() => toggleSection('movement')}
                    >
                        <PhysicsSlider label="Speed" value={agentConfig.speed} min={0.1} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ speed: v })} />
                        <PhysicsSlider label="Acceleration" value={agentConfig.acceleration} min={0.1} max={2.0} step={0.05} onChange={(v) => setAgentConfig({ acceleration: v })} />
                        <PhysicsSlider label="Deceleration" value={agentConfig.deceleration} min={0.1} max={2.0} step={0.05} onChange={(v) => setAgentConfig({ deceleration: v })} />
                        <PhysicsSlider label="Turn Speed" value={agentConfig.turnSpeed} min={0.01} max={0.5} step={0.01} onChange={(v) => setAgentConfig({ turnSpeed: v })} />
                        <PhysicsSlider label="Orbit Speed" value={agentConfig.orbitSpeed} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ orbitSpeed: v })} />
                        <PhysicsSlider label="Orbit Radius" value={agentConfig.orbitRadius} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ orbitRadius: v })} />
                        <PhysicsSlider label="Orbit Tilt" value={agentConfig.orbitTilt} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ orbitTilt: v })} />
                        <PhysicsSlider label="Orbit Variation" value={agentConfig.orbitVariation} min={0} max={0.5} step={0.05} onChange={(v) => setAgentConfig({ orbitVariation: v })} />
                    </CollapsibleSection>

                    {/* Visual Section */}
                    <CollapsibleSection 
                        title="Visual" 
                        icon={<Eye size={12} className="text-green-400" />}
                        isOpen={openSections.visual}
                        onToggle={() => toggleSection('visual')}
                    >
                        <PhysicsSlider label="Size" value={agentConfig.size} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ size: v })} />
                        <PhysicsSlider label="Size Variation" value={agentConfig.sizeVariation} min={0} max={0.5} step={0.05} onChange={(v) => setAgentConfig({ sizeVariation: v })} />
                        <PhysicsSlider label="Glow Intensity" value={agentConfig.glowIntensity} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ glowIntensity: v })} />
                        <PhysicsSlider label="Glow Size" value={agentConfig.glowSize} min={0.5} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ glowSize: v })} />
                        <PhysicsSlider label="Trail Length" value={agentConfig.trailLength} min={0} max={20} step={1} onChange={(v) => setAgentConfig({ trailLength: v })} />
                        <PhysicsSlider label="Trail Width" value={agentConfig.trailWidth} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ trailWidth: v })} />
                        <PhysicsSlider label="Trail Fade" value={agentConfig.trailFade} min={0.5} max={0.99} step={0.01} onChange={(v) => setAgentConfig({ trailFade: v })} />
                        <PhysicsSlider label="Pulse Speed" value={agentConfig.pulseSpeed} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ pulseSpeed: v })} />
                    </CollapsibleSection>

                    {/* Avoidance Section */}
                    <CollapsibleSection 
                        title="Collision Avoidance" 
                        icon={<Settings2 size={12} className="text-orange-400" />}
                        isOpen={openSections.avoidance}
                        onToggle={() => toggleSection('avoidance')}
                    >
                        <PhysicsSlider label="Avoidance Radius" value={agentConfig.avoidanceRadius} min={50} max={300} step={10} onChange={(v) => setAgentConfig({ avoidanceRadius: v })} />
                        <PhysicsSlider label="Avoidance Strength" value={agentConfig.avoidanceStrength} min={0} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ avoidanceStrength: v })} />
                        <PhysicsSlider label="Avoidance Smoothing" value={agentConfig.avoidanceSmoothing} min={0.5} max={0.99} step={0.01} onChange={(v) => setAgentConfig({ avoidanceSmoothing: v })} />
                        <PhysicsSlider label="Separation Weight" value={agentConfig.separationWeight} min={0} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ separationWeight: v })} />
                        <PhysicsSlider label="Alignment Weight" value={agentConfig.alignmentWeight} min={0} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ alignmentWeight: v })} />
                        <PhysicsSlider label="Cohesion Weight" value={agentConfig.cohesionWeight} min={0} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ cohesionWeight: v })} />
                    </CollapsibleSection>

                    {/* Laser Beaming Section */}
                    <CollapsibleSection 
                        title="Laser Beaming" 
                        icon={<Zap size={12} className="text-yellow-400" />}
                        isOpen={openSections.beaming}
                        onToggle={() => toggleSection('beaming')}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] text-gray-400">Enable Beams</span>
                            <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.beamEnabled ? 'bg-purple-600' : 'bg-gray-700'}`} onClick={() => setAgentConfig({ beamEnabled: !agentConfig.beamEnabled })}>
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.beamEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>
                        <PhysicsSlider label="Beam Intensity" value={agentConfig.beamIntensity} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamIntensity: v })} />
                        <PhysicsSlider label="Beam Width" value={agentConfig.beamWidth} min={0.2} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamWidth: v })} />
                        <PhysicsSlider label="Beam Range" value={agentConfig.beamRange} min={50} max={300} step={10} onChange={(v) => setAgentConfig({ beamRange: v })} />
                        <PhysicsSlider label="Beam Pulse Speed" value={agentConfig.beamPulseSpeed} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamPulseSpeed: v })} />
                        <PhysicsSlider label="Beam Color Shift" value={agentConfig.beamColorShift} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ beamColorShift: v })} />
                        <PhysicsSlider label="Approach Speed" value={agentConfig.approachSpeed} min={0.5} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ approachSpeed: v })} />
                        <PhysicsSlider label="Approach Curve" value={agentConfig.approachCurve} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ approachCurve: v })} />
                        <PhysicsSlider label="Hover Speed" value={agentConfig.hoverSpeed} min={0.1} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ hoverSpeed: v })} />
                        <PhysicsSlider label="Hover Radius" value={agentConfig.hoverRadius} min={30} max={150} step={5} onChange={(v) => setAgentConfig({ hoverRadius: v })} />
                        <PhysicsSlider label="Hover Jitter" value={agentConfig.hoverJitter} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ hoverJitter: v })} />
                    </CollapsibleSection>

                    {/* Warp Section */}
                    <CollapsibleSection 
                        title="Entrance/Exit (Warp)" 
                        icon={<Orbit size={12} className="text-cyan-400" />}
                        isOpen={openSections.warp}
                        onToggle={() => toggleSection('warp')}
                    >
                        <PhysicsSlider label="Warp Speed" value={agentConfig.warpSpeed} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ warpSpeed: v })} />
                        <PhysicsSlider label="Warp Curve" value={agentConfig.warpCurve} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ warpCurve: v })} />
                        <PhysicsSlider label="Entrance Spread" value={agentConfig.entranceSpread} min={50} max={500} step={10} onChange={(v) => setAgentConfig({ entranceSpread: v })} />
                        <PhysicsSlider label="Exit Spread" value={agentConfig.exitSpread} min={50} max={500} step={10} onChange={(v) => setAgentConfig({ exitSpread: v })} />
                        <PhysicsSlider label="Comet Trail Length" value={agentConfig.cometTrailLength} min={5} max={50} step={1} onChange={(v) => setAgentConfig({ cometTrailLength: v })} />
                        <PhysicsSlider label="Comet Glow Intensity" value={agentConfig.cometGlowIntensity} min={0.5} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ cometGlowIntensity: v })} />
                    </CollapsibleSection>

                    {/* Idle Section */}
                    <CollapsibleSection 
                        title="Idle Behavior" 
                        icon={<Clock size={12} className="text-pink-400" />}
                        isOpen={openSections.idle}
                        onToggle={() => toggleSection('idle')}
                    >
                        <PhysicsSlider label="Idle Timeout (sec)" value={agentConfig.idleTimeout} min={0} max={600} step={10} onChange={(v) => setAgentConfig({ idleTimeout: v })} />
                        <div className="text-[9px] text-gray-500">0 = disabled (no auto-exit)</div>
                        <PhysicsSlider label="Idle Orbit Speed" value={agentConfig.idleOrbitSpeed} min={0.1} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ idleOrbitSpeed: v })} />
                        <PhysicsSlider label="Idle Orbit Radius" value={agentConfig.idleOrbitRadius} min={50} max={200} step={5} onChange={(v) => setAgentConfig({ idleOrbitRadius: v })} />
                        <PhysicsSlider label="Idle Wander" value={agentConfig.idleWander} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ idleWander: v })} />
                    </CollapsibleSection>

                    {/* Agent Types Section */}
                    <CollapsibleSection 
                        title="Agent Types" 
                        icon={<Users size={12} className="text-indigo-400" />}
                        isOpen={openSections.types}
                        onToggle={() => toggleSection('types')}
                    >
                        <PhysicsSlider label="Human Ratio" value={agentConfig.humanRatio} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ humanRatio: v })} />
                        <PhysicsSlider label="Human Speed Bonus" value={agentConfig.humanSpeedBonus} min={0.5} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ humanSpeedBonus: v })} />
                        <PhysicsSlider label="AI Speed Bonus" value={agentConfig.aiSpeedBonus} min={0.5} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ aiSpeedBonus: v })} />
                    </CollapsibleSection>

                    {/* Formation Section */}
                    <CollapsibleSection 
                        title="Formation" 
                        icon={<Hexagon size={12} className="text-teal-400" />}
                        isOpen={openSections.formation}
                        onToggle={() => toggleSection('formation')}
                    >
                        <div className="mb-2">
                            <span className="text-[10px] text-gray-400 block mb-1">Formation Type</span>
                            <select
                                value={agentConfig.formationType}
                                onChange={(e) => setAgentConfig({ formationType: e.target.value as AgentConfig['formationType'] })}
                                className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-[10px] text-white"
                            >
                                <option value="swarm">Swarm</option>
                                <option value="v">V Formation</option>
                                <option value="line">Line</option>
                                <option value="circle">Circle</option>
                                <option value="random">Random</option>
                            </select>
                        </div>
                        <PhysicsSlider label="Formation Tightness" value={agentConfig.formationTightness} min={0.1} max={1} step={0.05} onChange={(v) => setAgentConfig({ formationTightness: v })} />
                        <PhysicsSlider label="Formation Speed" value={agentConfig.formationSpeed} min={0.1} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ formationSpeed: v })} />
                    </CollapsibleSection>

                    {/* Interaction Section */}
                    <CollapsibleSection 
                        title="Interaction" 
                        icon={<MousePointer size={12} className="text-red-400" />}
                        isOpen={openSections.interaction}
                        onToggle={() => toggleSection('interaction')}
                    >
                        <PhysicsSlider label="Hover Scale" value={agentConfig.hoverScale} min={1} max={2} step={0.1} onChange={(v) => setAgentConfig({ hoverScale: v })} />
                        <PhysicsSlider label="Selected Scale" value={agentConfig.selectedScale} min={1} max={2.5} step={0.1} onChange={(v) => setAgentConfig({ selectedScale: v })} />
                        <PhysicsSlider label="Hit Radius" value={agentConfig.hitRadius} min={10} max={50} step={2} onChange={(v) => setAgentConfig({ hitRadius: v })} />
                    </CollapsibleSection>

                    {/* Demo Controls */}
                    <div className="pt-3 border-t border-white/10 space-y-2">
                        <div className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-2">Demo Controls</div>
                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={assignRandomTargets} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 text-[10px] font-medium"><Target size={11} /> Assign Targets</button>
                            <button onClick={clearAllTargets} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30 text-[10px] font-medium"><ZapOff size={11} /> Clear Beams</button>
                            <button onClick={() => exitRandomAgents(3)} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 text-[10px] font-medium"><LogOut size={11} /> Exit 3</button>
                            <button onClick={exitAllAgents} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-orange-600/20 border border-orange-500/30 text-orange-300 hover:bg-orange-600/30 text-[10px] font-medium"><LogOutAll size={11} /> Exit All</button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
```

## File: src/components/controls/inspector/CameraPanel.tsx
```typescript
import React from 'react';
import { Move, Keyboard, Zap, Settings2, FlipHorizontal, FlipVertical } from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { CameraConfig } from '../../../types';

interface Props {
    cameraConfig: CameraConfig;
    setCameraConfig: (config: Partial<CameraConfig> | ((prev: CameraConfig) => Partial<CameraConfig>)) => void;
}

const ACTIVATION_KEYS = [
    { value: 'Control', label: 'Ctrl', icon: '⌃' },
    { value: 'Shift', label: 'Shift', icon: '⇧' },
    { value: 'Alt', label: 'Alt', icon: '⌥' },
    { value: 'Space', label: 'Space', icon: '␣' },
    { value: 'Meta', label: 'Cmd/Win', icon: '⌘' },
] as const;

const ACTIVE_MODES = [
    { value: 'always', label: 'Always On', desc: 'Panning always active' },
    { value: 'keyhold', label: 'Hold Key', desc: 'Hold key to pan' },
    { value: 'keytoggle', label: 'Toggle Key', desc: 'Press key to toggle' },
] as const;

const CURSOR_RESPONSES = [
    { value: 'linear', label: 'Linear' },
    { value: 'exponential', label: 'Exponential' },
    { value: 'sigmoid', label: 'Sigmoid' },
] as const;

export const CameraPanel: React.FC<Props> = ({ cameraConfig, setCameraConfig }) => {
    const updatePanning = (updates: Partial<CameraConfig['panning']>) => {
        setCameraConfig(prev => ({ panning: { ...prev.panning, ...updates } }));
    };

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">RTS Camera</label>
            </div>

            {/* Main Panning Toggle */}
            <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-white flex items-center gap-2">
                        <Move size={12} className="text-graph-amber" /> Auto Panning
                    </span>
                    <div 
                        className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${cameraConfig.panning.enabled ? 'bg-graph-amber' : 'bg-gray-700'}`} 
                        onClick={() => updatePanning({ enabled: !cameraConfig.panning.enabled })}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${cameraConfig.panning.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                </div>

                {cameraConfig.panning.enabled && (
                    <>
                        {/* Mode Selection: Edge vs Cursor */}
                        <div className="flex bg-black/40 p-1 rounded-lg">
                            <button 
                                onClick={() => updatePanning({ mode: 'edge' })} 
                                className={`flex-1 text-[9px] py-1.5 rounded transition-all ${cameraConfig.panning.mode === 'edge' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                            >
                                EDGE
                            </button>
                            <button 
                                onClick={() => updatePanning({ mode: 'cursor' })} 
                                className={`flex-1 text-[9px] py-1.5 rounded transition-all ${cameraConfig.panning.mode === 'cursor' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                            >
                                CURSOR
                            </button>
                        </div>

                        {/* Active Mode Selection */}
                        <div className="space-y-2 pt-2 border-t border-white/5">
                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                                <Keyboard size={10} />
                                <span>Activation Mode</span>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                                {ACTIVE_MODES.map(mode => (
                                    <button
                                        key={mode.value}
                                        onClick={() => updatePanning({ activeMode: mode.value as CameraConfig['panning']['activeMode'] })}
                                        className={`px-2 py-1.5 rounded text-[9px] transition-all ${
                                            cameraConfig.panning.activeMode === mode.value 
                                                ? 'bg-graph-purple text-white font-medium' 
                                                : 'bg-black/30 text-gray-500 hover:text-gray-300'
                                        }`}
                                        title={mode.desc}
                                    >
                                        {mode.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Activation Key Selection (only for keyhold/keytoggle) */}
                        {(cameraConfig.panning.activeMode === 'keyhold' || cameraConfig.panning.activeMode === 'keytoggle') && (
                            <div className="space-y-2">
                                <div className="text-[10px] text-gray-400">Activation Key</div>
                                <div className="flex gap-1">
                                    {ACTIVATION_KEYS.map(key => (
                                        <button
                                            key={key.value}
                                            onClick={() => updatePanning({ activationKey: key.value as CameraConfig['panning']['activationKey'] })}
                                            className={`flex-1 py-1.5 rounded text-[10px] font-mono transition-all ${
                                                cameraConfig.panning.activationKey === key.value 
                                                    ? 'bg-graph-amber text-black font-bold' 
                                                    : 'bg-black/30 text-gray-400 hover:bg-black/50'
                                            }`}
                                        >
                                            {key.icon}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Mode-specific settings */}
                        {cameraConfig.panning.mode === 'edge' ? (
                            <div className="space-y-3 pt-2 border-t border-white/5">
                                <PhysicsSlider 
                                    label="Edge Zone Size" 
                                    value={cameraConfig.panning.zoneSize} 
                                    min={10} 
                                    max={200} 
                                    step={5} 
                                    onChange={(v) => updatePanning({ zoneSize: v })} 
                                />
                                <PhysicsSlider 
                                    label="Edge Power (Easing)" 
                                    value={cameraConfig.panning.edgePower} 
                                    min={1} 
                                    max={4} 
                                    step={0.1} 
                                    onChange={(v) => updatePanning({ edgePower: v })} 
                                />
                            </div>
                        ) : (
                            <div className="space-y-3 pt-2 border-t border-white/5">
                                <PhysicsSlider 
                                    label="Deadzone Radius" 
                                    value={cameraConfig.panning.deadzone} 
                                    min={0} 
                                    max={0.5} 
                                    step={0.01} 
                                    onChange={(v) => updatePanning({ deadzone: v })} 
                                />
                                <div className="space-y-2">
                                    <div className="text-[10px] text-gray-400">Response Curve</div>
                                    <div className="flex bg-black/40 p-1 rounded-lg">
                                        {CURSOR_RESPONSES.map(resp => (
                                            <button
                                                key={resp.value}
                                                onClick={() => updatePanning({ cursorResponse: resp.value as CameraConfig['panning']['cursorResponse'] })}
                                                className={`flex-1 text-[9px] py-1 rounded transition-all ${
                                                    cameraConfig.panning.cursorResponse === resp.value 
                                                        ? 'bg-graph-teal text-black font-bold' 
                                                        : 'text-gray-400 hover:text-white'
                                                }`}
                                            >
                                                {resp.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Speed Settings */}
                        <div className="space-y-3 pt-2 border-t border-white/5">
                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                                <Zap size={10} />
                                <span>Speed Control</span>
                            </div>
                            <PhysicsSlider 
                                label="Max Speed" 
                                value={cameraConfig.panning.speed} 
                                min={1} 
                                max={100} 
                                step={1} 
                                onChange={(v) => updatePanning({ speed: v })} 
                            />
                            <PhysicsSlider 
                                label="Min Speed" 
                                value={cameraConfig.panning.minSpeed} 
                                min={0.1} 
                                max={10} 
                                step={0.1} 
                                onChange={(v) => updatePanning({ minSpeed: v })} 
                            />
                            <PhysicsSlider 
                                label="Speed Curve (Exponent)" 
                                value={cameraConfig.panning.speedCurve} 
                                min={1} 
                                max={5} 
                                step={0.1} 
                                onChange={(v) => updatePanning({ speedCurve: v })} 
                            />
                        </div>

                        {/* Smoothing */}
                        <div className="space-y-3 pt-2 border-t border-white/5">
                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                                <Settings2 size={10} />
                                <span>Smoothing & Momentum</span>
                            </div>
                            <PhysicsSlider 
                                label="Smoothing (Low = More Slide)" 
                                value={cameraConfig.panning.smoothing} 
                                min={0.01} 
                                max={0.5} 
                                step={0.01} 
                                onChange={(v) => updatePanning({ smoothing: v })} 
                            />
                        </div>

                        {/* Invert Directions */}
                        <div className="space-y-2 pt-2 border-t border-white/5">
                            <div className="text-[10px] text-gray-400">Invert Directions</div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => updatePanning({ invertX: !cameraConfig.panning.invertX })}
                                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] transition-all ${
                                        cameraConfig.panning.invertX 
                                            ? 'bg-graph-amber text-black font-medium' 
                                            : 'bg-black/30 text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <FlipHorizontal size={10} />
                                    X-Axis
                                </button>
                                <button
                                    onClick={() => updatePanning({ invertY: !cameraConfig.panning.invertY })}
                                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] transition-all ${
                                        cameraConfig.panning.invertY 
                                            ? 'bg-graph-amber text-black font-medium' 
                                            : 'bg-black/30 text-gray-400 hover:text-white'
                                    }`}
                                >
                                    <FlipVertical size={10} />
                                    Y-Axis
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Zoom Settings */}
            <PhysicsSlider 
                label="Zoom Sensitivity" 
                value={cameraConfig.zoomSensitivity} 
                min={0.05} 
                max={0.5} 
                step={0.01} 
                onChange={(v) => setCameraConfig({ zoomSensitivity: v })} 
            />

            {/* Drag Panning Settings */}
            <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-white flex items-center gap-2">
                        <Move size={12} className="text-graph-teal" /> Drag Momentum
                    </span>
                    <div 
                        className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${cameraConfig.panMomentum ? 'bg-graph-teal' : 'bg-gray-700'}`} 
                        onClick={() => setCameraConfig({ panMomentum: !cameraConfig.panMomentum })}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${cameraConfig.panMomentum ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                </div>
                {cameraConfig.panMomentum && (
                    <PhysicsSlider 
                        label="Friction (High = Stop Faster)" 
                        value={cameraConfig.panFriction} 
                        min={0.5} 
                        max={0.99} 
                        step={0.01} 
                        onChange={(v) => setCameraConfig({ panFriction: v })} 
                    />
                )}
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
    computeVisibleSet(state: FilterState, alwaysVisible?: Set<string | number>): { visibleNodes: Set<string | number>, visibleEdges: Set<string> } {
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

        // 3. Apply Always Visible Overrides (e.g. Selected Nodes)
        if (alwaysVisible && alwaysVisible.size > 0) {
            for (const id of alwaysVisible) {
                matchedNodes.add(id);
            }
        }

        // 4. Compute Edges that connect visible nodes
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

    private evaluateFilter(item: NodeData, filter: PropertyFilter): boolean {
        const value = item[filter.property as keyof NodeData];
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
                return Array.isArray(filterVal) && (filterVal as (string | number)[]).includes(value as string | number);
            case 'notIn':
                return Array.isArray(filterVal) && !(filterVal as (string | number)[]).includes(value as string | number);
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

## File: src/index.ts
```typescript
export { WorkforceGraph } from './components/WorkforceGraph';
export { ZoomControls } from './components/ZoomControls';
export { GraphCard } from './components/GraphCard';
export { MiniCard } from './components/MiniCard';
export { Minimap } from './components/Minimap';
export { GraphControls } from './components/GraphControls';
export { DevTools } from './components/DevTools';
export { useGraphStore } from './store/graphStore';
export * from './types';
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

export class AgentLogic {
    constructor(private config: AgentLogicConfig) {}

    updateConfig(config: AgentLogicConfig) {
        this.config = config;
    }

    getEdgePosition(edge: 'top' | 'bottom' | 'left' | 'right'): { x: number; y: number } {
        const margin = this.config.edgeMargin;
        const spread = this.config.worldBounds.width * 0.8;
        const offset = (Math.random() - 0.5) * spread;
        
        switch (edge) {
            case 'top': return { x: offset, y: -this.config.worldBounds.height / 2 - margin };
            case 'bottom': return { x: offset, y: this.config.worldBounds.height / 2 + margin };
            case 'left': return { x: -this.config.worldBounds.width / 2 - margin, y: offset };
            case 'right': return { x: this.config.worldBounds.width / 2 + margin, y: offset };
        }
    }

    update(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        // Entrance
        if (agent.isEntering) {
            this.handleEntrance(agent, delta);
            return;
        }

        // Exit
        if (agent.isExiting) {
            this.handleExit(agent, delta);
            return;
        }

        // Approach
        if (agent.isApproaching && agent.targetNodeId) {
            this.handleApproach(agent, delta, nodes);
            return;
        }

        // Hover & Beam
        if (agent.isBeaming && agent.targetNodeId && !agent.isApproaching) {
            this.handleHover(agent, delta, time, nodes);
            return;
        }

        // Idle near last target (after beaming ends but no new target assigned)
        if (agent.lastTargetNodeId && !agent.targetNodeId) {
            this.handleIdle(agent, delta, time, nodes);
            return;
        }

        // Standard Orbit
        this.handleOrbit(agent, delta, time, nodes);
    }

    private handleEntrance(agent: AgentData, delta: number) {
        agent.entranceProgress += delta * 16.67;
        const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);

        // Easing for more fluid movement - ease out cubic
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
        const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;

        const edgePos = agent.entranceEdgePosition || { x: agent.x, y: agent.y };

        // Add some curve to the entrance path for more fleet-like movement
        const midOffsetX = Math.sin(progress * Math.PI) * 50 * Math.cos(agent.orbitAngle);
        const midOffsetY = Math.sin(progress * Math.PI) * 30 * Math.sin(agent.orbitAngle);

        const dx = targetX - edgePos.x;
        const dy = targetY - edgePos.y;

        agent.x = edgePos.x + dx * easedProgress + midOffsetX;
        agent.y = edgePos.y + dy * easedProgress + midOffsetY;

        // Fleet formation rotation - face movement direction
        const moveAngle = Math.atan2(dy, dx);
        agent.rotation = moveAngle + Math.PI / 2;

        // Add velocity for trail effect
        agent.vx = (dx / this.config.entranceDuration) * 16.67;
        agent.vy = (dy / this.config.entranceDuration) * 16.67;

        // Update trail for comet effect during entrance
        this.updateTrail(agent);

        if (progress >= 1) {
            agent.isEntering = false;
            agent.entranceEdgePosition = null;
        }
    }

    private handleExit(agent: AgentData, delta: number) {
        agent.exitProgress += delta * 16.67;
        const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);

        // Easing for more fluid movement - ease in cubic
        const easedProgress = progress * progress * progress;

        const edgePos = agent.exitEdgePosition || this.getEdgePosition(agent.exitEdge);
        const startPos = agent.exitStartPosition || { x: agent.x, y: agent.y };

        // Add some curve to the exit path for more fleet-like movement
        const midOffsetX = Math.sin(progress * Math.PI) * 40 * Math.cos(agent.orbitAngle + Math.PI);
        const midOffsetY = Math.sin(progress * Math.PI) * 25 * Math.sin(agent.orbitAngle + Math.PI);

        const dx = edgePos.x - startPos.x;
        const dy = edgePos.y - startPos.y;

        agent.x = startPos.x + dx * easedProgress + midOffsetX;
        agent.y = startPos.y + dy * easedProgress + midOffsetY;

        // Fleet formation rotation - face movement direction
        const moveAngle = Math.atan2(dy, dx);
        agent.rotation = moveAngle + Math.PI / 2;

        // Add velocity for trail effect
        agent.vx = (dx / this.config.exitDuration) * 16.67;
        agent.vy = (dy / this.config.exitDuration) * 16.67;

        // Update trail for comet effect during exit
        this.updateTrail(agent);

        if (progress >= 1) {
            agent.isExiting = false;
            agent.exitProgress = 0;
            agent.isEntering = true;
            agent.entranceProgress = 0;
            agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as 'top' | 'bottom' | 'left' | 'right';
            agent.exitStartPosition = null;
            agent.exitEdgePosition = null;
        }
    }

    private handleApproach(agent: AgentData, delta: number, nodes: NodeData[]) {
        const targetNode = nodes.find(n => n.id === agent.targetNodeId);
        if (!targetNode) return;

        agent.approachProgress += delta * 16.67;
        const progress = Math.min(1, agent.approachProgress / this.config.beamApproachDuration);
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const approachAngle = (parseInt(agent.id.split('-')[1]) || 0) * 0.8;
        const approachX = targetNode.x + Math.cos(approachAngle) * this.config.beamApproachDistance;
        const approachY = targetNode.y + Math.sin(approachAngle) * this.config.beamApproachDistance * 0.6;

        agent.approachPosition = { x: approachX, y: approachY };

        // Initialize approach start position on first frame to prevent jump
        if (!agent.approachStartPosition) {
            agent.approachStartPosition = { x: agent.x, y: agent.y };
        }

        const startPos = agent.approachStartPosition;

        agent.x = startPos.x + (approachX - startPos.x) * easedProgress;
        agent.y = startPos.y + (approachY - startPos.y) * easedProgress;

        // Clear trail during approach to prevent line artifacts from position jumps
        agent.trail = [];

        if (progress >= 0.7) agent.isBeaming = true;

        if (progress >= 1) {
            agent.isApproaching = false;
            agent.hasReachedApproach = true;
            agent.approachStartPosition = null;
        }
    }

    private handleHover(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        const targetNode = nodes.find(n => n.id === agent.targetNodeId);
        if (targetNode && this.config.beamEnabled) {
            const hoverAngle = time * this.config.hoverOrbitSpeed + (parseInt(agent.id.split('-')[1]) || 0);
            const hoverX = targetNode.x + Math.cos(hoverAngle) * this.config.hoverDistance;
            const hoverY = targetNode.y + Math.sin(hoverAngle) * this.config.hoverDistance * 0.6;
            
            const dx = hoverX - agent.x;
            const dy = hoverY - agent.y;
            agent.vx = dx * 0.05;
            agent.vy = dy * 0.05;
            
            agent.x += agent.vx * delta;
            agent.y += agent.vy * delta;
            
            const faceAngle = Math.atan2(targetNode.y - agent.y, targetNode.x - agent.x);
            agent.rotation = faceAngle;
            
            this.updateTrail(agent);
            
            agent.beamProgress = Math.min(1, agent.beamProgress + 0.02 * delta);
            agent.beamIntensity = Math.min(this.config.beamIntensity, agent.beamIntensity + 0.03 * delta);
            agent.beamPulsePhase += this.config.beamPulseSpeed * delta;
        }
    }

    private handleOrbit(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        agent.orbitAngle += agent.orbitSpeed * this.config.speedMultiplier * delta;
        
        const floatY = Math.sin(time * agent.floatSpeed * this.config.speedMultiplier + agent.floatOffset) * 15;
        const floatX = Math.cos(time * agent.floatSpeed * 0.7 * this.config.speedMultiplier + agent.floatOffset) * 8;
        
        const currentOrbitRadius = agent.orbitRadius * this.config.orbitRadiusMultiplier;
        let targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * currentOrbitRadius + floatX;
        let targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * currentOrbitRadius * 0.6 + floatY;
        
        const avoidance = this.calculateNodeAvoidance(agent, nodes);
        targetX += avoidance.x;
        targetY += avoidance.y;
        
        const dx = targetX - agent.x;
        const dy = targetY - agent.y;
        agent.vx = dx * 0.05;
        agent.vy = dy * 0.05;
        
        agent.x += agent.vx * delta;
        agent.y += agent.vy * delta;
        
        agent.rotation += agent.rotationSpeed * delta;
        agent.pulsePhase += 0.05 * delta;
        agent.energy = 0.7 + Math.sin(time * 0.001 + agent.pulsePhase) * 0.2;

        this.updateTrail(agent);
        this.fadeBeam(agent, delta);
    }

    private handleIdle(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        const lastTargetNode = nodes.find(n => n.id === agent.lastTargetNodeId);

        if (lastTargetNode) {
            // Orbit around the last target node position
            const idleAngle = time * this.config.hoverOrbitSpeed * 0.5 + (parseInt(agent.id.split('-')[1]) || 0);
            const idleX = lastTargetNode.x + Math.cos(idleAngle) * this.config.hoverDistance * 1.5;
            const idleY = lastTargetNode.y + Math.sin(idleAngle) * this.config.hoverDistance * 0.9;

            const dx = idleX - agent.x;
            const dy = idleY - agent.y;
            agent.vx = dx * 0.03;
            agent.vy = dy * 0.03;

            agent.x += agent.vx * delta;
            agent.y += agent.vy * delta;

            agent.rotation += agent.rotationSpeed * delta;
            agent.pulsePhase += 0.05 * delta;
            agent.energy = 0.5 + Math.sin(time * 0.001 + agent.pulsePhase) * 0.15;

            this.updateTrail(agent);
            this.fadeBeam(agent, delta);
        } else {
            // Fallback to standard orbit if last target no longer exists
            this.handleOrbit(agent, delta, time, nodes);
        }
    }

    private updateTrail(agent: AgentData) {
        agent.trail.unshift({ x: agent.x, y: agent.y, alpha: 1 });

        // Use longer trail length during warp (entrance/exit) for comet effect
        const isWarping = agent.isEntering || agent.isExiting;
        const maxTrailLength = isWarping ? this.config.warpTrailLength : this.config.trailLength;

        while (agent.trail.length > maxTrailLength) {
            agent.trail.pop();
        }

        agent.trail.forEach((t, i) => {
            t.alpha = 1 - (i / agent.trail.length);
        });
    }

    private fadeBeam(agent: AgentData, delta: number) {
         agent.beamProgress = Math.max(0, agent.beamProgress - 0.05 * delta);
         agent.beamIntensity = Math.max(0, agent.beamIntensity - 0.05 * delta);
         if (agent.beamProgress <= 0) {
             agent.isBeaming = false;
         }
    }

    private calculateNodeAvoidance(agent: AgentData, nodes: NodeData[]): { x: number; y: number } {
        let avoidanceX = 0;
        let avoidanceY = 0;
        const radius = this.config.nodeAvoidanceRadius;
        
        for (const node of nodes) {
            const dx = agent.x - node.x;
            const dy = agent.y - node.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < radius && dist > 0) {
                const force = Math.pow(1 - dist / radius, 2) * this.config.avoidanceStrength * 250;
                avoidanceX += (dx / dist) * force;
                avoidanceY += (dy / dist) * force;
            }
        }
        return { x: avoidanceX, y: avoidanceY };
    }
}
```

## File: src/main.tsx
```typescript
import React from 'react';
import { createRoot } from 'react-dom/client';
import { WorkforceGraph } from './components/WorkforceGraph';
import { generateGraphData } from './utils/mockData';
import './index.css';

const data = generateGraphData();

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <WorkforceGraph data={data} />
  </React.StrictMode>,
);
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
```

## File: src/utils/helpers.ts
```typescript
import { COLORS } from './constants';
import { NodeData } from '../types';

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
    return (COLORS as Record<string, number>)[type] || COLORS.task;
}

export function getColorString(type: string): string {
    const hex = getColorHex(type);
    return `#${hex.toString(16).padStart(6, '0')}`;
}

export function searchNodes(nodes: NodeData[], query: string): NodeData[] {
    if (!query || query.length < 2) return [];
    
    const lowerQuery = query.toLowerCase();
    
    return nodes
        .filter(n => {
            const nameMatch = n.name.toLowerCase().includes(lowerQuery);
            const typeMatch = n.type.toLowerCase().includes(lowerQuery);
            return nameMatch || typeMatch;
        })
        .sort((a, b) => {
            // Prioritize Exact Matches or "Starts With"
            const aName = a.name.toLowerCase();
            const bName = b.name.toLowerCase();
            const aStarts = aName.startsWith(lowerQuery);
            const bStarts = bName.startsWith(lowerQuery);
            
            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return 0;
        })
        .slice(0, 8); // Max 8 results
}
```

## File: src/engine/systems/PhysicsSystem.ts
```typescript
import { GraphData, PhysicsConfig, GroupingField } from '../../types';
import { GroupSystem } from './GroupSystem';

export class PhysicsSystem {

    applyPhysics(
        data: GraphData,
        groupSystem: GroupSystem,
        config: PhysicsConfig,
        isGroupingEnabled: boolean,
        groupingField: GroupingField
    ) {
        const { gravity, friction, stiffness } = config;

        // 1. Apply Edge Springs (Intra-group only)
        if (isGroupingEnabled) {
            const springLength = 100;
            const springStrength = 0.005 * (stiffness || 1);

            for (const edge of data.edges) {
                const n1 = data.nodes[edge.source];
                const n2 = data.nodes[edge.target];
                if (!n1 || !n2) continue;
                if (n1._isHidden || n2._isHidden) continue;

                const v1 = n1[groupingField];
                const v2 = n2[groupingField];
                
                const isValid1 = v1 !== undefined && v1 !== null && v1 !== '' && String(v1) !== 'undefined';
                const isValid2 = v2 !== undefined && v2 !== null && v2 !== '' && String(v2) !== 'undefined';

                // Only apply edge forces within the same valid group
                if (isValid1 && isValid2 && String(v1) === String(v2)) {
                    const dx = n1.x - n2.x;
                    const dy = n1.y - n2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist === 0) continue;

                    const displacement = dist - springLength;
                    const force = displacement * springStrength;

                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;

                    n1.vx = (n1.vx || 0) - fx;
                    n1.vy = (n1.vy || 0) - fy;
                    n2.vx = (n2.vx || 0) + fx;
                    n2.vy = (n2.vy || 0) + fy;
                }
            }
        }

        // 2. Node Forces
        data.nodes.forEach(node => {
            const speedSq = (node.vx || 0) ** 2 + (node.vy || 0) ** 2;

            // Sleep check or Filter check
            if (node.isSleeping || node._isHidden) return;

            // Aggressive sleep threshold
            if (speedSq < 0.002 && speedSq > 0) {
                node.isSleeping = true;
                node.vx = 0;
                node.vy = 0;
                return;
            }

            let fx = 0;
            let fy = 0;

            let group = null;
            if (isGroupingEnabled) {
                const val = node[groupingField];
                if (val !== undefined && val !== null && val !== '' && String(val) !== 'undefined') {
                    group = groupSystem.computedGroups.get(String(val));
                }
            }

            if (group) {
                const dx = group.x - node.x;
                const dy = group.y - node.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Centripetal: Pull to group center
                const gForce = gravity * (config.groupingForce ?? 0.2);
                fx += dx * gForce;
                fy += dy * gForce;

                // Tangential: Orbital Rotation
                if (dist > 10) {
                    const orbitSpeed = 0.003 * (config.orbitSpeed ?? 1);
                    fx += -dy * orbitSpeed;
                    fy += dx * orbitSpeed;
                }
            } else {
                // Loose center drift if grouping off OR node is ungrouped
                fx += -node.x * 0.001;
                fy += -node.y * 0.001;

                // Repel from all groups if grouping is enabled to keep space clear
                if (isGroupingEnabled) {
                    for (const g of groupSystem.computedGroups.values()) {
                        if (!g.visible) continue;
                        const dx = node.x - g.x;
                        const dy = node.y - g.y;
                        const distSq = dx * dx + dy * dy;
                        const avoidR = g.radius + 150; // Soft buffer (Increased to prevent visual crowding)

                        if (distSq < avoidR * avoidR) {
                             const dist = Math.sqrt(distSq);
                             const force = (avoidR - dist) * 0.05; // Stronger repulsion force
                             const nx = dist > 0 ? dx / dist : 1;
                             const ny = dist > 0 ? dy / dist : 0;
                             fx += nx * force;
                             fy += ny * force;
                        }
                    }
                }
            }

            const appliedFriction = isGroupingEnabled ? friction * 0.96 : friction;

            node.vx = (node.vx || 0) * appliedFriction + fx;
            node.vy = (node.vy || 0) * appliedFriction + fy;

            // Speed Limit
            const speed = Math.hypot(node.vx, node.vy);
            const maxSpeed = 15;
            if (speed > maxSpeed) {
                node.vx = (node.vx / speed) * maxSpeed;
                node.vy = (node.vy / speed) * maxSpeed;
            }

            node.x += node.vx;
            node.y += node.vy;

            // Hard Group Boundary Constraint
            if (group) {
                const dx = node.x - group.x;
                const dy = node.y - group.y;
                const distSq = dx * dx + dy * dy;
                const limitRadius = group.radius;

                if (distSq > limitRadius * limitRadius) {
                    const angle = Math.atan2(dy, dx);
                    node.x = group.x + Math.cos(angle) * limitRadius;
                    node.y = group.y + Math.sin(angle) * limitRadius;

                    const nx = Math.cos(angle);
                    const ny = Math.sin(angle);
                    const nodeVX: number = node.vx || 0;
                    const nodeVY: number = node.vy || 0;
                    const vRadial: number = nodeVX * nx + nodeVY * ny;

                    if (vRadial > 0) {
                        node.vx = nodeVX - vRadial * nx;
                        node.vy = nodeVY - vRadial * ny;
                    }
                }
            } else if (isGroupingEnabled) {
                // Hard keep-out for ungrouped nodes
                 for (const g of groupSystem.computedGroups.values()) {
                    if (!g.visible) continue;
                    const dx = node.x - g.x;
                    const dy = node.y - g.y;
                    const distSq = dx * dx + dy * dy;
                    const limitR = g.radius + 60; // Hard buffer (Strict visual separation)

                    if (distSq < limitR * limitR) {
                        const dist = Math.sqrt(distSq);
                        const penetration = limitR - dist;
                        const nx = dist > 0 ? dx / dist : 1;
                        const ny = dist > 0 ? dy / dist : 0;
                        
                        node.x += nx * penetration;
                        node.y += ny * penetration;
                        
                        const nodeVX: number = node.vx || 0;
                        const nodeVY: number = node.vy || 0;
                        const vRadial: number = nodeVX * nx + nodeVY * ny;
                        if (vRadial < 0) {
                            node.vx = nodeVX - vRadial * nx;
                            node.vy = nodeVY - vRadial * ny;
                        }
                    }
                 }
            }
        });
    }

    resolveCollisions(data: GraphData, config: PhysicsConfig) {
        const r = config.collisionRadius;
        const nodes = data.nodes;
        const gridSize = r * 2;
        const iterations = 3;

        for (let iter = 0; iter < iterations; iter++) {
            const grid = new Map<string, number[]>();

            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (node.isSleeping || node._isHidden) continue;

                const key = `${Math.floor(node.x / gridSize)},${Math.floor(node.y / gridSize)}`;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key)!.push(i);
            }

            const repulsionForce = config.repulsion;

            for (let i = 0; i < nodes.length; i++) {
                const n1 = nodes[i];
                if (n1.isSleeping || n1._isHidden) continue;

                const gx = Math.floor(n1.x / gridSize);
                const gy = Math.floor(n1.y / gridSize);

                for (let x = -1; x <= 1; x++) {
                    for (let y = -1; y <= 1; y++) {
                        const key = `${gx + x},${gy + y}`;
                        const cell = grid.get(key);
                        if (!cell) continue;

                        for (const j of cell) {
                            if (i === j) continue;
                            const n2 = nodes[j];

                            const dx = n1.x - n2.x;
                            const dy = n1.y - n2.y;
                            const distSq = dx * dx + dy * dy;
                            const minDist = r * 2;

                            if (distSq > 0 && distSq < minDist * minDist) {
                                const dist = Math.sqrt(distSq);
                                const overlap = minDist - dist;
                                const nx = dx / dist;
                                const ny = dy / dist;

                                const move = overlap * 0.5 * repulsionForce;
                                n1.x += nx * move;
                                n1.y += ny * move;
                                n2.x -= nx * move;
                                n2.y -= ny * move;

                                n1.vx = (n1.vx || 0) + nx * move * 0.1;
                                n1.vy = (n1.vy || 0) + ny * move * 0.1;
                            }
                        }
                    }
                }
            }
        }
    }
}
```

## File: src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  overscroll-behavior: none;
  background-color: #0a0c0f;
}

canvas {
  display: block;
}

.blinders-vignette {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 30; /* Above canvas/overlay (0-10), below UI (40-50) */
  opacity: 0;
  transition: opacity 0.4s ease-out;
  /* Stronger black gradient for clear visibility */
  background: radial-gradient(
      circle at var(--focus-x, 50%) var(--focus-y, 50%),
      transparent 150px,
      rgba(0, 0, 0, 0.6) 300px,
      rgba(5, 5, 10, 0.98) 100%
  );
  will-change: background-position; /* Optimize repaint */
}

.blinders-vignette.active {
  opacity: 1;
}

/* Custom Scrollbar for Search Dropdown */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slide-down {
  animation: slideDown 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes slideRight {
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: translateX(0); }
}

.animate-slide-right {
  animation: slideRight 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
```

## File: src/engine/systems/agent/AgentRenderer.ts
```typescript
import * as PIXI from 'pixi.js';
import { AgentData } from '../../../types/agent';
import { NodeData, ParallaxConfig } from '../../../types';
import { ParallaxSystem } from '../ParallaxSystem';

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

export class AgentRenderer {
    // Pools
    private haloPool: PIXI.Graphics[] = [];
    private bodyPool: PIXI.Graphics[] = [];
    private corePool: PIXI.Graphics[] = [];
    private ringPool: PIXI.Graphics[] = [];
    private labelPool: PIXI.Text[] = [];

    private parallaxSystem?: ParallaxSystem;

    constructor(private config: AgentRendererConfig) {}

    updateConfig(config: AgentRendererConfig) {
        this.config = config;
    }

    /**
     * Calculate z-depth for an agent based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
    private calculateAgentZDepth(agent: AgentData): number {
        // Base depth from energy (higher energy = closer)
        let depth = agent.energy * 0.5;

        // Type-based depth adjustment (AI agents appear closer)
        const typeDepthBonus = agent.type === 'ai' ? 0.2 : 0.1;
        depth += typeDepthBonus;

        // Size-based depth (larger agents appear closer)
        depth += (agent.size / 15) * 0.2;

        // Interaction state bonus (hovered/selected agents appear closer)
        if (agent.isSelected) depth += 0.15;
        if (agent.isHovered) depth += 0.1;

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, depth));
    }

    /**
     * Calculate parallax offset for an agent based on its z-depth and screen position
     * Returns {x, y} offset in world coordinates
     */
    public calculateParallaxOffset(agent: AgentData, screenCenter: { x: number; y: number }, worldScale: number): { x: number; y: number } {
        if (!this.parallaxSystem?.config.enabled || !this.parallaxSystem?.config.agentDepthEnabled) return { x: 0, y: 0 };

        const zDepth = agent.zDepth ?? this.calculateAgentZDepth(agent);

        // Calculate agent's screen position
        const screenX = agent.x * worldScale + screenCenter.x;
        const screenY = agent.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        return this.parallaxSystem.getOffset(distX, distY, zDepth);
    }

    /**
     * Set parallax system
     */
    setParallaxSystem(system: ParallaxSystem) {
        this.parallaxSystem = system;
    }

    createVisual(agent: AgentData): PIXI.Container {
        const container = new PIXI.Container();
        container.x = agent.x;
        container.y = agent.y;
        container.zIndex = 1000;

        const halo = this.getFromPool(this.haloPool, () => new PIXI.Graphics());
        this.drawHalo(halo, agent);
        halo.name = 'halo';
        container.addChild(halo);

        const body = this.getFromPool(this.bodyPool, () => new PIXI.Graphics());
        this.drawBody(body, agent);
        body.name = 'body';
        container.addChild(body);

        const core = this.getFromPool(this.corePool, () => new PIXI.Graphics());
        this.drawCore(core, agent);
        core.name = 'core';
        container.addChild(core);

        const ring = this.getFromPool(this.ringPool, () => new PIXI.Graphics());
        this.drawRing(ring, agent);
        ring.name = 'ring';
        container.addChild(ring);

        const label = this.getFromPool(this.labelPool, () => new PIXI.Text({
            text: agent.name,
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 10,
                fill: agent.color,
                align: 'center'
            }
        }));
        label.anchor.set(0.5, 0);
        label.y = agent.size + 8;
        label.alpha = 0;
        label.name = 'label';
        container.addChild(label);

        container.scale.set(0);
        container.alpha = 0;
        return container;
    }

    updateVisual(agent: AgentData, sprite: PIXI.Container, time: number, screenCenter?: { x: number; y: number }, worldScale?: number) {
        // Calculate and store z-depth if not already set
        if (agent.zDepth === undefined) {
            agent.zDepth = this.calculateAgentZDepth(agent);
        }

        const { enabled, agentDepthEnabled } = this.parallaxSystem?.config || { enabled: false, agentDepthEnabled: false };

        // Unified parallax offset calculation
        let parallaxOffset = { x: 0, y: 0 };
        if (enabled && agentDepthEnabled && screenCenter && worldScale && this.parallaxSystem) {
            parallaxOffset = this.parallaxSystem.getWorldOffset(
                agent.x, 
                agent.y, 
                agent.zDepth, 
                { x: screenCenter.x, y: screenCenter.y, scale: worldScale }, 
                { width: screenCenter.x * 2, height: screenCenter.y * 2 }
            );
        }

        // Optimized parallax scale calculation (inline for performance)
        const zDepth = agent.zDepth;
        // Increased scale strength for much stronger depth perception
        // Clamp to minimum 0.3 to prevent negative scale (mirroring effect)
        let parallaxScale = 1;
        if (enabled && agentDepthEnabled && this.parallaxSystem) {
            parallaxScale = this.parallaxSystem.getScale(zDepth, 4);
        }

        // Calculate base scale with hover/selection effects
        let targetScale = (agent.isBeaming ? 1.2 : 1) * this.config.sizeMultiplier * parallaxScale;
        if (agent.isHovered) targetScale *= 1.3;
        if (agent.isSelected) targetScale *= 1.5;

        if (agent.isEntering) {
            const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
            sprite.alpha = Math.min(1, progress * 3);
            sprite.scale.set(targetScale * Math.min(1, progress * 2));
        } else if (agent.isExiting) {
            const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
            sprite.alpha = Math.max(0, 1 - progress * 1.5);
            sprite.scale.set(targetScale * (1 - progress * 0.5));
        } else {
            sprite.scale.x += (targetScale - sprite.scale.x) * 0.1;
            sprite.scale.y += (targetScale - sprite.scale.y) * 0.1;
            sprite.alpha += (1 - sprite.alpha) * 0.1;
            sprite.rotation += (agent.rotation - sprite.rotation) * 0.1;
        }

        // Apply parallax offset to position
        sprite.x = agent.x + parallaxOffset.x;
        sprite.y = agent.y + parallaxOffset.y;

        const halo = sprite.getChildByName('halo') as PIXI.Graphics;
        if (halo) {
            // Enhanced halo for hover/selection
            const baseHaloScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
            const hoverMultiplier = agent.isHovered ? 1.5 : 1;
            const selectMultiplier = agent.isSelected ? 2 : 1;
            halo.scale.set(baseHaloScale * hoverMultiplier * selectMultiplier);
            halo.alpha = agent.energy * (agent.isHovered || agent.isSelected ? 0.8 : 0.5);
            
            // Change halo color for selection
            if (agent.isSelected) {
                halo.clear();
                halo.circle(0, 0, agent.size * 3);
                halo.fill({ color: 0xffd700, alpha: 0.3 }); // Gold glow for selected
                const blur = new PIXI.BlurFilter();
                blur.strength = 12;
                halo.filters = [blur];
            } else if (agent.isHovered) {
                halo.clear();
                halo.circle(0, 0, agent.size * 3);
                halo.fill({ color: agent.color, alpha: 0.4 });
                const blur = new PIXI.BlurFilter();
                blur.strength = 10;
                halo.filters = [blur];
            }
        }

        const ring = sprite.getChildByName('ring') as PIXI.Graphics;
        if (ring) {
            ring.rotation = -time * 0.001;
            // Make ring more visible on hover/selection
            ring.alpha = agent.isHovered ? 0.8 : (agent.isSelected ? 1 : 0.4);
        }

        const core = sprite.getChildByName('core') as PIXI.Graphics;
        if (core) {
            core.alpha = 0.7 + agent.energy * 0.3;
            // Brighten core on hover/selection
            if (agent.isHovered || agent.isSelected) {
                core.alpha = 1;
            }
        }

        const label = sprite.getChildByName('label') as PIXI.Text;
        if (label) {
            // Show label on hover or selection
            const targetLabelAlpha = (agent.isHovered || agent.isSelected) ? 1 : 0;
            label.alpha += (targetLabelAlpha - label.alpha) * 0.2;
        }
    }

    renderTrails(graphics: PIXI.Graphics, agents: AgentData[], screenCenter?: { x: number; y: number }, worldScale?: number) {
        graphics.clear();
        agents.forEach(agent => {
            // Render trails for all states including entrance/exit for comet effect
            // Skip only during approach phase to prevent artifacts
            if (!agent.isApproaching && agent.trail.length >= 2) {
                const isWarping = agent.isEntering || agent.isExiting;
                const trailLength = agent.trail.length;

                // Unified parallax offset calculation
                let parallaxOffset = { x: 0, y: 0 };
                if (this.parallaxSystem?.config.enabled && this.parallaxSystem?.config.agentDepthEnabled && screenCenter && worldScale) {
                    parallaxOffset = this.parallaxSystem.getWorldOffset(
                        agent.x, 
                        agent.y, 
                        agent.zDepth ?? this.calculateAgentZDepth(agent),
                        { x: screenCenter.x, y: screenCenter.y, scale: worldScale }, 
                        { width: screenCenter.x * 2, height: screenCenter.y * 2 }
                    );
                }

                for (let i = 0; i < trailLength - 1; i++) {
                    const t1 = agent.trail[i];
                    const t2 = agent.trail[i + 1];
                    // Apply parallax offset to trail positions
                    graphics.moveTo(t1.x + parallaxOffset.x, t1.y + parallaxOffset.y);
                    graphics.lineTo(t2.x + parallaxOffset.x, t2.y + parallaxOffset.y);

                    // Comet effect: longer, more visible trails during warp
                    const progress = i / trailLength;
                    const baseWidth = isWarping ? 6 : 2;
                    const baseAlpha = isWarping ? 0.6 : 0.3;
                    const width = baseWidth * (1 - progress * 0.8);
                    const alpha = baseAlpha * t1.alpha * (1 - progress * 0.5);

                    graphics.stroke({
                        color: agent.color,
                        width: width,
                        alpha: alpha
                    });
                }

                // Add glow effect for comet tail during warp
                if (isWarping && trailLength >= 3) {
                    for (let i = 2; i < trailLength; i += 2) {
                        const t = agent.trail[i];
                        const progress = i / trailLength;
                        const size = 4 * (1 - progress);
                        // Apply parallax offset to glow positions
                        graphics.circle(t.x + parallaxOffset.x, t.y + parallaxOffset.y, size);
                        graphics.fill({ color: agent.color, alpha: 0.2 * (1 - progress) });
                    }
                }
            }
        });
    }

    renderBeams(graphics: PIXI.Graphics, agents: AgentData[], nodes: NodeData[], time: number, screenCenter?: { x: number; y: number }, worldScale?: number) {
        graphics.clear();
        if (!this.config.beamEnabled) return;

        agents.forEach(agent => {
            if (!agent.isBeaming || !agent.targetNodeId || agent.beamProgress <= 0) return;
            const target = nodes.find(n => n.id === agent.targetNodeId);
            if (!target) return;

            const color = agent.type === 'human' ? this.config.colors.beamHuman : this.config.colors.beamAI;
            const progress = agent.beamProgress;
            const intensity = agent.beamIntensity;
            const pulse = Math.sin(agent.beamPulsePhase) * 0.3 + 0.7;

            // Calculate parallax offset for agent
            const agentParallaxOffset = screenCenter && worldScale
                ? this.calculateParallaxOffset(agent, screenCenter, worldScale)
                : { x: 0, y: 0 };

            // Calculate parallax offset for target node (using node's z-depth)
            const targetZDepth = target.zDepth ?? 0.5;
            const targetParallaxOffset = screenCenter && worldScale
                ? this.calculateNodeParallaxOffset(target, screenCenter, worldScale, targetZDepth)
                : { x: 0, y: 0 };

            const agentX = agent.x + agentParallaxOffset.x;
            const agentY = agent.y + agentParallaxOffset.y;
            const targetX = target.x + targetParallaxOffset.x;
            const targetY = target.y + targetParallaxOffset.y;

            const endX = agentX + (targetX - agentX) * progress;
            const endY = agentY + (targetY - agentY) * progress;
            const dx = targetX - agentX;
            const dy = targetY - agentY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Glow
            graphics.moveTo(agentX, agentY);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color, width: this.config.beamWidthBase * 4 * intensity * pulse, alpha: 0.15 * intensity });

            // Core
            graphics.moveTo(agentX, agentY);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color: this.config.colors.beamCore, width: this.config.beamCoreWidth * intensity * pulse, alpha: intensity });

            // Particles
            const count = Math.floor(dist / 50);
            for (let i = 0; i < count; i++) {
                const t = (i / count + time * 0.002) % 1;
                graphics.circle(agentX + dx * t, agentY + dy * t, (2 + Math.sin(time * 0.01 + i)) * intensity);
                graphics.fill({ color: this.config.colors.beamCore, alpha: 0.6 * intensity });
            }

            // Impact
            if (progress > 0.5) {
                const ip = (progress - 0.5) * 2;
                const size = 25 * ip * intensity * pulse;
                graphics.circle(targetX, targetY, size * 1.5);
                graphics.fill({ color, alpha: 0.2 * ip * intensity });

                // Ripples
                for (let i = 0; i < this.config.impactRippleCount; i++) {
                    const rp = (time * this.config.impactRippleSpeed + i / this.config.impactRippleCount) % 1;
                    graphics.circle(targetX, targetY, size * (0.5 + rp * 1.5));
                    graphics.stroke({ color, width: 2, alpha: (1 - rp) * 0.5 * ip * intensity });
                }
            }
        });
    }

    /**
     * Calculate parallax offset for a node (used by beam rendering)
     */
    private calculateNodeParallaxOffset(node: NodeData, screenCenter: { x: number; y: number }, worldScale: number, zDepth: number): { x: number; y: number } {
        if (!this.parallaxSystem?.config.enabled || !this.parallaxSystem?.config.nodeDepthEnabled) return { x: 0, y: 0 };

        // Calculate node's screen position
        const screenX = node.x * worldScale + screenCenter.x;
        const screenY = node.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        return this.parallaxSystem.getOffset(distX, distY, zDepth);
    }

    private getFromPool<T>(pool: T[], factory: () => T): T {
        return pool.length > 0 ? pool.pop()! : factory();
    }

    private drawHalo(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        g.circle(0, 0, agent.size * 3);
        g.fill({ color: agent.color, alpha: 0.15 });
        const blur = new PIXI.BlurFilter();
        blur.strength = 8;
        g.filters = [blur];
    }

    private drawBody(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        if (agent.type === 'human') {
            g.moveTo(0, -agent.size);
            g.lineTo(agent.size * 0.7, 0);
            g.lineTo(0, agent.size);
            g.lineTo(-agent.size * 0.7, 0);
        } else {
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
                const x = Math.cos(angle) * agent.size;
                const y = Math.sin(angle) * agent.size;
                i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
            }
        }
        g.closePath();
        g.fill({ color: agent.color, alpha: 0.3 });
        g.stroke({ color: agent.color, width: 2, alpha: 0.8 });
    }

    private drawCore(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        g.circle(0, 0, agent.size * 0.4);
        g.fill({ color: 0xffffff, alpha: 0.9 });
        g.circle(0, 0, agent.size * 0.25);
        g.fill({ color: agent.color, alpha: 1 });
    }

    private drawRing(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        const r = agent.size * 1.5;
        for (let i = 0; i < 8; i += 2) {
            g.arc(0, 0, r, (i/8)*Math.PI*2, ((i+1)/8)*Math.PI*2);
        }
        g.stroke({ color: agent.color, width: 1, alpha: 0.4 });
    }
}
```

## File: src/utils/constants.ts
```typescript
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

export const ZOOM_LEVELS: Record<string, import('../types').ZoomLevelDef> = {
  // Adjusted zoom thresholds to allow seeing stable clusters before details pop in
  HEAT: { min: 0.05, max: 0.2, name: 'HEAT MAP', detail: 1 },
  DOTS: { min: 0.2, max: 0.4, name: 'CLUSTERS', detail: 2 },
  BADGES: { min: 0.4, max: 0.8, name: 'BADGES', detail: 3 },
  CARDS_MINI: { min: 0.8, max: 1.5, name: 'MINI CARDS', detail: 4 },
  CARDS_FULL: { min: 1.5, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};

export const DEFAULT_CAMERA_CONFIG: import('../types').CameraConfig = {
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

export const DEFAULT_PARALLAX_CONFIG: import('../types').ParallaxConfig = {
  enabled: true,
  strength: 3.0,              // How much z-depth affects visual position (0-10)
  scaleStrength: 2.0,         // How much z-depth affects scale (0-10)
  nodeDepthEnabled: true,     // Enable parallax for nodes
  agentDepthEnabled: true,    // Enable parallax for agents
  groupDepthEnabled: true,    // Enable parallax for groups
  edgeDepthEnabled: true      // Enable parallax for edges
};
```

## File: src/components/ZoomControls.tsx
```typescript
import React, { useRef } from 'react';
import { useGraphStore } from '../store/graphStore';

export const ZoomControls: React.FC = () => {
    const currentLevelDef = useGraphStore(state => state.currentLevelDef);
    const zoomIn = useGraphStore(state => state.zoomIn);
    const zoomOut = useGraphStore(state => state.zoomOut);
    const fitView = useGraphStore(state => state.fitView);
    const fitToFocusedNode = useGraphStore(state => state.fitToFocusedNode);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);
    const engine = useGraphStore(state => state.engine);
    const activePanel = useGraphStore(state => state.activePanel);

    const centerButtonClickTimeRef = useRef<number>(0);
    const centerButtonClickCountRef = useRef<number>(0);
    const centerButtonTimerRef = useRef<NodeJS.Timeout | null>(null);

    const handleCenter = (e: React.MouseEvent) => {
        // Prevent event from bubbling to canvas (which would trigger InputSystem's double-tap)
        e.stopPropagation();
        
        const now = Date.now();
        const timeSinceLastClick = now - centerButtonClickTimeRef.current;

        // Reset if too much time has passed
        if (timeSinceLastClick > 400) {
            centerButtonClickCountRef.current = 0;
        }

        centerButtonClickCountRef.current++;
        centerButtonClickTimeRef.current = now;

        // Clear existing timer
        if (centerButtonTimerRef.current) {
            clearTimeout(centerButtonTimerRef.current);
            centerButtonTimerRef.current = null;
        }

        // Wait to distinguish single vs double click
        centerButtonTimerRef.current = setTimeout(() => {
            if (centerButtonClickCountRef.current === 1) {
                // Single click behavior
                if (selectedNodeId && engine) {
                    // Check if we're currently in bounds tracking mode
                    const isBoundsTracking = engine.cameraSystem.isBoundsTrackingActive();
                    
                    if (isBoundsTracking) {
                        // User wants to switch from bounds tracking to single node tracking
                        engine.cameraSystem.stopTracking();
                        engine.cameraSystem.trackNode(selectedNodeId);
                    } else {
                        // Normal single-click: Track selected node
                        engine.cameraSystem.trackNode(selectedNodeId);
                    }
                } else {
                    fitView();
                }
            } else if (centerButtonClickCountRef.current >= 2) {
                // Double click: Fit to focused node with edges and relations
                if (selectedNodeId) {
                    fitToFocusedNode();
                } else {
                    fitView();
                }
            }

            centerButtonClickCountRef.current = 0;
            centerButtonTimerRef.current = null;
        }, 250);
    };

    // On mobile: Hide controls if a panel is open to prevent overlap with bottom sheet
    const visibilityClass = activePanel !== 'none' ? 'md:opacity-100 opacity-0 pointer-events-none' : 'opacity-100';

    return (
        <>
            {/* Info Box: Top-Left (Desktop), Top-Center (Mobile) */}
            <div className={`fixed top-4 left-1/2 -translate-x-1/2 md:left-24 md:translate-x-0 bg-[#0f1217]/80 border border-white/10 rounded-full px-5 py-2 text-graph-teal text-[10px] tracking-widest uppercase backdrop-blur-md z-30 select-none shadow-lg pointer-events-none transition-opacity duration-300 ${visibilityClass}`}>
                <span className="text-white font-bold mr-2">{currentLevelDef.name}</span>
                <span className="text-white/40">LEVEL {currentLevelDef.detail}</span>
            </div>

            {/* Zoom Buttons: Bottom Right Navigation Cluster */}
            <div className={`pointer-events-auto fixed bottom-24 right-4 md:bottom-8 md:right-8 flex flex-col gap-2 z-30 transition-opacity duration-300 ${visibilityClass}`}>
                <div className="bg-[#0f1217]/80 backdrop-blur-xl border border-white/10 rounded-xl p-1.5 flex flex-col gap-1 shadow-2xl">
                    <button 
                        onClick={zoomIn}
                        className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all active:scale-95 flex items-center justify-center text-lg"
                        aria-label="Zoom In"
                    >
                        +
                    </button>
                    <button 
                        onClick={zoomOut}
                        className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all active:scale-95 flex items-center justify-center text-lg"
                        aria-label="Zoom Out"
                    >
                        −
                    </button>
                    <div className="w-full h-px bg-white/10 my-0.5" />
                    <button 
                        onClick={handleCenter}
                        className="w-10 h-10 bg-graph-teal/10 hover:bg-graph-teal/20 text-graph-teal rounded-lg transition-all active:scale-95 flex items-center justify-center"
                        aria-label="Fit View"
                    >
                        ◎
                    </button>
                </div>
            </div>
            
            <div id="focus-hint" className="fixed top-20 left-1/2 -translate-x-1/2 md:top-6 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
                <span className="md:hidden">Pinch to zoom • Drag to pan</span>
                <span className="hidden md:inline">Scroll to zoom • Drag to pan • Click node to focus</span>
            </div>
        </>
    );
};
```

## File: src/engine/systems/GroupSystem.ts
```typescript
import { GraphData, NodeData, PhysicsConfig, GroupingField } from '../../types';
import { COLORS } from '../../utils/constants';
import { getHashColor } from '../../utils/helpers';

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

export class GroupSystem {
    computedGroups: Map<string, ComputedGroup> = new Map();
    visualGroupBounds: Map<string, { x: number, y: number, radius: number }> = new Map();

    recomputeGroups(data: GraphData, groupingField: GroupingField, isGroupingEnabled: boolean, collisionRadius: number) {
        this.computedGroups.clear();
        this.visualGroupBounds.clear();

        if (!isGroupingEnabled) return;

        // 1. Determine all potential groups from the full dataset (ignoring visibility)
        // This ensures the macro-layout (circle slots) remains stable during filtering
        const allKeys = new Set<string>();
        data.nodes.forEach(node => {
            const val = node[groupingField];
            if (val === undefined || val === null || val === '' || String(val) === 'undefined') return;
            allKeys.add(String(val));
        });
        const sortedKeys = Array.from(allKeys).sort();

        // 2. Group *visible* nodes by the selected field
        const tempGroups = new Map<string, NodeData[]>();
        sortedKeys.forEach(k => tempGroups.set(k, []));

        data.nodes.forEach(node => {
            if (node._isHidden) return;

            const val = node[groupingField];
            if (val === undefined || val === null || val === '' || String(val) === 'undefined') return;
            const key = String(val);
            
            tempGroups.get(key)?.push(node);
        });

        // 3. Calculate Group Centers based on the stable keys
        const groupCount = sortedKeys.length;
        // Increased layout radius to ensure non-overlapping groups with large cards
        const layoutRadius = groupCount > 1 ? Math.max(600, groupCount * 300) : 0;

        sortedKeys.forEach((key, i) => {
            const nodes = tempGroups.get(key)!;

            // Determine Color
            let color = COLORS.project;
            if (groupingField === 'groupId') {
                const def = data.groups.find(g => g.id === key);
                if (def) color = def.color;
            } else if (groupingField === 'type') {
                color = (COLORS as Record<string, number>)[key] || COLORS.task;
            } else {
                color = getHashColor(key);
            }

            // Calculate Group Position (Circular Layout)
            const angle = (i / groupCount) * Math.PI * 2;
            const cx = groupCount === 1 ? 0 : Math.cos(angle) * layoutRadius;
            const cy = groupCount === 1 ? 0 : Math.sin(angle) * layoutRadius;

            // Use current collision radius to determine group size
            const nodeRadius = collisionRadius || 80;
            // Keep a minimal radius for empty groups to maintain the force graph structure
            // This prevents "collapse" of the slot
            const requiredRadius = nodes.length > 0 
                ? Math.max(250, Math.sqrt(nodes.length) * nodeRadius * 1.1) 
                : 100;

            this.computedGroups.set(key, {
                id: key,
                label: key,
                color,
                x: cx,
                y: cy,
                vx: 0,
                vy: 0,
                radius: requiredRadius,
                visible: nodes.length > 0,
                nodes
            });
        });
    }

    applyGroupForces(physicsConfig: PhysicsConfig) {
        const groups = Array.from(this.computedGroups.values());
        // Stronger center pull (0.005 base), scaled by gravity to allow warmup boost
        const centerStrength = 0.005 * (physicsConfig.gravity || 1);
        const spacingPadding = physicsConfig.groupDistance ?? 100;

        // 1. Apply Forces
        groups.forEach(g1 => {
            let fx = 0;
            let fy = 0;

            // Solar Gravity (Attract to World Center 0,0)
            fx -= g1.x * centerStrength;
            fy -= g1.y * centerStrength;

            // Gentle Orbital Motion
            const distFromCenter = Math.hypot(g1.x, g1.y);
            if (distFromCenter > 50) {
                const orbitSpeed = 0.0005 * (physicsConfig.gravity || 0.5) * (physicsConfig.orbitSpeed ?? 1);
                fx += -g1.y * orbitSpeed;
                fy += g1.x * orbitSpeed;
            }

            const friction = physicsConfig.friction ?? 0.9;
            g1.vx = (g1.vx * friction) + fx;
            g1.vy = (g1.vy * friction) + fy;

            g1.x += g1.vx;
            g1.y += g1.vy;
        });

        // 2. Resolve Hard Collisions (Groups never overlap)
        const iterations = 3;
        for (let k = 0; k < iterations; k++) {
            for (let i = 0; i < groups.length; i++) {
                const g1 = groups[i];
                for (let j = i + 1; j < groups.length; j++) {
                    const g2 = groups[j];

                    const dx = g1.x - g2.x;
                    const dy = g1.y - g2.y;
                    const distSq = dx * dx + dy * dy;
                    const dist = Math.sqrt(distSq);

                    const r1 = this.visualGroupBounds.get(g1.id)?.radius || g1.radius;
                    const r2 = this.visualGroupBounds.get(g2.id)?.radius || g2.radius;

                    const minDist = r1 + r2 + spacingPadding;

                    if (dist < minDist) {
                        const penetration = minDist - dist;
                        const nx = dist > 0 ? dx / dist : 1;
                        const ny = dist > 0 ? dy / dist : 0;

                        const moveFactor = 0.5 * 0.8;
                        const tx = nx * penetration * moveFactor;
                        const ty = ny * penetration * moveFactor;

                        g1.x += tx;
                        g1.y += ty;
                        g2.x -= tx;
                        g2.y -= ty;

                        g1.vx *= 0.9;
                        g1.vy *= 0.9;
                        g2.vx *= 0.9;
                        g2.vy *= 0.9;
                    }
                }
            }
        }
    }

    /**
     * Calculate z-depth for a group based on its properties
     * Groups with more nodes or larger radius appear closer to camera
     */
    calculateGroupZDepth(group: ComputedGroup): number {
        // Base depth on node count (more nodes = closer)
        const nodeCountFactor = Math.min(group.nodes.length / 20, 1) * 0.4;
        
        // Base depth on radius (larger groups = closer)
        const radiusFactor = Math.min(group.radius / 500, 1) * 0.3;
        
        // Base depth on distance from center (center groups = closer)
        const distFromCenter = Math.hypot(group.x, group.y);
        const centerFactor = Math.max(0, 1 - distFromCenter / 1000) * 0.3;
        
        // Combine factors (0-1 range)
        return Math.min(1, Math.max(0, nodeCountFactor + radiusFactor + centerFactor + 0.2));
    }
}
```

## File: src/components/Minimap.tsx
```typescript
import React, { useEffect, useRef, useCallback } from 'react';
import { useGraphStore } from '../store/graphStore';
import { getColorHex } from '../utils/helpers';

const CONFIG = {
    RESOLUTION: 600, // High internal resolution for crisp rendering
    NODE_SIZE: 12,   // Scaled relative to resolution
    VIEWPORT_COLOR: 'rgba(59, 130, 246, 0.2)', // Blue-500 transparent
    VIEWPORT_BORDER: 'rgba(59, 130, 246, 0.8)',
    PADDING_FACTOR: 0.2, // 20% padding to ensure nodes don't clip in the circle
};

export const Minimap: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const boundsRef = useRef({ minX: 0, maxX: 0, minY: 0, maxY: 0, scale: 1 });
    const isDragging = useRef(false);

    const engine = useGraphStore(state => state.engine);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

    // Main Render Loop
    const render = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !engine) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Access raw nodes from engine for real-time positions
        // @ts-ignore - Accessing internal graphData for performance
        const nodes = engine.graphData?.nodes || [];
        if (nodes.length === 0) return;

        // 1. Calculate World Bounds
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        
        // Fast bounds calculation
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (n.x < minX) minX = n.x;
            if (n.x > maxX) maxX = n.x;
            if (n.y < minY) minY = n.y;
            if (n.y > maxY) maxY = n.y;
        }

        // Add padding to ensure fit within circle
        const w = maxX - minX;
        const h = maxY - minY;
        const maxDim = Math.max(w, h) || 1000;
        
        // Force a square aspect ratio so we can map it to the circular canvas easily
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        // Apply padding factor
        const paddedSize = maxDim * (1 + CONFIG.PADDING_FACTOR);
        
        const renderMinX = centerX - paddedSize / 2;
        const renderMinY = centerY - paddedSize / 2;

        const scale = canvas.width / paddedSize;

        boundsRef.current = { 
            minX: renderMinX, 
            maxX: renderMinX + paddedSize, 
            minY: renderMinY, 
            maxY: renderMinY + paddedSize, 
            scale 
        };

        // 2. Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 3. Draw Nodes
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            // Map to canvas
            const x = (n.x - renderMinX) * scale;
            const y = (n.y - renderMinY) * scale;

            ctx.beginPath();
            
            // Highlight selected node
            if (n.id === selectedNodeId) {
                ctx.fillStyle = '#ffffff';
                ctx.arc(x, y, CONFIG.NODE_SIZE * 1.5, 0, Math.PI * 2);
                ctx.fill();
                // Glow
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.arc(x, y, CONFIG.NODE_SIZE * 3, 0, Math.PI * 2);
            } else {
                // Use node type color (same as canvas cluster level)
                const colorHex = getColorHex(n.type);
                const color = `#${colorHex.toString(16).padStart(6, '0')}`;
                ctx.fillStyle = color;
                ctx.arc(x, y, CONFIG.NODE_SIZE, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        // 4. Draw Viewport Rect
        const t = engine.getWorldTransform(); // {x, y, scale}
        const screenW = engine.container?.clientWidth || window.innerWidth;
        const screenH = engine.container?.clientHeight || window.innerHeight;

        // Viewport in world coords
        const vx = (-t.x) / t.scale;
        const vy = (-t.y) / t.scale;
        const vw = screenW / t.scale;
        const vh = screenH / t.scale;

        // Map to canvas
        const cvx = (vx - renderMinX) * scale;
        const cvy = (vy - renderMinY) * scale;
        const cvw = vw * scale;
        const cvh = vh * scale;

        ctx.strokeStyle = CONFIG.VIEWPORT_BORDER;
        ctx.lineWidth = 4; // Thicker line for high-res canvas
        ctx.fillStyle = CONFIG.VIEWPORT_COLOR;
        
        ctx.beginPath();
        ctx.rect(cvx, cvy, cvw, cvh);
        ctx.fill();
        ctx.stroke();

    }, [engine, selectedNodeId]);

    // Animation Loop
    useEffect(() => {
        let handle: number;
        const loop = () => {
            render();
            handle = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(handle);
    }, [render]);

    // Interaction Logic
    const handlePointer = (e: React.PointerEvent) => {
        if (e.type === 'pointerdown') {
            isDragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
        } else if (e.type === 'pointerup' || e.type === 'pointerleave') {
            isDragging.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
            return;
        }

        if (!isDragging.current || !engine) return;

        const rect = e.currentTarget.getBoundingClientRect();
        // Normalized position 0..1
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;

        const b = boundsRef.current;
        const worldX = b.minX + nx * (b.maxX - b.minX);
        const worldY = b.minY + ny * (b.maxY - b.minY);

        // Move Engine Camera
        // @ts-ignore - Assuming cameraSystem API exists based on context
        const cam = engine.cameraSystem;
        if (cam && typeof cam.setPosition === 'function') {
            cam.setPosition(worldX, worldY);
        } else {
            // Fallback manual transform logic
             const t = engine.getWorldTransform();
             const screenW = engine.container?.clientWidth || window.innerWidth;
             const screenH = engine.container?.clientHeight || window.innerHeight;
             
             // Center the world coordinate: T = Center - World * Scale
             const tx = (screenW / 2) - worldX * t.scale;
             const ty = (screenH / 2) - worldY * t.scale;
             
             // @ts-ignore
             if (engine.setTransform) engine.setTransform(tx, ty, t.scale);
        }
    };

    return (
        <div 
            className={`
                group relative 
                w-36 h-36 hover:w-72 hover:h-72
                rounded-full 
                bg-slate-950/80 backdrop-blur-md 
                border border-white/10 hover:border-blue-500/50
                shadow-2xl hover:shadow-blue-900/20
                transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]
                overflow-hidden
                cursor-crosshair
                transform origin-center
            `}
            onPointerDown={handlePointer}
            onPointerMove={handlePointer}
            onPointerUp={handlePointer}
            onPointerLeave={handlePointer}
        >
            <canvas 
                ref={canvasRef}
                width={CONFIG.RESOLUTION}
                height={CONFIG.RESOLUTION}
                className="w-full h-full block"
            />
            
            {/* Glossy Overlay */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/5 via-transparent to-transparent pointer-events-none" />
        </div>
    );
};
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

export const GraphControls: React.FC = () => {
    // Global State
    const activePanel = useGraphStore(state => state.activePanel);
    const setActivePanel = useGraphStore(state => state.setActivePanel);

    const isGroupingEnabled = useGraphStore(state => state.isGroupingEnabled);
    const toggleGrouping = useGraphStore(state => state.toggleGrouping);

    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const toggleTunnelVision = useGraphStore(state => state.toggleTunnelVision);

    const renderMode = useGraphStore(state => state.renderMode);
    const setRenderMode = useGraphStore(state => state.setRenderMode);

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

    const togglePanel = (panel: 'settings' | 'filters' | 'group' | 'layers') => {
        setActivePanel(activePanel === panel ? 'none' : panel);
    };

    return (
        <>
            {/* 
              DOCK / TOOLBAR 
              Desktop: Vertical on Left
              Mobile: Horizontal on Bottom
              z-index: 40 (Below Panels, Above Canvas)
            */}
            <div className="pointer-events-auto fixed z-40 transition-all duration-300
                /* Mobile: Bottom Dock */
                bottom-6 left-1/2 -translate-x-1/2 flex-row gap-4
                /* Desktop: Left Sidebar Dock */
                md:bottom-auto md:left-6 md:top-1/2 md:-translate-y-1/2 md:flex-col md:translate-x-0
                
                flex bg-[#0f1217]/80 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl
            ">
                
                <button
                    onClick={() => togglePanel('settings')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'settings'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Settings size={20} strokeWidth={1.5} />
                    {/* Tooltip (Desktop Only) */}
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Inspector
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('group')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'group'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Group size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Grouping
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('filters')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'filters'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Filter size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Data Filter
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('layers')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'layers'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Layers size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Layers
                    </div>
                </button>
            </div>

            {/* Panels Container - z-index 50 (Highest) */}
            <GraphInspector
                isOpen={activePanel === 'settings'}
                onClose={() => setActivePanel('none')}
                isTunnelVisionEnabled={isTunnelVisionEnabled}
                toggleTunnelVision={toggleTunnelVision}
                renderMode={renderMode}
                setRenderMode={setRenderMode}
                physics={physics}
                handlePhysicsChange={handlePhysicsChange}
                resetPhysics={resetPhysics}
            />

            <GroupPanel
                isOpen={activePanel === 'group'}
                onClose={() => setActivePanel('none')}
                isGroupingEnabled={isGroupingEnabled}
                toggleGrouping={toggleGrouping}
                groupingField={groupingField}
                setGroupingField={setGroupingField}
            />

            <FilterPanel
                isOpen={activePanel === 'filters'}
                onClose={() => setActivePanel('none')}
            />

            <LayerPanel 
                isOpen={activePanel === 'layers'}
                onClose={() => setActivePanel('none')}
            />
        </>
    );
};
```

## File: src/engine/systems/InputSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { DEFAULT_CAMERA_CONFIG } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { CameraConfig } from '../../types';
import { SignalBus } from '../core/SignalBus';
import { BaseSystem } from '../core/System';
import { EVENTS } from '../core/events';

export interface HitTestCallback {
    (x: number, y: number): string | number | null;
}

export interface HitTestAgentCallback {
    (x: number, y: number): string | null;
}

export interface ViewportState {
    x: number;
    y: number;
    zoom: number;
}

export class InputSystem extends BaseSystem {
    private app: PIXI.Application;
    private getViewport: () => ViewportState;
    private hitTestNode: HitTestCallback;
    private hitTestAgent: HitTestAgentCallback | null = null;

    private config: CameraConfig = DEFAULT_CAMERA_CONFIG;
    
    // Interaction State
    isDragging: boolean = false;
    private hasMoved: boolean = false;
    private dragThreshold: number = 5;

    // Edge Panning
    private lastMouseX: number | null = null;
    private lastMouseY: number | null = null;

    // Pointer State
    private activePointers = new Map<number, { x: number, y: number }>();
    private startPointerPos = new Map<number, { x: number, y: number }>();
    private lastCentroid = { x: 0, y: 0 };

    // Velocity Tracking
    private dragVelocity = { x: 0, y: 0 };
    private cursorPanVelocity = { x: 0, y: 0 }; // State for joystick momentum
    private lastDragTime = 0;
    
    // Hit Testing State
    private pressedNodeId: string | number | null = null;
    private pressedAgentId: string | null = null;
    private hoveredAgentId: string | null = null;

    // Pinch State
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    
    // Double Tap State
    private lastTapTime = 0;
    private lastTapPos = { x: 0, y: 0 };
    private tapCount = 0;
    private tapTimer: NodeJS.Timeout | null = null;
    private shouldIgnoreNextTap = false;

    // Keyboard State
    private pressedKeys = new Set<string>();
    private toggleActive = false;  // For keytoggle mode

    constructor(app: PIXI.Application, bus: SignalBus, hitTestNode: HitTestCallback, getViewport: () => ViewportState, hitTestAgent?: HitTestAgentCallback) {
        super(bus);
        this.app = app;
        this.getViewport = getViewport;
        this.hitTestNode = hitTestNode;
        this.hitTestAgent = hitTestAgent || null;
    }

    setAgentHitTest(hitTestAgent: HitTestAgentCallback) {
        this.hitTestAgent = hitTestAgent;
    }

    updateConfig(config: CameraConfig) {
        this.config = config;
    }

    bindEvents() {
        const canvas = this.app.canvas;

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const factor = 1 + (this.config.zoomSensitivity || 0.15);
            const delta = e.deltaY > 0 ? (1 / factor) : factor;
            this.bus.emit(EVENTS.CAMERA.ZOOM_SCALE, delta, x, y);
        }, { passive: false });
        
        canvas.addEventListener('pointerdown', (e) => {
            canvas.setPointerCapture(e.pointerId);
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            this.activePointers.set(e.pointerId, { x, y });
            this.startPointerPos.set(e.pointerId, { x, y });
            this.hasMoved = false;
            this.handlePointerDown();
        });
        
        canvas.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse') {
                const rect = canvas.getBoundingClientRect();
                this.lastMouseX = e.clientX - rect.left;
                this.lastMouseY = e.clientY - rect.top;
                
                // Handle agent hover when not dragging
                if (!this.isDragging && this.hitTestAgent) {
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const hoveredAgentId = this.hitTestAgent(x, y);
                    
                    if (hoveredAgentId !== this.hoveredAgentId) {
                        this.hoveredAgentId = hoveredAgentId;
                        // Update store with hovered agent
                        const store = useGraphStore.getState();
                        if (store.engine && store.engine.agentSystem) {
                            store.engine.agentSystem.setAgentHovered(hoveredAgentId);
                        }
                        // Change cursor if hovering an agent
                        this.app.canvas.style.cursor = hoveredAgentId ? 'pointer' : 'grab';
                    }
                }
            }

            if (!this.activePointers.has(e.pointerId)) return;
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            this.activePointers.set(e.pointerId, { x, y });
            
            const start = this.startPointerPos.get(e.pointerId);
            if (start && Math.hypot(x - start.x, y - start.y) > this.dragThreshold) {
                this.hasMoved = true;
            }
            this.handlePointerMove();
        });
        
        const onPointerUp = (e: PointerEvent) => {
            canvas.releasePointerCapture(e.pointerId);
            if (this.activePointers.size === 1 && !this.hasMoved) {
                const rect = canvas.getBoundingClientRect();
                this.handleTap(e.clientX - rect.left, e.clientY - rect.top);
            }
            this.activePointers.delete(e.pointerId);
            this.startPointerPos.delete(e.pointerId);
            this.handlePointerUp();
        };

        const onPointerLeave = (e: PointerEvent) => {
            if (e.pointerType === 'mouse') {
                this.lastMouseX = null;
                this.lastMouseY = null;
            }
            onPointerUp(e);
        };

        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerLeave);

        // Keyboard events for modifiers
        window.addEventListener('keydown', (e) => {
            const key = e.key;
            const prevSize = this.pressedKeys.size;
            this.pressedKeys.add(key);
            
            // Handle keytoggle mode - toggle on key press (not hold)
            const conf = this.config.panning;
            if (conf.activeMode === 'keytoggle' && conf.enabled) {
                const activationKey = conf.activationKey === 'Meta' ? 'Meta' :
                                      conf.activationKey === 'Control' ? 'Control' :
                                      conf.activationKey === 'Shift' ? 'Shift' :
                                      conf.activationKey === 'Alt' ? 'Alt' :
                                      conf.activationKey === 'Space' ? ' ' : 'Control';
                
                if (key === activationKey && prevSize === this.pressedKeys.size - 1) {
                    // Key was just pressed (not already held)
                    this.toggleActive = !this.toggleActive;
                }
            }
        });
        window.addEventListener('keyup', (e) => {
            this.pressedKeys.delete(e.key);
        });
        // Clear keys on blur to avoid stuck keys
        window.addEventListener('blur', () => {
            this.pressedKeys.clear();
            this.toggleActive = false;
        });
    }

    handlePointerDown() {
        // Immediate hit test on interaction start (crucial for moving nodes)
        if (this.activePointers.size === 1) {
            const p = this.activePointers.values().next().value;
            if (p) {
                this.pressedNodeId = this.hitTestNode(p.x, p.y);
                // Also check for agent hit if no node was pressed
                if (this.hitTestAgent && !this.pressedNodeId) {
                    this.pressedAgentId = this.hitTestAgent(p.x, p.y);
                }
            }
        }

        if (this.activePointers.size === 0) return;
        this.isDragging = true;
        this.bus.emit(EVENTS.CAMERA.STOP_TRACKING);
        this.app.canvas.style.cursor = 'grabbing';
        this.dragVelocity = { x: 0, y: 0 };
        this.lastCentroid = this.getCentroid();
        
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.getViewport().zoom;
        }
    }

    handlePointerMove() {
        if (this.activePointers.size === 0) return;
        const currentCentroid = this.getCentroid();

        if (this.activePointers.size >= 2) {
            const points = Array.from(this.activePointers.values());
            const dist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            
            if (this.pinchStartDist > 0) {
                const scale = dist / this.pinchStartDist;
                const newZoom = Math.max(0.1, Math.min(5, this.pinchStartZoom * scale));
                
                // Emit direct zoom set for smooth pinch
                this.bus.emit(EVENTS.CAMERA.ZOOM_SET, newZoom, currentCentroid.x, currentCentroid.y, true);
            }
        } else {
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;
            this.bus.emit(EVENTS.CAMERA.PAN, dx, dy);
            this.dragVelocity = { x: dx, y: dy };
            this.lastDragTime = Date.now();
        }
        this.lastCentroid = currentCentroid;
    }

    handlePointerUp() {
        if (this.activePointers.size === 0) {
            this.isDragging = false;
            this.app.canvas.style.cursor = 'grab';
            
            // Apply momentum if the fling was recent (within 50ms)
            if (this.config.panMomentum && Date.now() - this.lastDragTime < 50) {
                this.bus.emit(EVENTS.CAMERA.MOMENTUM,
                    this.dragVelocity.x,
                    this.dragVelocity.y
                );
            }
        } else {
            this.lastCentroid = this.getCentroid();
        }
    }

    cancelTap() {
        this.tapCount = 0;
        this.shouldIgnoreNextTap = true;
        if (this.tapTimer) {
            clearTimeout(this.tapTimer);
            this.tapTimer = null;
        }
    }

    handleTap(x: number, y: number) {
        if (this.shouldIgnoreNextTap) {
            this.shouldIgnoreNextTap = false;
            return;
        }

        const now = Date.now();
        if (now - this.lastTapTime > 400 || Math.hypot(x - this.lastTapPos.x, y - this.lastTapPos.y) > 40) {
            this.tapCount = 0;
        }
        
        this.tapCount++;
        this.lastTapTime = now;
        this.lastTapPos = { x, y };
        
        if (this.tapTimer) {
            clearTimeout(this.tapTimer);
            this.tapTimer = null;
        }
        
        if (this.tapCount === 3) {
            this.zoomStep(x, y, -1);
            this.tapCount = 0;
        } else {
            this.tapTimer = setTimeout(() => {
                if (this.tapCount === 1) this.handleSingleTap(x, y);
                else if (this.tapCount === 2) this.handleDoubleTap(x, y);
                this.tapCount = 0;
                this.tapTimer = null;
            }, 300);
        }
    }

    handleSingleTap(x: number, y: number) {
        // Use the node we pressed on, OR check if we clicked a new one (rare, but if node moved INTO cursor)
        // Prioritize pressedNodeId to solve "fast moving node" issue
        let targetId = this.pressedNodeId;
        if (targetId === null) {
             targetId = this.hitTestNode(x, y);
        }

        const currentSelected = useGraphStore.getState().selectedNodeId;
        const store = useGraphStore.getState();

        if (targetId !== null) {
            if (currentSelected !== targetId) {
                useGraphStore.getState().setSelectedNode(targetId);
            } else {
                useGraphStore.getState().setSelectedNode(null);
            }
        } else if (currentSelected !== null) {
            useGraphStore.getState().setSelectedNode(null);
        }
        
        // Handle agent selection
        if (this.hitTestAgent) {
            const agentId = this.pressedAgentId || this.hitTestAgent(x, y);
            if (store.engine && store.engine.agentSystem) {
                const currentSelectedAgent = store.engine.agentSystem.getSelectedAgent();
                if (agentId) {
                    if (currentSelectedAgent?.id !== agentId) {
                        store.engine.agentSystem.setAgentSelected(agentId);
                    } else {
                        store.engine.agentSystem.setAgentSelected(null);
                    }
                } else if (currentSelectedAgent) {
                    store.engine.agentSystem.setAgentSelected(null);
                }
            }
        }
    }

    handleDoubleTap(x: number, y: number) {
        // Logic same as single tap for target resolution
        let targetId = this.pressedNodeId;
        if (targetId === null) targetId = this.hitTestNode(x, y);

        if (targetId !== null) {
            this.zoomStep(x, y, 1);
            useGraphStore.getState().setSelectedNode(targetId);
            return;
        }
        this.zoomStep(x, y, 1);
    }

    zoomStep(x: number, y: number, dir: 1 | -1) {
        this.bus.emit(EVENTS.CAMERA.ZOOM_STEP, x, y, dir);
    }

    getCentroid() {
        let x = 0, y = 0;
        this.activePointers.forEach(p => { x += p.x; y += p.y; });
        const size = this.activePointers.size || 1;
        return { x: x / size, y: y / size };
    }

    processAutoPan(width: number, height: number): { x: number, y: number } {
        // Check if enabled
        const conf = this.config.panning;
        if (!conf.enabled) {
            return { x: 0, y: 0 };
        }

        // Check activation mode
        const isKeyActive = this.pressedKeys.has(conf.activationKey || 'Control') ||
                          (conf.activationKey === 'Space' && this.pressedKeys.has(' ')) ||
                          (conf.activationKey === 'Meta' && (this.pressedKeys.has('Meta') || this.pressedKeys.has('OS')));
        
        if (conf.activeMode === 'keyhold') {
            // Keyhold: must hold key to pan
            if (!isKeyActive) {
                // Decelerate if in cursor mode with momentum
                if (conf.mode === 'cursor') {
                    this.cursorPanVelocity.x *= (1 - (conf.smoothing || 0.08));
                    this.cursorPanVelocity.y *= (1 - (conf.smoothing || 0.08));
                    if (Math.abs(this.cursorPanVelocity.x) < 0.1 && Math.abs(this.cursorPanVelocity.y) < 0.1) {
                        return { x: 0, y: 0 };
                    }
                    return { ...this.cursorPanVelocity };
                }
                return { x: 0, y: 0 };
            }
        } else if (conf.activeMode === 'keytoggle') {
            // Keytoggle: press key once to toggle on/off
            if (!this.toggleActive) {
                // Decelerate if in cursor mode with momentum
                if (conf.mode === 'cursor') {
                    this.cursorPanVelocity.x *= (1 - (conf.smoothing || 0.08));
                    this.cursorPanVelocity.y *= (1 - (conf.smoothing || 0.08));
                    if (Math.abs(this.cursorPanVelocity.x) < 0.1 && Math.abs(this.cursorPanVelocity.y) < 0.1) {
                        return { x: 0, y: 0 };
                    }
                    return { ...this.cursorPanVelocity };
                }
                return { x: 0, y: 0 };
            }
        }

        // Disable if dragging camera or if mouse is not over canvas
        if (this.isDragging || this.lastMouseX === null || this.lastMouseY === null) {
             // Quick decay to stop
             this.cursorPanVelocity.x = 0;
             this.cursorPanVelocity.y = 0;
             return { x: 0, y: 0 };
        }

        let targetVx = 0;
        let targetVy = 0;

        // --- CURSOR / JOYSTICK MODE ---
        if (conf.mode === 'cursor') {
            const cx = width / 2;
            const cy = height / 2;
            const dx = this.lastMouseX - cx;
            const dy = this.lastMouseY - cy;

            // Normalize distance relative to screen size (using smallest dimension for consistent circular deadzone)
            const maxDist = Math.min(width, height) / 2;
            const dist = Math.hypot(dx, dy);
            const normDist = Math.min(dist / maxDist, 1.0);

            if (normDist > conf.deadzone) {
                // Re-map 0..1 from deadzone edge to screen edge
                const activeT = (normDist - conf.deadzone) / (1.0 - conf.deadzone);
                
                // Apply response curve
                let intensity: number;
                const curve = conf.speedCurve || 2.5;
                const response = conf.cursorResponse || 'exponential';
                
                switch (response) {
                    case 'linear':
                        intensity = activeT;
                        break;
                    case 'sigmoid':
                        // S-curve for smooth acceleration/deceleration
                        intensity = 1 / (1 + Math.exp(-6 * (activeT - 0.5)));
                        break;
                    case 'exponential':
                    default:
                        // Power curve: Small movements = very slow precision. Large movements = fast.
                        intensity = Math.pow(activeT, curve);
                        break;
                }
                
                // Interpolate between min and max speed
                const minSpeed = conf.minSpeed || 1;
                const maxSpeed = conf.speed;
                const speed = minSpeed + (maxSpeed - minSpeed) * intensity;
                
                // Calculate direction
                let dirX = dx / dist;
                let dirY = dy / dist;
                
                // Apply inversion if enabled
                if (conf.invertX) dirX = -dirX;
                if (conf.invertY) dirY = -dirY;
                
                // Opposite direction: Negate the offset to pull the world toward the cursor
                targetVx = -dirX * speed;
                targetVy = -dirY * speed;
            }
            
            // Apply Momentum (Smoothing)
            const alpha = conf.smoothing; // e.g. 0.1
            this.cursorPanVelocity.x += (targetVx - this.cursorPanVelocity.x) * alpha;
            this.cursorPanVelocity.y += (targetVy - this.cursorPanVelocity.y) * alpha;

            return { ...this.cursorPanVelocity };
        }

        // --- EDGE MODE (Classic) ---
        const margin = conf.zoneSize;
        const minSpeed = conf.minSpeed || 1;
        const maxSpeed = conf.speed;
        const power = conf.edgePower || 2;
        const invertX = conf.invertX || false;
        const invertY = conf.invertY || false;
        const ease = (t: number) => Math.pow(t, power);

        let vx = 0;
        let vy = 0;

        // X axis
        if (this.lastMouseX < margin) {
            const t = (margin - this.lastMouseX) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vx = speed * (invertX ? -1 : 1);
        } else if (this.lastMouseX > width - margin) {
            const t = (this.lastMouseX - (width - margin)) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vx = -speed * (invertX ? -1 : 1);
        }

        // Y axis
        if (this.lastMouseY < margin) {
            const t = (margin - this.lastMouseY) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vy = speed * (invertY ? -1 : 1);
        } else if (this.lastMouseY > height - margin) {
            const t = (this.lastMouseY - (height - margin)) / margin;
            const speed = minSpeed + (maxSpeed - minSpeed) * ease(t);
            vy = -speed * (invertY ? -1 : 1);
        }

        // No momentum state for edge panning (usually preferred snappy)
        return { x: vx, y: vy };
    }
}
```

## File: src/engine/systems/AgentSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { NodeData, AgentConfig } from '../../types';
import { AgentData } from '../../types/agent';
import { AgentLogic } from './agent/AgentLogic';
import { AgentRenderer } from './agent/AgentRenderer';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

export class AgentSystem extends BaseSystem {
  app: PIXI.Application;
  container: PIXI.Container;
  agents: AgentData[] = [];
  agentSprites: Map<string, PIXI.Container> = new Map();
  beamGraphics: PIXI.Graphics;
  trailGraphics: PIXI.Graphics;
  
  private logic: AgentLogic;
  private renderer: AgentRenderer;
  
  public get agentRenderer(): AgentRenderer { return this.renderer; }
  
  private config = {
    // Defaults matching logic config
    humanRatio: 0.5,
    colors: {
      human: 0x38bdf8,
      ai: 0xa855f7,
      beamHuman: 0x7dd3fc,
      beamAI: 0xd8b4fe,
      beamCore: 0xffffff,
      impactGlow: 0xffd700
    },
    // ...other base defaults used for initialization
    orbitSpeedBase: 0.0003,
    floatSpeedBase: 0.002,
    worldBounds: { width: 2000, height: 2000 },
    edgeMargin: 100
  };

  private time = 0;

  constructor(app: PIXI.Application, bus: SignalBus, worldBounds?: { width: number; height: number }) {
    super(bus);
    this.app = app;
    this.container = new PIXI.Container();
    this.container.eventMode = 'none';
    
    if (worldBounds) this.config.worldBounds = worldBounds;

    this.trailGraphics = new PIXI.Graphics();
    this.beamGraphics = new PIXI.Graphics();
    this.container.addChild(this.trailGraphics);
    this.container.addChild(this.beamGraphics);

    // Initialize Logic & Renderer with defaults
    this.logic = new AgentLogic(this.createLogicConfig({}));
    this.renderer = new AgentRenderer(this.createRendererConfig({}));

    this.initializeAgents();
  }

  public updateConfig(newConfig: AgentConfig) {
      // Map store config to internal config objects
      this.logic.updateConfig(this.createLogicConfig(newConfig));
      this.renderer.updateConfig(this.createRendererConfig(newConfig));

      if (newConfig.count !== undefined && newConfig.count !== this.agents.length) {
          this.reinitializeAgents(newConfig.count);
      }
      
      // Force update of sprite visuals immediately
      this.agents.forEach(agent => {
          const sprite = this.agentSprites.get(agent.id);
          if (sprite) this.renderer.updateVisual(agent, sprite, this.time);
      });
  }

  private createLogicConfig(overrides: Partial<AgentConfig>) {
      // Mapping logic... simplified for brevity, assumes defaults are managed
      return {
          humanRatio: overrides.humanRatio ?? 0.5,
          orbitSpeedBase: 0.0003 * (overrides.orbitSpeed ?? 1),
          floatSpeedBase: 0.002,
          speedMultiplier: overrides.speed ?? 1,
          orbitRadiusMultiplier: overrides.orbitRadius ?? 1,
          worldBounds: this.config.worldBounds,
          nodeAvoidanceRadius: overrides.avoidanceRadius ?? 120,
          avoidanceStrength: overrides.avoidanceStrength ?? 0.5,
          entranceDuration: 2000 / (overrides.warpSpeed ?? 1),
          exitDuration: 1500 / (overrides.warpSpeed ?? 1),
          edgeMargin: 100,
          beamApproachDistance: overrides.hoverRadius ?? 80,
          beamApproachDuration: 1500,
          hoverDistance: overrides.hoverRadius ?? 60,
          hoverOrbitSpeed: 0.001,
          trailLength: overrides.trailLength ?? 8,
          warpTrailLength: 20, // Longer trails for comet effect during warp
          beamEnabled: overrides.beamEnabled ?? true,
          beamIntensity: overrides.beamIntensity ?? 1.0,
          beamPulseSpeed: 0.008
      };
  }

  private createRendererConfig(overrides: Partial<AgentConfig>) {
      return {
          colors: this.config.colors,
          sizeMultiplier: overrides.size ?? 1,
          entranceDuration: 2000 / (overrides.warpSpeed ?? 1),
          exitDuration: 1500 / (overrides.warpSpeed ?? 1),
          beamEnabled: overrides.beamEnabled ?? true,
          beamWidthBase: 4 * (overrides.beamWidth ?? 1),
          beamCoreWidth: 1.5,
          impactRippleCount: 3,
          impactRippleSpeed: 0.02
      };
  }

  private reinitializeAgents(count: number) {
      this.agents.forEach(agent => {
          const sprite = this.agentSprites.get(agent.id);
          if (sprite) {
              gsap.killTweensOf(sprite);
              sprite.destroy({ children: true });
          }
      });
      this.agentSprites.clear();
      this.agents = [];
      this.initializeAgents(count);
  }

  private initializeAgents(count: number = 12) {
    const edges: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right'];
    for (let i = 0; i < count; i++) {
      const isHuman = i < count * this.config.humanRatio;
      const angle = (i / count) * Math.PI * 2;
      const radius = 300 + Math.random() * 400;
      const entranceEdge = edges[i % edges.length];
      const edgePos = this.logic.getEdgePosition(entranceEdge);
      
      const agent: AgentData = {
        id: `agent-${i}`,
        x: edgePos.x,
        y: edgePos.y,
        vx: 0,
        vy: 0,
        type: isHuman ? 'human' : 'ai',
        name: isHuman ? `Operator ${i + 1}` : `AI Unit ${i + 1}`,
        energy: 0.7 + Math.random() * 0.3,
        targetNodeId: null,
        isBeaming: false,
        beamProgress: 0,
        color: isHuman ? this.config.colors.human : this.config.colors.ai,
        size: isHuman ? 12 : 10,
        pulsePhase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        orbitCenterX: 0,
        orbitCenterY: 0,
        orbitRadius: radius,
        orbitAngle: angle,
        orbitSpeed: 0.0003 * (0.5 + Math.random()),
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: 0.002 * (0.8 + Math.random() * 0.4),
        trail: [],
        isEntering: true,
        isExiting: false,
        entranceProgress: 0,
        exitProgress: 0,
        entranceEdge,
        exitEdge: 'right',
        avoidanceVector: { x: 0, y: 0 },
        avoidanceStrength: 0,
        isApproaching: false,
        approachProgress: 0,
        approachOffset: { x: 0, y: 0 },
        beamIntensity: 0,
        beamPulsePhase: Math.random() * Math.PI * 2,
        isHovered: false,
        isSelected: false
      };

      agent.entranceEdgePosition = edgePos;
      this.agents.push(agent);
      this.agentSprites.set(agent.id, this.renderer.createVisual(agent));
      this.container.addChild(this.agentSprites.get(agent.id)!);
    }
  }

  updateAgents(delta: number, nodes: NodeData[]) {
    this.time += delta;

    // Check for idle timeout (5 minutes = 300000ms) and auto-exit
    const now = Date.now();
    this.agents.forEach(agent => {
        if (agent.idleStartTime && !agent.isEntering && !agent.isExiting) {
            const idleDuration = now - agent.idleStartTime;
            if (idleDuration >= 300000) { // 5 minutes
                this.exitAgent(agent);
            }
        }
    });

    // Get screen center and world scale for parallax calculation
    const screenCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
    const worldScale = this.container.worldTransform.a;

    this.agents.forEach(agent => {
        this.logic.update(agent, delta, this.time, nodes);
        const sprite = this.agentSprites.get(agent.id);
        if (sprite) this.renderer.updateVisual(agent, sprite, this.time, screenCenter, worldScale);
    });
    this.renderer.renderTrails(this.trailGraphics, this.agents, screenCenter, worldScale);
    this.renderer.renderBeams(this.beamGraphics, this.agents, nodes, this.time, screenCenter, worldScale);
  }

  private exitAgent(agent: AgentData) {
      agent.isExiting = true;
      agent.exitProgress = 0;
      agent.exitStartPosition = { x: agent.x, y: agent.y };
      agent.exitEdgePosition = this.logic.getEdgePosition(agent.exitEdge);
      // Clear idle state
      agent.idleStartTime = undefined;
      agent.lastTargetNodeId = undefined;
      this.setAgentTarget(agent.id, null);
  }

  // Public Control API
  setAgentTarget(agentId: string, nodeId: string | number | null) {
      const agent = this.agents.find(a => a.id === agentId);
      if (!agent || agent.isEntering || agent.isExiting) return;

      // If clearing target and agent was beaming, save the last target for idle behavior
      if (!nodeId && agent.targetNodeId && agent.isBeaming) {
          agent.lastTargetNodeId = agent.targetNodeId;
          agent.idleStartTime = Date.now();
      }

      agent.targetNodeId = nodeId;

      if (nodeId) {
          agent.isApproaching = true;
          agent.approachProgress = 0;
          agent.isBeaming = false;
          agent.beamProgress = 0;
          agent.beamIntensity = 0;
          // Clear idle state when getting a new target
          agent.idleStartTime = undefined;
          // Clear trail to prevent artifacts when starting approach
          agent.trail = [];
          agent.approachStartPosition = null;
          agent.hasReachedApproach = false;
      } else {
          agent.isApproaching = false;
          agent.isBeaming = false;
          agent.beamProgress = 0;
          agent.beamIntensity = 0;
          agent.approachStartPosition = null;
      }
  }

  setRandomTargets(nodes: NodeData[]) {
      const available = nodes.filter(n => n.type === 'task' || n.type === 'project');
      if (available.length === 0) return;
      this.agents.forEach(agent => {
          if (!agent.isEntering && !agent.isExiting) {
              this.setAgentTarget(agent.id, Math.random() > 0.3 ? available[Math.floor(Math.random() * available.length)].id : null);
          }
      });
  }

  clearAllTargets() {
      this.agents.forEach(a => this.setAgentTarget(a.id, null));
  }

  exitRandomAgents(count: number = 3) {
      const available = this.agents.filter(a => !a.isEntering && !a.isExiting).sort(() => Math.random() - 0.5);
      available.slice(0, count).forEach(a => this.exitAgent(a));
  }

  exitAllAgents() {
    this.exitRandomAgents(this.agents.length);
  }

  // Agent interaction methods
  hitTestAgent(screenX: number, screenY: number): string | null {
    // Convert screen coordinates to world coordinates using the container's world transform
    const worldTransform = this.container.worldTransform;
    const worldX = (screenX - worldTransform.tx) / worldTransform.a;
    const worldY = (screenY - worldTransform.ty) / worldTransform.d;

    // Get screen center and world scale for parallax calculation
    const screenCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
    const worldScale = worldTransform.a;

    const hitRadius = 30; // Slightly larger than visual size for better UX
    let closestAgent: AgentData | null = null;
    let closestDist = Infinity;
    
    for (const agent of this.agents) {
      // Calculate parallax offset for hit testing
      const parallaxOffset = this.renderer.calculateParallaxOffset(agent, screenCenter, worldScale);
      const agentX = agent.x + parallaxOffset.x;
      const agentY = agent.y + parallaxOffset.y;

      const dx = agentX - worldX;
      const dy = agentY - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < hitRadius && dist < closestDist) {
        closestDist = dist;
        closestAgent = agent;
      }
    }
    
    return closestAgent ? closestAgent.id : null;
  }

  setAgentHovered(agentId: string | null) {
    this.agents.forEach(agent => {
      agent.isHovered = agent.id === agentId;
    });
  }

  setAgentSelected(agentId: string | null) {
    this.agents.forEach(agent => {
      agent.isSelected = agent.id === agentId;
    });
  }

  getHoveredAgent(): AgentData | null {
    return this.agents.find(a => a.isHovered) || null;
  }

  getSelectedAgent(): AgentData | null {
    return this.agents.find(a => a.isSelected) || null;
  }

  destroy() {
      this.agentSprites.forEach(s => { gsap.killTweensOf(s); s.destroy(); });
      this.agentSprites.clear();
      this.container.destroy({ children: true });
  }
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
  [key: string]: string | number | boolean | object | null | undefined;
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

export interface BackgroundConfig {
  enabled: boolean;
  speed: number;
  opacity: number;
  nebulaDensity: number;
}

export interface ParallaxConfig {
  enabled: boolean;
  strength: number; // How much z-depth affects visual position (0-10)
  scaleStrength: number; // How much z-depth affects scale (0-10)
  nodeDepthEnabled: boolean; // Enable parallax for nodes
  agentDepthEnabled: boolean; // Enable parallax for agents
  groupDepthEnabled: boolean; // Enable parallax for groups
  edgeDepthEnabled: boolean; // Enable parallax for edges
}

export type LayerType = 'agents' | 'nodes' | 'edges' | 'groups';

export interface GraphLayer {
  type: LayerType;
  label: string;
  visible: boolean;
}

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

type TabId = 'visuals' | 'camera' | 'agents' | 'physics';

export const GraphInspector: React.FC<GraphInspectorProps> = (props) => {
    const [activeTab, setActiveTab] = useState<TabId>('visuals');

    const store = useGraphStore(state => ({
        cardScale: state.cardScale,
        setCardScale: state.setCardScale,
        backgroundConfig: state.backgroundConfig,
        setBackgroundConfig: state.setBackgroundConfig,
        cameraConfig: state.cameraConfig,
        setCameraConfig: state.setCameraConfig,
        agentConfig: state.agentConfig,
        setAgentConfig: state.setAgentConfig,
        parallaxConfig: state.parallaxConfig,
        setParallaxConfig: state.setParallaxConfig,
        assignRandomTargets: state.assignRandomTargets,
        clearAllTargets: state.clearAllTargets,
        exitRandomAgents: state.exitRandomAgents,
        exitAllAgents: state.exitAllAgents
    }));

    const tabs = [
        { id: 'visuals', icon: Eye, label: 'Visuals' },
        { id: 'camera', icon: Video, label: 'Camera' },
        { id: 'agents', icon: Bot, label: 'Agents' },
        { id: 'physics', icon: Activity, label: 'Physics' },
    ] as const;

    return (
        <div className={`fixed z-50 bg-[#0f1217]/95 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
            bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
            ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
            md:h-[80vh] md:w-[380px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
            ${props.isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
        `}>
            {/* Mobile Drag Handle */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5 rounded-t-3xl md:rounded-t-2xl">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Sliders size={14} className="text-graph-teal" /> 
                    Graph Inspector
                </h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            {/* Main Body with Sidebar */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0">
                {/* Sidebar Tabs */}
                <div className="
                    bg-black/20 shrink-0 flex items-center
                    /* Mobile: Horizontal Top */
                    w-full flex-row border-b border-white/5 justify-evenly py-2 px-2 gap-1
                    /* Desktop: Vertical Left */
                    md:w-14 md:flex-col md:border-r md:border-b-0 md:justify-start md:py-4 md:gap-3
                ">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as TabId)}
                            className={`p-2 md:p-2.5 rounded-xl transition-all duration-200 group relative ${
                                activeTab === tab.id 
                                ? 'bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.1)]' 
                                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                            }`}
                        >
                            <tab.icon size={20} strokeWidth={1.5} />
                            {/* Tooltip */}
                            <div className="hidden md:block absolute left-full ml-3 px-2 py-1 bg-black/90 border border-white/10 rounded text-[9px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
                                {tab.label}
                            </div>
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-gradient-to-b from-transparent to-black/20">
                    <div className="p-5 space-y-6">
                        
                        {/* VISUALS TAB */}
                        <div className={activeTab === 'visuals' ? 'block space-y-6' : 'hidden'}>
                            <VisualPanel 
                                isTunnelVisionEnabled={props.isTunnelVisionEnabled} 
                                toggleTunnelVision={props.toggleTunnelVision} 
                                backgroundConfig={store.backgroundConfig} 
                                setBackgroundConfig={store.setBackgroundConfig} 
                            />
                            
                            <div className="h-px bg-white/5" />
                            
                            <ParallaxPanel 
                                parallaxConfig={store.parallaxConfig} 
                                setParallaxConfig={store.setParallaxConfig} 
                            />
                            
                            <div className="h-px bg-white/5" />
                            
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Card Scale</label>
                                </div>
                                <PhysicsSlider label="Mini Card" value={store.cardScale.mini} min={0.5} max={2.0} step={0.1} onChange={(v) => store.setCardScale({ mini: v })} />
                                <PhysicsSlider label="Full Card" value={store.cardScale.full} min={0.5} max={2.0} step={0.1} onChange={(v) => store.setCardScale({ full: v })} />
                            </div>
                        </div>

                        {/* CAMERA TAB */}
                        <div className={activeTab === 'camera' ? 'block' : 'hidden'}>
                            <CameraPanel 
                                cameraConfig={store.cameraConfig} 
                                setCameraConfig={store.setCameraConfig} 
                            />
                        </div>

                        {/* AGENTS TAB */}
                        <div className={activeTab === 'agents' ? 'block' : 'hidden'}>
                            <AgentPanel {...store} />
                        </div>

                        {/* PHYSICS TAB */}
                        <div className={activeTab === 'physics' ? 'block space-y-6' : 'hidden'}>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Rendering Engine</label>
                                </div>
                                <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-xl border border-white/5">
                                    <button 
                                        onClick={() => props.setRenderMode('react')} 
                                        className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${props.renderMode === 'react' ? 'bg-graph-teal text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        <Cpu size={12} /> REACT
                                    </button>
                                    <button 
                                        onClick={() => props.setRenderMode('pixi')} 
                                        className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${props.renderMode === 'pixi' ? 'bg-graph-amber text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        <Zap size={12} /> GPU / PIXI
                                    </button>
                                </div>
                            </div>
                            
                            <div className="h-px bg-white/5" />
                            
                            <PhysicsPanel 
                                physics={props.physics} 
                                handlePhysicsChange={props.handlePhysicsChange} 
                                resetPhysics={props.resetPhysics} 
                            />
                        </div>

                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center rounded-b-2xl">
                Workforce Graph v2.0 • WebGL + PixiJS
            </div>
        </div>
    );
};
```

## File: src/engine/systems/CameraSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { ZoomLevelDef, NodeData, EdgeData } from '../../types';
import { ZOOM_LEVELS } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { EVENTS } from '../core/events';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

export class CameraSystem extends BaseSystem {
    public worldContainer: PIXI.Container;
    private app: PIXI.Application;

    currentZoom: number = 0.5;
    lastLevelName = '';

    trackingNodeId: string | number | null = null;
    trackingBounds: { nodeIds: (string | number)[], edges: EdgeData[] } | null = null;

    // Store the zoom level before focusing for restoration on defocus
    private preFocusZoom: number | null = null;

    // GSAP Ticker reference for tracking
    private tickListener: ((time: number, deltaTime: number, frame: number) => void) | null = null;
    private getNodePos: ((id: string | number) => {x: number, y: number} | undefined) | null = null;
    private getAllNodes: (() => NodeData[]) | null = null;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, bus: SignalBus) {
        super(bus);
        this.app = app;
        this.worldContainer = worldContainer;
        this.bindEvents();
    }

    private bindEvents() {
        this.bus.on(EVENTS.CAMERA.PAN, (dx: number, dy: number) => {
            this.worldContainer.x += dx;
            this.worldContainer.y += dy;
        });

        this.bus.on(EVENTS.CAMERA.ZOOM_SET, (zoom: number, x: number, y: number, immediate: boolean) => {
            if (immediate) {
                this.setZoomImmediate(zoom, x, y);
            } else {
                this.setZoom(zoom, x, y);
            }
        });

        this.bus.on(EVENTS.CAMERA.ZOOM_SCALE, (factor: number, x: number, y: number) => {
            this.setZoom(this.currentZoom * factor, x, y);
        });

        this.bus.on(EVENTS.CAMERA.ZOOM_STEP, (x: number, y: number, dir: 1 | -1) => {
            this.handleZoomStep(x, y, dir);
        });

        this.bus.on(EVENTS.CAMERA.MOMENTUM, (vx: number, vy: number) => {
            const friction = useGraphStore.getState().cameraConfig?.panFriction || 0.92;
            this.throwMomentum(vx, vy, friction);
        });

        this.bus.on(EVENTS.CAMERA.STOP_TRACKING, () => {
            this.stopTracking();
        });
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
                this.updateWorldTransform(centerX, centerY, worldPointX, worldPointY);
                this.syncZoomLevel();
            }
        });
    }

    // Optimized for direct manipulation (pinch)
    setZoomImmediate(zoom: number, centerX: number, centerY: number) {
        const newZoom = Math.max(0.1, Math.min(5, zoom));
        // Calculate pivot based on current transform
        const worldPointX = (centerX - this.worldContainer.x) / this.currentZoom;
        const worldPointY = (centerY - this.worldContainer.y) / this.currentZoom;
        
        this.currentZoom = newZoom;
        this.updateWorldTransform(centerX, centerY, worldPointX, worldPointY);
        this.syncZoomLevel();
    }

    private updateWorldTransform(centerX: number, centerY: number, worldPointX: number, worldPointY: number) {
        this.worldContainer.scale.set(this.currentZoom);
        this.worldContainer.x = centerX - worldPointX * this.currentZoom;
        this.worldContainer.y = centerY - worldPointY * this.currentZoom;
    }

    private handleZoomStep(x: number, y: number, dir: 1 | -1) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        let targetZoom = this.currentZoom;
        
        if (dir === 1) {
            if (idx < levels.length - 1) {
                const next = levels[idx + 1];
                targetZoom = (next.min + next.max) / 2;
            } else {
                targetZoom = this.currentZoom * 1.5;
            }
        } else {
            if (idx > 0) {
                const prev = levels[idx - 1];
                targetZoom = (prev.min + prev.max) / 2;
            } else {
                targetZoom = this.currentZoom * 0.7;
            }
        }
        this.setZoom(targetZoom, x, y);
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

    fitToFocusedNode(nodeId: string | number, nodes: NodeData[], edges: EdgeData[]) {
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
            
            // Store current zoom before focusing (only if not already tracking)
            if (this.trackingNodeId === null) {
                this.preFocusZoom = this.currentZoom;
            }
            
            // CINEMATIC ZOOM IN: Slight zoom in (8%) with smooth easing
            const focusZoom = (this.preFocusZoom || this.currentZoom) * 1.08;
            this.animateCameraZoom(focusZoom, 0.8, "power3.out");
            
            this.trackingNodeId = nodeId;
            
            // Start ticker if not running
            if (!this.tickListener) {
                this.tickListener = this.updateTracking.bind(this);
                gsap.ticker.add(this.tickListener);
            }
        } else {
            // On defocus: restore to pre-focus zoom level with smooth easing
            if (this.preFocusZoom !== null) {
                this.animateCameraZoom(this.preFocusZoom, 0.6, "power3.inOut");
                this.preFocusZoom = null;
            }
            this.stopTracking();
        }
    }
    
    /**
     * Animate camera zoom with specified duration and easing
     * Creates a smooth, cinematic zoom effect
     */
    private animateCameraZoom(targetZoom: number, duration: number, ease: string) {
        // Stop any existing zoom tweens to avoid conflicts
        gsap.killTweensOf(this, 'currentZoom');
        gsap.killTweensOf(this.worldContainer, 'x');
        gsap.killTweensOf(this.worldContainer, 'y');
        
        gsap.to(this, {
            currentZoom: targetZoom,
            duration: duration,
            ease: ease,
            onUpdate: () => {
                this.worldContainer.scale.set(this.currentZoom);
                this.syncZoomLevel();
            }
        });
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

    registerAllNodesGetter(fn: () => NodeData[]) {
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

    throwMomentum(vx: number, vy: number, friction: number = 0.92) {
        this.stopTracking();
        const decay = Math.max(0.01, Math.min(0.99, friction));
        const distanceMult = 1 / (1 - decay);
        const duration = Math.log(0.01) / Math.log(decay) / 60;
        gsap.to(this.worldContainer, {
            x: `+=${vx * distanceMult}`,
            y: `+=${vy * distanceMult}`,
            duration: Math.min(duration, 2.0),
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

    /**
     * Converts world coordinates to screen coordinates
     */
    worldToScreen(worldX: number, worldY: number): { x: number, y: number } {
        const scale = this.worldContainer.scale.x;
        return {
            x: worldX * scale + this.worldContainer.x,
            y: worldY * scale + this.worldContainer.y
        };
    }

    /**
     * Converts world coordinates to Normalized Device Coordinates (-1 to 1) relative to screen center.
     * Used for parallax calculations.
     */
    worldToNDC(worldX: number, worldY: number): { x: number, y: number } {
        const screen = this.worldToScreen(worldX, worldY);
        const cx = this.app.screen.width / 2;
        const cy = this.app.screen.height / 2;
        return {
            x: (screen.x - cx) / cx,
            y: (screen.y - cy) / cy
        };
    }

    isBoundsTrackingActive(): boolean {
        return this.trackingBounds !== null;
    }

    setPosition(worldX: number, worldY: number) {
        this.stopTracking();
        const screenW = this.app.screen.width;
        const screenH = this.app.screen.height;
        
        // Center the world coordinate: T = Center - World * Scale
        const targetX = (screenW / 2) - worldX * this.currentZoom;
        const targetY = (screenH / 2) - worldY * this.currentZoom;
        
        gsap.to(this.worldContainer, {
            x: targetX,
            y: targetY,
            duration: 0.5,
            ease: "power2.out"
        });
    }
}
```

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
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

// Extended type definitions for PIXI.Container with custom properties
interface NodeSprite extends PIXI.Container {
    nodeData: NodeData;
    nodeIndex: number;
    isHiding?: boolean;
    _lastParallaxScale?: number;
}

interface GuideSprite extends PIXI.Container {
    targetId?: string | number;
    targetIndex?: number;
    sourceIndex?: number;
}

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

export class RenderSystem extends BaseSystem {
    // Containers & Graphics
    app: PIXI.Application;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    focusedNodesContainer: PIXI.Container;
    guidesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    focusedEdgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    focusedEdgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;

    // Visual State
    nodeSprites: NodeSprite[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';
    cardScale: CardScaleConfig = { mini: 1.0, full: 1.0 };

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: NodeSprite | null = null;
    private hoveredNodeSprite: NodeSprite | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, GroupVisual> = new Map();

    // Guide/Navigation State
    private activeGuides: GuideSprite[] = [];
    private guidePool: GuideSprite[] = [];
    private onNavigate: ((targetId: string | number) => void) | null = null;

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;

    // 3D Parallax System
    private parallaxSystem: ParallaxSystem;

    // Filters
    private blurFilter: PIXI.BlurFilter;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container, bus: SignalBus, parallaxSystem: ParallaxSystem) {
        super(bus);
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;
        this.parallaxSystem = parallaxSystem;

        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.guidesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.focusedNodesContainer = new PIXI.Container();
        this.focusedEdgesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();

        this.edgesGraphics = new PIXI.Graphics();
        this.focusedEdgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();

        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.guidesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.focusedEdgesContainer);
        this.worldContainer.addChild(this.focusedNodesContainer);
        this.worldContainer.addChild(this.groupLabels);

        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
        this.focusedEdgesContainer.addChild(this.focusedEdgesGraphics);

        this.blurFilter = new PIXI.BlurFilter();
        this.blurFilter.strength = 5;
    }

    /**
     * Calculate z-depth for a node based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
    private calculateNodeZDepth(node: NodeData): number {
        // Base depth from heat (higher heat = closer)
        let depth = node.heat * 0.4;

        // Priority adds depth (higher priority = closer)
        depth += (node.priority / 10) * 0.3;

        // Progress adds depth (more complete = closer)
        depth += (node.progress / 100) * 0.2;

        // Type-based depth adjustment
        const typeDepthBonus: Record<NodeType, number> = {
            project: 0.1,
            task: 0.05,
            person: 0.15,
            milestone: 0.2,
            blocker: 0.25
        };
        depth += typeDepthBonus[node.type] || 0;

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, depth));
    }

    /**
     * Calculate parallax offset for a node based on its z-depth and camera position
     * Returns {x, y} offset in world coordinates
     */
    public calculateParallaxOffset(node: NodeData, cameraSystem: CameraSystem): { x: number; y: number } {
        if (!this.parallaxSystem.config.enabled || !this.parallaxSystem.config.nodeDepthEnabled) return { x: 0, y: 0 };

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        return this.parallaxSystem.getWorldOffset(
            node.x, 
            node.y, 
            zDepth, 
            cameraSystem.getWorldTransform(), 
            this.app.screen
        );
    }

    /**
     * Calculate scale multiplier based on z-depth
     * Nodes closer to camera appear larger
     */
    public calculateParallaxScale(node: NodeData): number {
        if (!this.parallaxSystem.config.enabled || !this.parallaxSystem.config.nodeDepthEnabled) return 1;

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        return this.parallaxSystem.getScale(zDepth, 4);
    }

    setNavigationHandler(handler: (targetId: string | number) => void) {
        this.onNavigate = handler;
    }

    private getGuideFromPool(): GuideSprite {
        let guide = this.guidePool.pop();
        if (!guide) {
            guide = new PIXI.Container() as GuideSprite;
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
                const targetId = guide!.targetId;
                if (this.onNavigate && targetId !== undefined) {
                    this.onNavigate(targetId);
                }
            });
        }
        guide.visible = true;
        guide.alpha = 0; // Fade in
        return guide;
    }

    private pendingNodes: { node: NodeData; index: number }[] = [];
    private isBatchProcessing = false;
    private batchSize = 10; // Process 10 nodes per frame

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.focusedNodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupVisuals.clear();
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        // Store nodes for batch processing instead of creating all at once
        this.pendingNodes = data.nodes.map((node, index) => ({ node, index }));
        this.isBatchProcessing = true;
        this.onHover = onHover;
    }

    private onHover: ((id: string | number | null) => void) | null = null;

    processBatch(): boolean {
        if (!this.isBatchProcessing || this.pendingNodes.length === 0) {
            this.isBatchProcessing = false;
            return false;
        }

        const batch = this.pendingNodes.splice(0, this.batchSize);
        batch.forEach(({ node, index }) => {
            const sprite = this.createNodeSprite(node, index, this.onHover!);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });

        return this.pendingNodes.length > 0;
    }

    createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void): NodeSprite {
        const container = new PIXI.Container() as NodeSprite;
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Start invisible/small for entrance animation
        container.scale.set(0);

        container.nodeData = node;
        container.nodeIndex = index;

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
        glowDot.fill({ color: (COLORS as Record<string, number>)[node.type], alpha: 0.6 });
        glowDot.circle(0, 0, 12);
        glowDot.fill({ color: (COLORS as Record<string, number>)[node.type], alpha: 0.9 });
        glowDot.label = 'glowDot';
        glowDot.visible = false;
        container.addChild(glowDot);

        // Level 3: Badge
        const badge = new PIXI.Container();
        const badgeGfx = new PIXI.Graphics();
        const badgeRadius = 24;
        const badgeColor = (COLORS as Record<string, number>)[node.type];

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

    animateHover(container: NodeSprite, isHovered: boolean) {
        // Don't animate hidden/hiding nodes
        if (container.isHiding) return;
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

    syncSprites(nodes: NodeData[], groupSystem?: GroupSystem) {
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const screen = this.app.screen;
        const { enabled, nodeDepthEnabled } = this.parallaxSystem.config;

        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];

                if (node.zDepth === undefined) {
                    node.zDepth = this.calculateNodeZDepth(node);
                }

                let parallaxX = 0, parallaxY = 0, parallaxScale = 1;

                if (enabled && nodeDepthEnabled) {
                    let zDepth = node.zDepth;
                    if (node.groupId && groupSystem) {
                        const group = groupSystem.computedGroups.get(node.groupId);
                        if (group && group.zDepth !== undefined) zDepth = group.zDepth;
                    }

                    const offset = this.parallaxSystem.getWorldOffset(node.x, node.y, zDepth, transform, screen);
                    parallaxX = offset.x;
                    parallaxY = offset.y;
                    parallaxScale = this.parallaxSystem.getScale(node.zDepth, 2);
                }

                sprite.x = node.x + parallaxX;
                sprite.y = node.y + parallaxY;
                
                // Apply parallax scale to all child elements for depth effect at all levels
                const heatDot = sprite.getChildByLabel('heatDot');
                const glowDot = sprite.getChildByLabel('glowDot');
                const badge = sprite.getChildByLabel('badge');
                const miniCard = sprite.getChildByLabel('miniCard');
                const fullCard = sprite.getChildByLabel('fullCard');

                // Apply scale to individual elements for depth effect at all levels
                if (heatDot) heatDot.scale.set(parallaxScale);
                if (glowDot) glowDot.scale.set(parallaxScale);
                if (badge) badge.scale.set(parallaxScale);
                if (miniCard) miniCard.scale.set(this.cardScale.mini * parallaxScale);
                if (fullCard) fullCard.scale.set(this.cardScale.full * parallaxScale);
            }
        });
    }

    updateVisibility(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            const sprite = this.nodeSprites[i];
            if (!sprite) return;

            const shouldBeVisible = !node._isHidden;

            if (shouldBeVisible) {
                if (!sprite.visible || sprite.isHiding) {
                    sprite.visible = true;
                    sprite.isHiding = false;
                    sprite.eventMode = 'static';
                    gsap.to(sprite.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(1.7)", overwrite: 'auto' });
                }
            } else {
                if (sprite.visible && !sprite.isHiding) {
                    sprite.isHiding = true;
                    sprite.eventMode = 'none'; // Disable interactions immediately
                    gsap.to(sprite.scale, {
                        x: 0, y: 0,
                        duration: 0.3,
                        ease: "power2.in",
                        overwrite: 'auto',
                        onComplete: () => { if (sprite.isHiding) sprite.visible = false; }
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

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: EdgeData[]) {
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

        const isFocusMode = selectedId !== null;
        const blurFilters = isFocusMode ? [this.blurFilter] : null;

        // Apply Blur to Background Layers
        this.groupsContainer.filters = blurFilters;
        this.edgesContainer.filters = blurFilters;
        this.nodesContainer.filters = blurFilters;
        this.groupLabels.filters = blurFilters;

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
                        if (targetNode._isHidden) return;

                        const guide = this.getGuideFromPool();
                        guide.targetIndex = targetIndex;
                        guide.targetId = targetNode.id;
                        guide.sourceIndex = index;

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

        // Sort nodes into focused/unfocused containers
        if (isFocusMode) {
            this.nodeSprites.forEach((sprite, index) => {
                // Keep connected nodes and hovered node sharp
                const isFocused = this.connectedNodes.has(index) || sprite === this.hoveredNodeSprite;
                
                if (isFocused) {
                    if (sprite.parent !== this.focusedNodesContainer) {
                        this.focusedNodesContainer.addChild(sprite);
                    }
                } else {
                    if (sprite.parent !== this.nodesContainer) {
                        this.nodesContainer.addChild(sprite);
                    }
                }
            });
        } else {
            // Reset: Move everything back to nodesContainer
            while (this.focusedNodesContainer.children.length > 0) {
                this.nodesContainer.addChild(this.focusedNodesContainer.children[0]);
            }
        }

        // Force update detail to refresh dimming state
        if (this.lastCameraSystem) {
            this.updateDetailLevel(this.lastCameraSystem, true);
        }
    }

    render(data: GraphData, groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        this.drawGroups(groupSystem, cameraSystem, isGroupingEnabled);
        this.drawEdges(data, cameraSystem, groupSystem); // Pass group system for parallax consistency
        this.syncGuides(data.nodes, groupSystem); // Pass group system for parallax consistency
        this.syncSprites(data.nodes, groupSystem); // Apply parallax effect with group system
        this.updateDetailLevel(cameraSystem);
    }

    resetNodeVisuals() {
        this.nodeSprites.forEach(sprite => {
            if (!sprite.visible || sprite.isHiding) return;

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

        // Cache camera transform for parallax calculations
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        const currentIds = new Set<string>();

        // 1. Sync Computed Groups -> Visuals (Enter & Update)
        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;
            currentIds.add(group.id);

            // Calculate and store z-depth if not already set
            if (group.zDepth === undefined) {
                group.zDepth = groupSystem.calculateGroupZDepth(group);
            }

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
            visual._color = group.color;
            visual._label = group.label;
            visual._count = group.nodes.length;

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

        // 3. Draw Active Visuals with Parallax
        this.groupVisuals.forEach((visual, id) => {
            if (visual.scale < 0.01) return;

            const group = groupSystem.computedGroups.get(id);
            if (!group) return;

            const color = visual._color || COLORS.project;
            const labelText = visual._label || id;
            const count = visual._count || 0;

            // Calculate parallax offset for group
            let parallaxX = 0;
            let parallaxY = 0;
            let parallaxScale = 1;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.groupDepthEnabled) {
                const zDepth = group.zDepth || 0.5;
                const screenX = visual.x * scale + transform.x;
                const screenY = visual.y * scale + transform.y;
                const distX = (screenX - centerX) / centerX;
                const distY = (screenY - centerY) / centerY;
                
                // Parallax offset (groups move differently based on depth)
                const offset = this.parallaxSystem.getOffset(distX, distY, zDepth);
                parallaxX = offset.x;
                parallaxY = offset.y;
                
                // Parallax scale (closer groups appear larger) - LIMITED to prevent overlapping
                // Use smaller multiplier (1 instead of 4) to keep groups from overlapping
                // Clamp to minimum 0.5 to prevent negative scale (mirroring effect)
                parallaxScale = this.parallaxSystem.getScale(zDepth, 1);
            }

            const r = visual.radius * visual.scale * parallaxScale;
            const alphaScale = visual.scale;

            const alpha = (zoomLevel.detail >= 4 ? 0.03 : 0.08) * alphaScale;
            const borderAlpha = (zoomLevel.detail >= 4 ? 0.08 : 0.2) * alphaScale;

            // Apply parallax offset to group position
            const groupX = visual.x + parallaxX;
            const groupY = visual.y + parallaxY;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(groupX, groupY, r);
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
            // Apply parallax offset to label position
            label.x = groupX;
            label.y = groupY - r - 20;
            label.text = `${labelText.toUpperCase()}\n${count}`;
            label.alpha = (zoomLevel.detail === 5 ? 0.15 : 0.9) * alphaScale;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem, groupSystem?: GroupSystem) {
        this.edgesGraphics.clear();
        this.focusedEdgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();
        const isFocusMode = this.selectedNodeSprite !== null;

        // Cache camera transform for performance
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if (source._isHidden || target._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && (this.selectedNodeSprite.nodeIndex === edge.source || this.selectedNodeSprite.nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && (this.hoveredNodeSprite.nodeIndex === edge.source || this.hoveredNodeSprite.nodeIndex === edge.target));

            const targetGraphics = (isHighlighted && isFocusMode) ? this.focusedEdgesGraphics : this.edgesGraphics;

            // Optimized parallax offset calculation (inline for performance)
            let sourceX = source.x;
            let sourceY = source.y;
            let targetX = target.x;
            let targetY = target.y;
            let avgZDepth = 0.5;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.edgeDepthEnabled) {
                // Use group's z-depth for parallax offset if node belongs to a group
                // This ensures edges stay consistent with group parallax
                let sourceZ = source.zDepth ?? this.calculateNodeZDepth(source);
                let targetZ = target.zDepth ?? this.calculateNodeZDepth(target);
                
                if (source.groupId && groupSystem) {
                    const sourceGroup = groupSystem.computedGroups.get(source.groupId);
                    if (sourceGroup && sourceGroup.zDepth !== undefined) {
                        sourceZ = sourceGroup.zDepth;
                    }
                }
                
                if (target.groupId && groupSystem) {
                    const targetGroup = groupSystem.computedGroups.get(target.groupId);
                    if (targetGroup && targetGroup.zDepth !== undefined) {
                        targetZ = targetGroup.zDepth;
                    }
                }
                
                const sourceScreenX = source.x * scale + transform.x;
                const sourceScreenY = source.y * scale + transform.y;
                const targetScreenX = target.x * scale + transform.x;
                const targetScreenY = target.y * scale + transform.y;
                
                const sourceDistX = (sourceScreenX - centerX) / centerX;
                const sourceDistY = (sourceScreenY - centerY) / centerY;
                const targetDistX = (targetScreenX - centerX) / centerX;
                const targetDistY = (targetScreenY - centerY) / centerY;
                
                const sourceOffset = this.parallaxSystem.getOffset(sourceDistX, sourceDistY, sourceZ);
                const targetOffset = this.parallaxSystem.getOffset(targetDistX, targetDistY, targetZ);

                sourceX = source.x + sourceOffset.x;
                sourceY = source.y + sourceOffset.y;
                targetX = target.x + targetOffset.x;
                targetY = target.y + targetOffset.y;

                // Calculate average z-depth for edge styling
                avgZDepth = (sourceZ + targetZ) / 2;
            }

            // Adjust alpha and width based on z-depth (closer = more visible)
            const depthAlpha = 0.5 + avgZDepth * 0.5;
            const depthWidth = 1 + avgZDepth * 0.5;

            const alpha = isHighlighted ? 0.8 * depthAlpha : (level.detail <= 2 ? 0.15 * depthAlpha : 0.3 * depthAlpha);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 * depthWidth : depthWidth;

            targetGraphics.moveTo(sourceX, sourceY);
            targetGraphics.lineTo(targetX, targetY);
            targetGraphics.stroke({ color, width, alpha });
        });
    }

    private syncGuides(nodes: NodeData[], groupSystem?: GroupSystem) {
        if (this.activeGuides.length === 0) return;

        const offsetDist = 90; // Increased distance from center

        // Cache camera transform for performance
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        this.activeGuides.forEach(guide => {
            const source = nodes[guide.sourceIndex!];
            const target = nodes[guide.targetIndex!];

            if (!source || !target) return;

            const angle = Math.atan2(target.y - source.y, target.x - source.x);

            // Calculate parallax offset for source node (guides should stick to the edge line)
            let sourceX = source.x;
            let sourceY = source.y;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.edgeDepthEnabled) {
                // Use group's z-depth for parallax offset if node belongs to a group
                let sourceZ = source.zDepth ?? this.calculateNodeZDepth(source);
                
                if (source.groupId && groupSystem) {
                    const sourceGroup = groupSystem.computedGroups.get(source.groupId);
                    if (sourceGroup && sourceGroup.zDepth !== undefined) {
                        sourceZ = sourceGroup.zDepth;
                    }
                }
                
                const sourceScreenX = source.x * scale + transform.x;
                const sourceScreenY = source.y * scale + transform.y;
                
                const sourceDistX = (sourceScreenX - centerX) / centerX;
                const sourceDistY = (sourceScreenY - centerY) / centerY;
                
                const sourceOffset = this.parallaxSystem.getOffset(sourceDistX, sourceDistY, sourceZ);

                sourceX = source.x + sourceOffset.x;
                sourceY = source.y + sourceOffset.y;
            }

            guide.x = sourceX + Math.cos(angle) * offsetDist;
            guide.y = sourceY + Math.sin(angle) * offsetDist;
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

    /**
     * Perform a hit test against all nodes, accounting for current camera and parallax
     */
    public hitTest(x: number, y: number, nodes: NodeData[], cameraSystem: CameraSystem): string | number | null {
        const t = cameraSystem.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;

        const level = cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const hitPadding = NODE_HIT_RADII.PADDING;

        for (let i = nodes.length - 1; i >= 0; i--) {
            const node = nodes[i];
            if (node._isHidden) continue;

            // Calculate parallax offset for hit testing
            const parallaxOffset = this.calculateParallaxOffset(node, cameraSystem);
            const nodeX = node.x + parallaxOffset.x;
            const nodeY = node.y + parallaxOffset.y;

            const dx = wx - nodeX;
            const dy = wy - nodeY;

            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) return node.id;
            } else {
                const dim = detail === 4 ? CARD_DIMENSIONS.MINI : CARD_DIMENSIONS.FULL;
                const s = detail === 4 ? this.cardScale.mini : this.cardScale.full;
                const hw = (dim.w * s) / 2 + hitPadding;
                const hh = (dim.h * s) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) return node.id;
            }
        }
        return null;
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
import { GraphOverlay } from './GraphOverlay';
import { SearchBar } from './SearchBar';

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

    // Engine reference is managed via store subscription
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
                        !n._isHidden &&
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
                    // Calculate parallax offset for 3D effect
                    const parallaxOffset = engine.renderSystem.calculateParallaxOffset(node, engine.cameraSystem);
                    const parallaxScale = engine.renderSystem.calculateParallaxScale(node);

                    // Base position with parallax offset
                    const baseX = node.x + parallaxOffset.x;
                    const baseY = node.y + parallaxOffset.y;
                    const baseTransform = `translate(${baseX}px, ${baseY}px)`;

                    let opacity = '0.15';
                    // Base visibility logic: Highlight connected nodes, dim others
                    const isFocused = engine.isNodeFocusedByIndex(index);
                    opacity = isFocused ? '1' : '0.2'; // Slightly brighter dim to allow vignette to do the work

                    if (refs.mini) {
                        refs.mini.style.transform = `${baseTransform} scale(${miniScale * parallaxScale})`;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = `${baseTransform} scale(${fullScale * parallaxScale})`;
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
                    {/* Search Bar - Top Left (Desktop) / Top Center (Mobile) */}
                    <SearchBar />

                    {/* Main Dock and Panels (Highest Priority) */}
                    <GraphControls />
                    
                    {/* Navigation Layer (Fade out when panels open on mobile) */}
                    <ZoomControls />

                    <div className="fixed top-0 right-0 p-4 z-50 pointer-events-auto">
                        <DevTools />
                    </div>

                    {/* Minimap Wrapper */}
                    <div className="fixed z-[100] top-6 right-6 pointer-events-auto">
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
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig, AgentConfig, ParallaxConfig, GraphLayer, LayerType } from '../types';
import { ZOOM_LEVELS, DEFAULT_CAMERA_CONFIG, DEFAULT_PARALLAX_CONFIG } from '../utils/constants';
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

  layers: [
    { type: 'agents', label: 'Agents', visible: true },
    { type: 'nodes', label: 'Nodes', visible: true },
    { type: 'edges', label: 'Connections', visible: true },
    { type: 'groups', label: 'Groups', visible: true },
  ],

  toggleLayer: (type) => {
    set(state => ({
      layers: state.layers.map(l => l.type === type ? { ...l, visible: !l.visible } : l)
    }));
    withEngine(get, (e) => e.updateLayerConfig(get().layers));
  },

  moveLayer: (type, direction) => {
    const state = get();
    const index = state.layers.findIndex(l => l.type === type);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === state.layers.length - 1) return;

    const newLayers = [...state.layers];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newLayers[index], newLayers[swapIndex]] = [newLayers[swapIndex], newLayers[index]];
    
    set({ layers: newLayers });
    withEngine(get, (e) => e.updateLayerConfig(newLayers));
  },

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

  backgroundConfig: {
    enabled: true,
    speed: 1.0,
    opacity: 1.0,
    nebulaDensity: 0.5
  },

  setBackgroundConfig: (config) => {
    set((state) => ({ backgroundConfig: { ...state.backgroundConfig, ...config } }));
    withEngine(get, (e) => e.updateBackgroundConfig(get().backgroundConfig));
  },

  cameraConfig: DEFAULT_CAMERA_CONFIG,

  setCameraConfig: (input) => {
    set((state) => {
      const newConfig = typeof input === 'function' ? input(state.cameraConfig) : input;
      // Deep merge for panning object to prevent overwrites
      let panning = state.cameraConfig.panning;
      if (newConfig.panning) {
          panning = { ...panning, ...newConfig.panning };
      }
      
      const merged = { 
          ...state.cameraConfig, 
          ...newConfig,
          panning 
      };
      return { cameraConfig: merged };
    });
    withEngine(get, (e) => e.updateCameraConfig(get().cameraConfig));
  },

  agentConfig: {
    enabled: true,
    count: 12,

    // === MOVEMENT ===
    speed: 1.5,
    acceleration: 0.8,
    deceleration: 0.9,
    turnSpeed: 0.15,
    orbitSpeed: 1.0,
    orbitRadius: 1.0,
    orbitTilt: 0.3,
    orbitVariation: 0.2,

    // === VISUAL ===
    size: 1.0,
    sizeVariation: 0.2,
    glowIntensity: 1.0,
    glowSize: 1.0,
    trailLength: 8,
    trailWidth: 1.0,
    trailFade: 0.85,
    pulseSpeed: 1.0,

    // === COLLISION AVOIDANCE ===
    avoidanceRadius: 150,
    avoidanceStrength: 1.0,
    avoidanceSmoothing: 0.9,
    separationWeight: 1.5,
    alignmentWeight: 0.5,
    cohesionWeight: 0.3,

    // === LASER BEAMING ===
    beamEnabled: true,
    beamIntensity: 1.0,
    beamWidth: 1.0,
    beamRange: 150,
    beamPulseSpeed: 1.0,
    beamColorShift: 0.3,
    approachSpeed: 2.0,
    approachCurve: 0.5,
    hoverSpeed: 0.8,
    hoverRadius: 60,
    hoverJitter: 0.3,

    // === ENTRANCE/EXIT (WARP) ===
    warpSpeed: 1.0,
    warpCurve: 0.6,
    entranceSpread: 200,
    exitSpread: 200,
    cometTrailLength: 20,
    cometGlowIntensity: 2.0,

    // === IDLE BEHAVIOR ===
    idleTimeout: 300,           // 5 minutes in seconds
    idleOrbitSpeed: 0.5,
    idleOrbitRadius: 120,
    idleWander: 0.2,

    // === AGENT TYPES ===
    humanRatio: 0.5,
    humanSpeedBonus: 1.2,
    aiSpeedBonus: 1.0,
    humanColor: '#3b82f6',
    aiColor: '#10b981',

    // === FORMATION ===
    formationType: 'swarm',
    formationTightness: 0.7,
    formationSpeed: 0.9,

    // === INTERACTION ===
    hoverScale: 1.3,
    selectedScale: 1.5,
    hitRadius: 30
  },

  setAgentConfig: (config) => {
    set((state) => ({ agentConfig: { ...state.agentConfig, ...config } }));
    withEngine(get, (e) => e.updateAgentConfig(get().agentConfig));
  },

  parallaxConfig: DEFAULT_PARALLAX_CONFIG,

  setParallaxConfig: (config) => {
    set((state) => ({ parallaxConfig: { ...state.parallaxConfig, ...config } }));
    withEngine(get, (e) => e.updateParallaxConfig(get().parallaxConfig));
  },

  // Agent Demo Actions
  assignRandomTargets: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.setRandomTargets(e.graphData.nodes);
      }
    });
  },

  clearAllTargets: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.clearAllTargets();
      }
    });
  },

  exitRandomAgents: (count = 3) => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.exitRandomAgents(count);
      }
    });
  },

  exitAllAgents: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.exitAllAgents();
      }
    });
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
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig, AgentConfig, ParallaxConfig, GraphLayer } from '../types';
import { CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Core
import { SignalBus } from './core/SignalBus';
import { EVENTS } from './core/events';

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

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    
    // Core
    bus: SignalBus;

    // Systems
    groupSystem: GroupSystem;
    physicsSystem: PhysicsSystem;
    backgroundSystem: BackgroundSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    agentSystem: AgentSystem;
    parallaxSystem: ParallaxSystem;
    filterEngine: FilterEngine;

    // Data & Config
    graphData: GraphData;
    physicsConfig: PhysicsConfig;
    groupingField: GroupingField = 'groupId';
    isGroupingEnabled: boolean = true;
    cameraConfig: CameraConfig;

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
        this.cameraConfig = state.cameraConfig;

        // Initialize Core
        this.bus = new SignalBus();

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.backgroundSystem = new BackgroundSystem(this.app);
        this.parallaxSystem = new ParallaxSystem(this.bus);
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer, this.bus);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer, this.bus, this.parallaxSystem);
        this.agentSystem = new AgentSystem(this.app, this.bus);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);
        this.agentSystem.updateConfig(state.agentConfig);

        if (this.agentSystem.agentRenderer) {
            this.agentSystem.agentRenderer.setParallaxSystem(this.parallaxSystem);
        }

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.bus,
            this.hitTestNode.bind(this),
            () => ({ x: this.worldContainer.x, y: this.worldContainer.y, zoom: this.cameraSystem.currentZoom }),
            this.hitTestAgent.bind(this)
        );
        this.inputSystem.updateConfig(this.cameraConfig);

        // Restore Tunnel Vision state if active
        if (state.isTunnelVisionEnabled) {
            this.setTunnelVision(true);
            if (state.selectedNodeId) {
                this.cameraSystem.trackNode(state.selectedNodeId);
            }
        }

        // Apply initial background config
        this.backgroundSystem.updateConfig(state.backgroundConfig);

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
            background: 0x000000,
            resizeTo: this.container,
            antialias: true,
            resolution: window.devicePixelRatio, // Don't force higher resolution
            autoDensity: true,
            powerPreference: 'high-performance',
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
        
        this.backgroundSystem.init(this.app.screen.width, this.app.screen.height);
        this.app.stage.addChildAt(this.backgroundSystem.container, 0);

        // Agent System Setup
        // We want agents to be part of the world (move with camera) but ALWAYS on top of nodes.
        // We enable sorting on worldContainer and give agents a high z-index.
        this.worldContainer.sortableChildren = true;
        this.worldContainer.addChild(this.agentSystem.container);
        
        // Initial Layer Apply
        this.updateLayerConfig(useGraphStore.getState().layers);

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

        // Process initial batch of nodes
        this.renderSystem.processBatch();

        window.addEventListener('resize', () => {
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
                this.backgroundSystem.resize(this.app.screen.width, this.app.screen.height);
            }
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;

            // Process batch node creation if pending
            this.renderSystem.processBatch();

            this.stepPhysics();

            const autoPan = this.inputSystem.processAutoPan(this.app.screen.width, this.app.screen.height);

            if (Math.abs(autoPan.x) > 0.01 || Math.abs(autoPan.y) > 0.01) {
                // Manual pan overrides other movements
                this.cameraSystem.pan(autoPan.x, autoPan.y);
            }

            // 2. Update Background (Parallax)
            const worldTransform = this.cameraSystem.getWorldTransform();
            this.backgroundSystem.update(-worldTransform.x / worldTransform.scale, -worldTransform.y / worldTransform.scale, worldTransform.scale);

            // 3. Update Agents (floating fleet)
            // Use deltaMS for smoother animation regardless of FPS
            const delta = this.app.ticker.deltaMS / 16.67; // Normalize to ~60fps
            this.agentSystem.updateAgents(delta, this.graphData.nodes);

            // 4. Render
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
        this.bus.emit(EVENTS.GRAPH.DATA_SET, data);
        this.lastVisibleNodeIds = null; // Reset cache on new data
        this.filterEngine.setData(data);
        this.graphData.nodes.forEach(node => {
            if (typeof node.vx === 'undefined') node.vx = 0;
            if (typeof node.vy === 'undefined') node.vy = 0;
            node.isSleeping = false;
            node._isHidden = false;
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

        // Reduced from 150 to 10 to prevent startup lag/freezing.
        // The rest of the stabilization will happen visually.
        for (let i = 0; i < 10; i++) {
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

        this.graphData.nodes.forEach(n => n.isSleeping = false);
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
            this.graphData.nodes.forEach(n => n.isSleeping = false);
        }
    }

    updateCameraConfig(config: CameraConfig) {
        this.cameraConfig = config;
        this.inputSystem.updateConfig(config);
    }

    updateCardScale(scale: CardScaleConfig) {
        this.renderSystem.updateCardScale(scale);
    }

    updateAgentConfig(config: AgentConfig) {
        // Handle enabled state change
        if (config.enabled !== undefined) {
            this.agentSystem.container.visible = config.enabled;
        }
        this.agentSystem.updateConfig(config);
    }

    updateBackgroundConfig(config: import('../types').BackgroundConfig) {
        this.backgroundSystem.updateConfig(config);
    }

    updateParallaxConfig(config: ParallaxConfig) {
        this.parallaxSystem.updateConfig(config);
    }

    updateLayerConfig(layers: GraphLayer[]) {
        // Map layer types to their respective containers
        const containerMap: Record<string, PIXI.Container[]> = {
            'agents': [this.agentSystem.container],
            'nodes': [
                this.renderSystem.nodesContainer, 
                this.renderSystem.focusedNodesContainer
            ],
            'edges': [
                this.renderSystem.edgesContainer, 
                this.renderSystem.focusedEdgesContainer
            ],
            'groups': [
                this.renderSystem.groupsContainer, 
                this.renderSystem.groupLabels
            ]
        };

        // Apply z-index and visibility
        // The array is ordered 0 (Top) to N (Bottom) in the UI usually, 
        // but standard zIndex is 0 (Bottom) to N (Top). 
        // If the UI list has index 0 as "Top", we need to reverse the index for zIndex.
        // Let's assume the UI list is [Top, ..., Bottom].
        
        const len = layers.length;
        
        layers.forEach((layer, index) => {
            const containers = containerMap[layer.type];
            if (!containers) return;
            
            // Higher index in array = Lower zIndex (assuming UI list is Top-to-Bottom)
            // OR Lower index in array = Top (standard Layer panel behavior)
            const zIndex = (len - 1 - index) * 100;

            containers.forEach((c, i) => {
                c.zIndex = zIndex + i; // +i ensures sub-containers (like focused nodes) sit slightly above regular
                c.visible = layer.visible;
                
                // Special handling for nodes to manage the hiding state transition properly
                if (layer.type === 'nodes' && !layer.visible) {
                    // If we just hid nodes, we might need to reset hover states
                    useGraphStore.getState().setHoveredNode(null);
                }
            });
        });
        
        this.worldContainer.sortChildren();
    }

    updateFilters(state: FilterState) {
        if (this.isDestroyed) return;

        const selectedId = useGraphStore.getState().selectedNodeId;
        const alwaysVisible = selectedId ? new Set([selectedId]) : undefined;
        
        // Compute visibility (incorporating force-shown nodes directly)
        const { visibleNodes } = this.filterEngine.computeVisibleSet(state, alwaysVisible);

        // Smart Diff: If the set of visible nodes hasn't changed, ignore
        if (this.isVisibleSetEqual(visibleNodes)) {
            return;
        }
        this.lastVisibleNodeIds = visibleNodes;

        let visibleCount = 0;
        this.graphData.nodes.forEach(node => {
            const isHidden = !visibleNodes.has(node.id);

            node._isHidden = isHidden;
            if (!isHidden) {
                visibleCount++;
                // Only wake up visible nodes to settle new layout
                node.isSleeping = false;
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
        const nodes = this.graphData.nodes.filter(n => n._isHidden !== true);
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
        return this.renderSystem.hitTest(
            x,
            y,
            this.graphData.nodes,
            this.cameraSystem
        );
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        this.cameraSystem.trackNode(nodeId);
        this.bus.emit(EVENTS.GRAPH.NODE_SELECTED, nodeId);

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
        this.bus.emit(EVENTS.GRAPH.NODE_HOVERED, nodeId);
        this.renderSystem.updateSelectionState(
            useGraphStore.getState().selectedNodeId,
            nodeId,
            this.graphData.nodes,
            this.graphData.edges
        );
    }

    hitTestAgent(x: number, y: number): string | null {
        return this.agentSystem.hitTestAgent(x, y);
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
        this.bus.emit(EVENTS.APP.DESTROY);
        this.bus.removeAllListeners();
        if (this.unsubscribeFilterStore) {
            this.unsubscribeFilterStore();
        }
        this.isDestroyed = true;
        if (this.agentSystem) {
            this.agentSystem.destroy();
        }
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```
