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
