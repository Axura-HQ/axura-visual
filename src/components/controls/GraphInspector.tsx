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