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