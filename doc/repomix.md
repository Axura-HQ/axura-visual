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
      GraphInspector.tsx
    GraphControls.tsx
  store/
    graphStore.ts
  index.css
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
```

## File: src/components/GraphControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';
import { Settings, Group, Filter } from 'lucide-react';
import { PhysicsConfig } from '../types';
import { GraphInspector } from './controls/GraphInspector';
import { FilterPanel } from './controls/FilterPanel';
import { GroupPanel } from './controls/GroupPanel';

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

    const togglePanel = (panel: 'settings' | 'filters' | 'group') => {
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
        </>
    );
};
```

## File: src/components/controls/GraphInspector.tsx
```typescript
import React from 'react';
import { Sliders, X, Cpu, Zap } from 'lucide-react';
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
        parallaxConfig: state.parallaxConfig,
        setParallaxConfig: state.setParallaxConfig,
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
                <ParallaxPanel parallaxConfig={store.parallaxConfig} setParallaxConfig={store.setParallaxConfig} />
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
                <PhysicsPanel physics={props.physics} handlePhysicsChange={props.handlePhysicsChange} resetPhysics={props.resetPhysics} />
            </div>
            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">Workforce Graph v2.0 • WebGL + PixiJS</div>
        </div>
    );
};
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig, AgentConfig, ParallaxConfig } from '../types';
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
    activePanel: 'none' | 'settings' | 'filters' | 'group';
    setActivePanel: (panel: 'none' | 'settings' | 'filters' | 'group') => void;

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
