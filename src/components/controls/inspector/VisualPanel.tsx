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