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