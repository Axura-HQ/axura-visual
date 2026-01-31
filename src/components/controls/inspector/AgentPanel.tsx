import React from 'react';
import { Bot, Target, ZapOff, LogOut, LogOut as LogOutAll } from 'lucide-react';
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

export const AgentPanel: React.FC<Props> = ({ agentConfig, setAgentConfig, assignRandomTargets, clearAllTargets, exitRandomAgents, exitAllAgents }) => (
    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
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
                <PhysicsSlider label="Count" value={agentConfig.count} min={0} max={50} step={1} onChange={(v) => setAgentConfig({ count: v })} />
                <PhysicsSlider label="Speed" value={agentConfig.speed} min={0.1} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ speed: v })} />
                <PhysicsSlider label="Size" value={agentConfig.size} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ size: v })} />
                
                <div className="pt-3 border-t border-white/10 space-y-2">
                    <div className="text-[10px] uppercase font-bold text-purple-400 tracking-widest mb-2">Laser Beaming</div>
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-400">Enable Beams</span>
                        <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.beamEnabled ? 'bg-purple-600' : 'bg-gray-700'}`} onClick={() => setAgentConfig({ beamEnabled: !agentConfig.beamEnabled })}>
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.beamEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                    <PhysicsSlider label="Beam Intensity" value={agentConfig.beamIntensity} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamIntensity: v })} />
                    <PhysicsSlider label="Beam Width" value={agentConfig.beamWidth} min={0.2} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamWidth: v })} />
                </div>
                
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