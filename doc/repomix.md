# Directory Structure
```
src/
  components/
    controls/
      inspector/
        AgentPanel.tsx
        CameraPanel.tsx
      FilterPanel.tsx
      GraphInspector.tsx
  engine/
    systems/
      agent/
        AgentLogic.ts
        AgentRenderer.ts
      CameraSystem.ts
      GroupSystem.ts
      InputSystem.ts
      PhysicsSystem.ts
      RenderSystem.ts
    FilterEngine.ts
    GraphEngine.ts
  types/
    agent.ts
    filter.ts
  utils/
    helpers.ts
  types.ts
biome.json
```

# Files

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
                                        onClick={() => updatePanning({ activeMode: mode.value as any })}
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
                                            onClick={() => updatePanning({ activationKey: key.value as any })}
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
                                                onClick={() => updatePanning({ cursorResponse: resp.value as any })}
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
                                onChange={(e) => setAgentConfig({ formationType: e.target.value as any })}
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

        const edgePos = (agent as any).entranceEdgePosition || { x: agent.x, y: agent.y };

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
            (agent as any).entranceEdgePosition = null;
        }
    }

    private handleExit(agent: AgentData, delta: number) {
        agent.exitProgress += delta * 16.67;
        const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);

        // Easing for more fluid movement - ease in cubic
        const easedProgress = progress * progress * progress;

        const edgePos = (agent as any).exitEdgePosition || this.getEdgePosition(agent.exitEdge);
        const startPos = (agent as any).exitStartPosition || { x: agent.x, y: agent.y };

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
            agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
            (agent as any).exitStartPosition = null;
            (agent as any).exitEdgePosition = null;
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

        (agent as any).approachPosition = { x: approachX, y: approachY };

        // Initialize approach start position on first frame to prevent jump
        if (!(agent as any).approachStartPosition) {
            (agent as any).approachStartPosition = { x: agent.x, y: agent.y };
        }

        const startPos = (agent as any).approachStartPosition;

        agent.x = startPos.x + (approachX - startPos.x) * easedProgress;
        agent.y = startPos.y + (approachY - startPos.y) * easedProgress;

        // Clear trail during approach to prevent line artifacts from position jumps
        agent.trail = [];

        if (progress >= 0.7) agent.isBeaming = true;

        if (progress >= 1) {
            agent.isApproaching = false;
            (agent as any).hasReachedApproach = true;
            (agent as any).approachStartPosition = null;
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

## File: src/types/agent.ts
```typescript
export interface AgentData {
  id: string;
  x: number;
  y: number;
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
}
```

## File: src/engine/systems/agent/AgentRenderer.ts
```typescript
import * as PIXI from 'pixi.js';
import { AgentData } from '../../../types/agent';
import { NodeData } from '../../../types';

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

    constructor(private config: AgentRendererConfig) {}

    updateConfig(config: AgentRendererConfig) {
        this.config = config;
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

    updateVisual(agent: AgentData, sprite: PIXI.Container, time: number) {
        // Calculate base scale with hover/selection effects
        let targetScale = (agent.isBeaming ? 1.2 : 1) * this.config.sizeMultiplier;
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

        sprite.x = agent.x;
        sprite.y = agent.y;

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

    renderTrails(graphics: PIXI.Graphics, agents: AgentData[]) {
        graphics.clear();
        agents.forEach(agent => {
            // Render trails for all states including entrance/exit for comet effect
            // Skip only during approach phase to prevent artifacts
            if (!agent.isApproaching && agent.trail.length >= 2) {
                const isWarping = agent.isEntering || agent.isExiting;
                const trailLength = agent.trail.length;

                for (let i = 0; i < trailLength - 1; i++) {
                    const t1 = agent.trail[i];
                    const t2 = agent.trail[i + 1];
                    graphics.moveTo(t1.x, t1.y);
                    graphics.lineTo(t2.x, t2.y);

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
                        graphics.circle(t.x, t.y, size);
                        graphics.fill({ color: agent.color, alpha: 0.2 * (1 - progress) });
                    }
                }
            }
        });
    }

    renderBeams(graphics: PIXI.Graphics, agents: AgentData[], nodes: NodeData[], time: number) {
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
            
            const endX = agent.x + (target.x - agent.x) * progress;
            const endY = agent.y + (target.y - agent.y) * progress;
            const dx = target.x - agent.x;
            const dy = target.y - agent.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Glow
            graphics.moveTo(agent.x, agent.y);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color, width: this.config.beamWidthBase * 4 * intensity * pulse, alpha: 0.15 * intensity });
            
            // Core
            graphics.moveTo(agent.x, agent.y);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color: this.config.colors.beamCore, width: this.config.beamCoreWidth * intensity * pulse, alpha: intensity });

            // Particles
            const count = Math.floor(dist / 50);
            for (let i = 0; i < count; i++) {
                const t = (i / count + time * 0.002) % 1;
                graphics.circle(agent.x + dx * t, agent.y + dy * t, (2 + Math.sin(time * 0.01 + i)) * intensity);
                graphics.fill({ color: this.config.colors.beamCore, alpha: 0.6 * intensity });
            }

            // Impact
            if (progress > 0.5) {
                const ip = (progress - 0.5) * 2;
                const size = 25 * ip * intensity * pulse;
                graphics.circle(target.x, target.y, size * 1.5);
                graphics.fill({ color, alpha: 0.2 * ip * intensity });
                
                // Ripples
                for (let i = 0; i < this.config.impactRippleCount; i++) {
                    const rp = (time * this.config.impactRippleSpeed + i / this.config.impactRippleCount) % 1;
                    graphics.circle(target.x, target.y, size * (0.5 + rp * 1.5));
                    graphics.stroke({ color, width: 2, alpha: (1 - rp) * 0.5 * ip * intensity });
                }
            }
        });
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
    return (COLORS as any)[type] || COLORS.task;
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
                if ((n1 as any)._isHidden || (n2 as any)._isHidden) continue;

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
            if ((node as any).isSleeping || (node as any)._isHidden) return;

            // Aggressive sleep threshold
            if (speedSq < 0.002 && speedSq > 0) {
                (node as any).isSleeping = true;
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
                if ((node as any).isSleeping || (node as any)._isHidden) continue;

                const key = `${Math.floor(node.x / gridSize)},${Math.floor(node.y / gridSize)}`;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key)!.push(i);
            }

            const repulsionForce = config.repulsion;

            for (let i = 0; i < nodes.length; i++) {
                const n1 = nodes[i];
                if ((n1 as any).isSleeping || (n1 as any)._isHidden) continue;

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
            if ((node as any)._isHidden) return;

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
                color = (COLORS as any)[key] || COLORS.task;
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
}
```

## File: src/engine/systems/InputSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import { CameraSystem } from './CameraSystem';
import { ZOOM_LEVELS, DEFAULT_CAMERA_CONFIG } from '../../utils/constants';
import { useGraphStore } from '../../store/graphStore';
import { CameraConfig } from '../../types';

export interface HitTestCallback {
    (x: number, y: number): string | number | null;
}

export interface HitTestAgentCallback {
    (x: number, y: number): string | null;
}

export class InputSystem {
    private app: PIXI.Application;
    private camera: CameraSystem;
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
    private tapTimer: any = null;
    private shouldIgnoreNextTap = false;

    // Keyboard State
    private pressedKeys = new Set<string>();
    private toggleActive = false;  // For keytoggle mode

    constructor(app: PIXI.Application, camera: CameraSystem, hitTestNode: HitTestCallback, hitTestAgent?: HitTestAgentCallback) {
        this.app = app;
        this.camera = camera;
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
            this.camera.setZoom(this.camera.currentZoom * delta, x, y);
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
        this.camera.trackNode(null); // Stop tracking on interact
        this.app.canvas.style.cursor = 'grabbing';
        // this.camera.velocity = { x: 0, y: 0 }; // Velocity removed in favor of GSAP
        this.dragVelocity = { x: 0, y: 0 };
        this.lastCentroid = this.getCentroid();
        
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.camera.currentZoom; 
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
                
                const t = this.camera.getWorldTransform();
                const worldX = (currentCentroid.x - t.x) / t.scale;
                const worldY = (currentCentroid.y - t.y) / t.scale;
                
                this.camera.setZoom(newZoom, currentCentroid.x, currentCentroid.y);
                // Force immediate update for smooth pinch
                this.camera.currentZoom = newZoom;
                this.camera.worldContainer.scale.set(newZoom);
                this.camera.worldContainer.x = currentCentroid.x - worldX * newZoom;
                this.camera.worldContainer.y = currentCentroid.y - worldY * newZoom;
            }
        } else {
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;
            this.camera.worldContainer.x += dx;
            this.camera.worldContainer.y += dy;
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
                this.camera.throwMomentum(
                    this.dragVelocity.x,
                    this.dragVelocity.y,
                    this.config.panFriction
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
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.camera.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        let targetZoom = this.camera.currentZoom;
        
        if (dir === 1) {
            if (idx < levels.length - 1) {
                const next = levels[idx + 1];
                targetZoom = (next.min + next.max) / 2;
            } else {
                targetZoom = this.camera.currentZoom * 1.5;
            }
        } else {
            if (idx > 0) {
                const prev = levels[idx - 1];
                targetZoom = (prev.min + prev.max) / 2;
            } else {
                targetZoom = this.camera.currentZoom * 0.7;
            }
        }
        this.camera.setZoom(targetZoom, x, y);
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

export interface BackgroundConfig {
  enabled: boolean;
  speed: number;
  opacity: number;
  nebulaDensity: number;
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
import React from 'react';
import { Sliders, X, Cpu, Zap, ChevronRight } from 'lucide-react';
import { PhysicsConfig, GroupingField, RenderMode } from '../../types';
import { useGraphStore } from '../../store/graphStore';
import { VisualPanel } from './inspector/VisualPanel';
import { AgentPanel } from './inspector/AgentPanel';
import { CameraPanel } from './inspector/CameraPanel';
import { PhysicsPanel } from './inspector/PhysicsPanel';
import { PhysicsSlider } from './PhysicsSlider';

interface GraphInspectorProps {
    isOpen: boolean;
    onClose: () => void;
    isGroupingEnabled: boolean;
    toggleGrouping: () => void;
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    groupingField: GroupingField;
    setGroupingField: (field: GroupingField) => void;
    renderMode: RenderMode;
    setRenderMode: (mode: RenderMode) => void;
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}

export const GraphInspector: React.FC<GraphInspectorProps> = (props) => {
    const store = useGraphStore(state => ({
        cardScale: state.cardScale,
        setCardScale: state.setCardScale,
        backgroundConfig: state.backgroundConfig,
        setBackgroundConfig: state.setBackgroundConfig,
        cameraConfig: state.cameraConfig,
        setCameraConfig: state.setCameraConfig,
        agentConfig: state.agentConfig,
        setAgentConfig: state.setAgentConfig,
        assignRandomTargets: state.assignRandomTargets,
        clearAllTargets: state.clearAllTargets,
        exitRandomAgents: state.exitRandomAgents,
        exitAllAgents: state.exitAllAgents
    }));

    return (
        <div className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
            bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
            ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
            md:h-[80vh] md:w-[340px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
            ${props.isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
        `}>
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2"><Sliders size={14} className="text-graph-teal" /> Graph Inspector</h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors"><X size={16} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-7 custom-scrollbar">
                <VisualPanel isTunnelVisionEnabled={props.isTunnelVisionEnabled} toggleTunnelVision={props.toggleTunnelVision} backgroundConfig={store.backgroundConfig} setBackgroundConfig={store.setBackgroundConfig} />
                <AgentPanel {...store} />

                <div className="h-px bg-white/10" />

                <div className="space-y-3">
                    <div className="flex justify-between items-center"><label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Rendering Engine</label></div>
                    <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-xl">
                        <button onClick={() => props.setRenderMode('react')} className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${props.renderMode === 'react' ? 'bg-graph-teal text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}><Cpu size={12} /> REACT</button>
                        <button onClick={() => props.setRenderMode('pixi')} className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${props.renderMode === 'pixi' ? 'bg-graph-amber text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}><Zap size={12} /> GPU / PIXI</button>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                <CameraPanel cameraConfig={store.cameraConfig} setCameraConfig={store.setCameraConfig} />

                <div className="h-px bg-white/10" />

                <div className="space-y-4">
                    <div className="flex justify-between items-center"><label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Card Scale</label></div>
                    <PhysicsSlider label="Mini Card" value={store.cardScale.mini} min={0.5} max={2.0} step={0.1} onChange={(v) => store.setCardScale({ mini: v })} />
                    <PhysicsSlider label="Full Card" value={store.cardScale.full} min={0.5} max={2.0} step={0.1} onChange={(v) => store.setCardScale({ full: v })} />
                </div>

                <div className="h-px bg-white/10" />

                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Grouping</label>
                        <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`} onClick={props.toggleGrouping}><div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} /></div>
                    </div>
                    {props.isGroupingEnabled && (
                        <div className="grid grid-cols-2 gap-2">
                            {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                                <button key={field} onClick={() => props.setGroupingField(field)} className={`px-3 py-2.5 rounded-lg border text-[10px] uppercase tracking-wide transition-all text-left flex items-center justify-between ${props.groupingField === field ? 'bg-graph-teal/10 border-graph-teal/50 text-graph-teal' : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'}`}><span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>{props.groupingField === field && <ChevronRight size={12} />}</button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="h-px bg-white/10" />
                <PhysicsPanel physics={props.physics} handlePhysicsChange={props.handlePhysicsChange} resetPhysics={props.resetPhysics} />
            </div>
            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">Workforce Graph v2.0 • WebGL + PixiJS</div>
        </div>
    );
};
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

    // Store the zoom level before focusing for restoration on defocus
    private preFocusZoom: number | null = null;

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
    focusedNodesContainer: PIXI.Container;
    guidesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    focusedEdgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    focusedEdgesGraphics: PIXI.Graphics;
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

    // Filters
    private blurFilter: PIXI.BlurFilter;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;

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
        this.focusedNodesContainer.removeChildren();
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
        this.focusedEdgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();
        const isFocusMode = this.selectedNodeSprite !== null;

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if ((source as any)._isHidden || (target as any)._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && ((this.selectedNodeSprite as any).nodeIndex === edge.source || (this.selectedNodeSprite as any).nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && ((this.hoveredNodeSprite as any).nodeIndex === edge.source || (this.hoveredNodeSprite as any).nodeIndex === edge.target));

            const targetGraphics = (isHighlighted && isFocusMode) ? this.focusedEdgesGraphics : this.edgesGraphics;

            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;

            targetGraphics.moveTo(source.x, source.y);
            targetGraphics.lineTo(target.x, target.y);
            targetGraphics.stroke({ color, width, alpha });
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

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig, AgentConfig } from '../types';
import { CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { BackgroundSystem } from './systems/BackgroundSystem';
import { AgentSystem } from './systems/AgentSystem';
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
    backgroundSystem: BackgroundSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    agentSystem: AgentSystem;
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

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.backgroundSystem = new BackgroundSystem(this.app);
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer);
        this.agentSystem = new AgentSystem(this.app);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);
        this.agentSystem.updateConfig(state.agentConfig);

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.cameraSystem,
            this.hitTestNode.bind(this),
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
        
        this.backgroundSystem.init(this.app.screen.width, this.app.screen.height);
        this.app.stage.addChildAt(this.backgroundSystem.container, 0);

        // Agent System Setup
        // We want agents to be part of the world (move with camera) but ALWAYS on top of nodes.
        // We enable sorting on worldContainer and give agents a high z-index.
        this.worldContainer.sortableChildren = true;
        this.agentSystem.container.zIndex = 9999; // Very high z-index
        this.worldContainer.addChild(this.agentSystem.container);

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
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
                this.backgroundSystem.resize(this.app.screen.width, this.app.screen.height);
            }
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;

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
            this.agentSystem.update(this.app.ticker.FPS > 0 ? 60 / this.app.ticker.FPS : 1, this.graphData.nodes);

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
