import React from 'react';
import { Sliders, X, RotateCcw, ChevronRight, Zap, Cpu, Move, Bot, Target, ZapOff, LogOut, LogOut as LogOutAll } from 'lucide-react';
import { PhysicsConfig, GroupingField, RenderMode } from '../../types';
import { PhysicsSlider } from './PhysicsSlider';
import { useGraphStore } from '../../store/graphStore';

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
    const {
        cardScale, setCardScale,
        backgroundConfig, setBackgroundConfig,
        cameraConfig, setCameraConfig,
        agentConfig, setAgentConfig,
        assignRandomTargets,
        clearAllTargets,
        exitRandomAgents,
        exitAllAgents
    } = useGraphStore(state => ({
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
        <div
            className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
                ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Floating Panel logic */
                md:h-[80vh] md:w-[340px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
                ${props.isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
            `}
        >
            {/* Mobile Drag Handle (Click to close) */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Sliders size={14} className="text-graph-teal" />
                    Graph Inspector
                </h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-7 custom-scrollbar">
                {/* Visual Settings */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Visuals</label>
                    </div>

                    {/* Tunnel Vision Toggle */}
                    <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                        <div className="flex flex-col">
                            <span className="text-[11px] font-medium text-white">Tunnel Vision</span>
                            <span className="text-[9px] text-gray-500">Focus mode (ADHD friendly)</span>
                        </div>
                        <div
                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isTunnelVisionEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`}
                            onClick={props.toggleTunnelVision}
                        >
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isTunnelVisionEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>

                    {/* Atmosphere Settings */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium text-white flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                Atmosphere
                            </span>
                            <div
                                className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${backgroundConfig.enabled ? 'bg-indigo-600' : 'bg-gray-700'}`}
                                onClick={() => setBackgroundConfig({ enabled: !backgroundConfig.enabled })}
                            >
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${backgroundConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {backgroundConfig.enabled && (
                            <>
                                <PhysicsSlider
                                    label="Density"
                                    value={backgroundConfig.nebulaDensity}
                                    min={0} max={1} step={0.05}
                                    onChange={(v) => setBackgroundConfig({ nebulaDensity: v })}
                                />
                                <PhysicsSlider
                                    label="Flow Speed"
                                    value={backgroundConfig.speed}
                                    min={0} max={3} step={0.1}
                                    onChange={(v) => setBackgroundConfig({ speed: v })}
                                />
                                <PhysicsSlider
                                    label="Opacity"
                                    value={backgroundConfig.opacity}
                                    min={0} max={1} step={0.05}
                                    onChange={(v) => setBackgroundConfig({ opacity: v })}
                                />
                            </>
                        )}
                    </div>

                    {/* Agent Fleet Controls */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium text-white flex items-center gap-2">
                                <Bot size={12} className="text-purple-400" />
                                Agent Fleet
                            </span>
                            <div
                                className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.enabled ? 'bg-purple-600' : 'bg-gray-700'}`}
                                onClick={() => setAgentConfig({ enabled: !agentConfig.enabled })}
                            >
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {agentConfig.enabled && (
                            <>
                                {/* Basic Controls */}
                                <PhysicsSlider
                                    label="Count"
                                    value={agentConfig.count}
                                    min={0} max={50} step={1}
                                    onChange={(v) => setAgentConfig({ count: v })}
                                />
                                <PhysicsSlider
                                    label="Speed"
                                    value={agentConfig.speed}
                                    min={0.1} max={5.0} step={0.1}
                                    onChange={(v) => setAgentConfig({ speed: v })}
                                />
                                <PhysicsSlider
                                    label="Size"
                                    value={agentConfig.size}
                                    min={0.5} max={3.0} step={0.1}
                                    onChange={(v) => setAgentConfig({ size: v })}
                                />
                                <PhysicsSlider
                                    label="Orbit Radius"
                                    value={agentConfig.orbitRadius}
                                    min={0.5} max={3.0} step={0.1}
                                    onChange={(v) => setAgentConfig({ orbitRadius: v })}
                                />
                                <PhysicsSlider
                                    label="Human/AI Ratio"
                                    value={agentConfig.humanRatio}
                                    min={0} max={1} step={0.1}
                                    onChange={(v) => setAgentConfig({ humanRatio: v })}
                                />
                                
                                {/* Laser Beaming Controls */}
                                <div className="pt-3 border-t border-white/10 space-y-2">
                                    <div className="text-[10px] uppercase font-bold text-purple-400 tracking-widest mb-2">Laser Beaming</div>
                                    
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] text-gray-400">Enable Beams</span>
                                        <div
                                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.beamEnabled ? 'bg-purple-600' : 'bg-gray-700'}`}
                                            onClick={() => setAgentConfig({ beamEnabled: !agentConfig.beamEnabled })}
                                        >
                                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.beamEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                                        </div>
                                    </div>
                                    
                                    <PhysicsSlider
                                        label="Beam Intensity"
                                        value={agentConfig.beamIntensity}
                                        min={0.1} max={3.0} step={0.1}
                                        onChange={(v) => setAgentConfig({ beamIntensity: v })}
                                    />
                                    <PhysicsSlider
                                        label="Beam Width"
                                        value={agentConfig.beamWidth}
                                        min={0.2} max={3.0} step={0.1}
                                        onChange={(v) => setAgentConfig({ beamWidth: v })}
                                    />
                                    <PhysicsSlider
                                        label="Beam Range"
                                        value={agentConfig.beamRange}
                                        min={50} max={300} step={10}
                                        onChange={(v) => setAgentConfig({ beamRange: v })}
                                    />
                                </div>
                                
                                {/* Positioning Controls */}
                                <div className="pt-3 border-t border-white/10 space-y-2">
                                    <div className="text-[10px] uppercase font-bold text-amber-400 tracking-widest mb-2">Positioning</div>
                                    
                                    <PhysicsSlider
                                        label="Approach Distance"
                                        value={agentConfig.approachDistance}
                                        min={30} max={200} step={10}
                                        onChange={(v) => setAgentConfig({ approachDistance: v })}
                                    />
                                    <PhysicsSlider
                                        label="Hover Distance"
                                        value={agentConfig.hoverDistance}
                                        min={20} max={150} step={10}
                                        onChange={(v) => setAgentConfig({ hoverDistance: v })}
                                    />
                                    <PhysicsSlider
                                        label="Avoidance Radius"
                                        value={agentConfig.avoidanceRadius}
                                        min={50} max={300} step={10}
                                        onChange={(v) => setAgentConfig({ avoidanceRadius: v })}
                                    />
                                    <PhysicsSlider
                                        label="Avoidance Strength"
                                        value={agentConfig.avoidanceStrength}
                                        min={0} max={2.0} step={0.1}
                                        onChange={(v) => setAgentConfig({ avoidanceStrength: v })}
                                    />
                                </div>
                                
                                {/* Warp Controls */}
                                <div className="pt-3 border-t border-white/10 space-y-2">
                                    <div className="text-[10px] uppercase font-bold text-cyan-400 tracking-widest mb-2">Warp Drive</div>
                                    
                                    <PhysicsSlider
                                        label="Warp Speed"
                                        value={agentConfig.warpSpeed}
                                        min={0.5} max={3.0} step={0.1}
                                        onChange={(v) => setAgentConfig({ warpSpeed: v })}
                                    />
                                    <PhysicsSlider
                                        label="Trail Length"
                                        value={agentConfig.trailLength}
                                        min={0} max={20} step={1}
                                        onChange={(v) => setAgentConfig({ trailLength: v })}
                                    />
                                </div>
                                
                                {/* Demo Controls */}
                                <div className="pt-3 border-t border-white/10 space-y-2">
                                    <div className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-2">Demo Controls</div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={assignRandomTargets}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 hover:border-purple-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <Target size={11} />
                                            Assign Targets
                                        </button>
                                        <button
                                            onClick={clearAllTargets}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30 hover:border-red-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <ZapOff size={11} />
                                            Clear Beams
                                        </button>
                                        <button
                                            onClick={() => exitRandomAgents(3)}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 hover:border-amber-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <LogOut size={11} />
                                            Exit 3
                                        </button>
                                        <button
                                            onClick={exitAllAgents}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-orange-600/20 border border-orange-500/30 text-orange-300 hover:bg-orange-600/30 hover:border-orange-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <LogOutAll size={11} />
                                            Exit All
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* Render Mode Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Rendering Engine</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-xl">
                        <button
                            onClick={() => props.setRenderMode('react')}
                            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${
                                props.renderMode === 'react'
                                    ? 'bg-graph-teal text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Cpu size={12} /> REACT
                        </button>
                        <button
                            onClick={() => props.setRenderMode('pixi')}
                            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${
                                props.renderMode === 'pixi'
                                    ? 'bg-graph-amber text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Zap size={12} /> GPU / PIXI
                        </button>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* Camera / RTS Controls */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">RTS Camera</label>
                    </div>
                    
                    {/* Panning Controls */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-white flex items-center gap-2">
                                <Move size={12} className="text-graph-amber" />
                                Auto Panning
                            </span>
                            <div
                                className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${cameraConfig.panning.enabled ? 'bg-graph-amber' : 'bg-gray-700'}`}
                                onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, enabled: !prev.panning.enabled } }))}
                            >
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${cameraConfig.panning.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {cameraConfig.panning.enabled && (
                            <>
                                {/* Mode Toggle */}
                                <div className="flex bg-black/40 p-1 rounded-lg mb-2">
                                    <button
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, mode: 'edge' } }))}
                                        className={`flex-1 text-[9px] py-1 rounded transition-all ${cameraConfig.panning.mode === 'edge' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        EDGE
                                    </button>
                                    <button
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, mode: 'cursor' } }))}
                                        className={`flex-1 text-[9px] py-1 rounded transition-all ${cameraConfig.panning.mode === 'cursor' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        CURSOR
                                    </button>
                                </div>

                                <div className="flex items-center gap-2 text-[10px]">
                                    <button 
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, activeMode: 'always' } }))}
                                        className={`flex-1 py-1.5 rounded border transition-colors ${cameraConfig.panning.activeMode === 'always' ? 'bg-white/10 border-white/30 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                                    >
                                        Always On
                                    </button>
                                    <button 
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, activeMode: 'keypress' } }))}
                                        className={`flex-1 py-1.5 rounded border transition-colors ${cameraConfig.panning.activeMode === 'keypress' ? 'bg-white/10 border-white/30 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                                    >
                                        Hold Key
                                    </button>
                                </div>
                                
                                {cameraConfig.panning.activeMode === 'keypress' && (
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-[10px] text-gray-400">Activation Key</span>
                                        <select 
                                            value={cameraConfig.panning.activationKey}
                                            onChange={(e) => setCameraConfig(prev => ({ panning: { ...prev.panning, activationKey: e.target.value as any } }))}
                                            className="bg-black border border-white/20 rounded text-[10px] text-white px-2 py-0.5 outline-none"
                                        >
                                            <option value="Control">Ctrl</option>
                                            <option value="Shift">Shift</option>
                                            <option value="Alt">Alt</option>
                                        </select>
                                    </div>
                                )}

                                {cameraConfig.panning.mode === 'edge' ? (
                                    <PhysicsSlider
                                        label="Edge Zone"
                                        value={cameraConfig.panning.zoneSize}
                                        min={10} max={200} step={10}
                                        onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, zoneSize: v } }))}
                                    />
                                ) : (
                                    <>
                                        <PhysicsSlider
                                            label="Deadzone"
                                            value={cameraConfig.panning.deadzone}
                                            min={0} max={0.4} step={0.01}
                                            onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, deadzone: v } }))}
                                        />
                                        <PhysicsSlider
                                            label="Momentum"
                                            value={1 - cameraConfig.panning.smoothing}
                                            min={0.1} max={0.99} step={0.01}
                                            onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, smoothing: 1 - v } }))}
                                        />
                                    </>
                                )}

                                <PhysicsSlider
                                    label="Max Speed"
                                    value={cameraConfig.panning.speed}
                                    min={5} max={50} step={1}
                                    onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, speed: v } }))}
                                />
                            </>
                        )}
                    </div>

                    <PhysicsSlider
                        label="Zoom Sensitivity"
                        value={cameraConfig.zoomSensitivity}
                        min={0.05} max={0.5} step={0.05}
                        onChange={(v) => setCameraConfig({ zoomSensitivity: v })}
                    />
                </div>

                <div className="h-px bg-white/10" />

                {/* Card Size Section */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Card Scale</label>
                    </div>
                    <PhysicsSlider
                        label="Mini Card"
                        value={cardScale.mini}
                        min={0.5} max={2.0} step={0.1}
                        onChange={(v) => setCardScale({ mini: v })}
                    />
                    <PhysicsSlider
                        label="Full Card"
                        value={cardScale.full}
                        min={0.5} max={2.0} step={0.1}
                        onChange={(v) => setCardScale({ full: v })}
                    />
                </div>

                <div className="h-px bg-white/10" />

                {/* Grouping Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Grouping</label>
                        <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`} onClick={props.toggleGrouping}>
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>

                    {props.isGroupingEnabled && (
                        <div className="grid grid-cols-2 gap-2">
                            {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                                <button
                                    key={field}
                                    onClick={() => props.setGroupingField(field)}
                                    className={`px-3 py-2.5 rounded-lg border text-[10px] uppercase tracking-wide transition-all text-left flex items-center justify-between ${
                                        props.groupingField === field
                                            ? 'bg-graph-teal/10 border-graph-teal/50 text-graph-teal'
                                            : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                                >
                                    <span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>
                                    {props.groupingField === field && <ChevronRight size={12} />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="h-px bg-white/10" />

                {/* Physics Section */}
                <div className="space-y-5">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Physics Engine</label>
                        <button
                            onClick={props.resetPhysics}
                            className="text-[9px] text-white/30 hover:text-white flex items-center gap-1 uppercase tracking-wider"
                        >
                            <RotateCcw size={10} /> Reset
                        </button>
                    </div>

                    <PhysicsSlider
                        label="Gravity"
                        value={props.physics.gravity}
                        min={0} max={2} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('gravity', v)}
                    />
                    <PhysicsSlider
                        label="Repulsion"
                        value={props.physics.repulsion}
                        min={0} max={2} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('repulsion', v)}
                    />
                    <PhysicsSlider
                        label="Collision Radius"
                        value={props.physics.collisionRadius}
                        min={20} max={250} step={5}
                        onChange={(v) => props.handlePhysicsChange('collisionRadius', v)}
                    />
                    <PhysicsSlider
                        label="Friction (Decay)"
                        value={props.physics.friction}
                        min={0.5} max={0.99} step={0.01}
                        onChange={(v) => props.handlePhysicsChange('friction', v)}
                    />
                    <PhysicsSlider
                        label="Group Force"
                        value={props.physics.groupingForce}
                        min={0} max={1} step={0.05}
                        onChange={(v) => props.handlePhysicsChange('groupingForce', v)}
                    />
                    <PhysicsSlider
                        label="Group Distance"
                        value={props.physics.groupDistance}
                        min={50} max={1000} step={50}
                        onChange={(v) => props.handlePhysicsChange('groupDistance', v)}
                    />
                    <PhysicsSlider
                        label="Orbit Speed"
                        value={props.physics.orbitSpeed ?? 1.0}
                        min={0} max={5} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('orbitSpeed', v)}
                    />
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Workforce Graph v2.0 • WebGL + PixiJS
            </div>
        </div>
    );
};