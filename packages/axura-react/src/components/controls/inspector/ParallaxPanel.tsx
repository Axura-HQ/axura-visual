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