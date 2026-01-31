import React from 'react';
import { Move } from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { CameraConfig } from '../../../types';

interface Props {
    cameraConfig: CameraConfig;
    setCameraConfig: (config: Partial<CameraConfig> | ((prev: CameraConfig) => Partial<CameraConfig>)) => void;
}

export const CameraPanel: React.FC<Props> = ({ cameraConfig, setCameraConfig }) => (
    <div className="space-y-4">
        <div className="flex justify-between items-center"><label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">RTS Camera</label></div>
        <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-white flex items-center gap-2"><Move size={12} className="text-graph-amber" /> Auto Panning</span>
                <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${cameraConfig.panning.enabled ? 'bg-graph-amber' : 'bg-gray-700'}`} onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, enabled: !prev.panning.enabled } }))}>
                    <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${cameraConfig.panning.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>
            {cameraConfig.panning.enabled && (
                <>
                    <div className="flex bg-black/40 p-1 rounded-lg mb-2">
                        <button onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, mode: 'edge' } }))} className={`flex-1 text-[9px] py-1 rounded transition-all ${cameraConfig.panning.mode === 'edge' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}>EDGE</button>
                        <button onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, mode: 'cursor' } }))} className={`flex-1 text-[9px] py-1 rounded transition-all ${cameraConfig.panning.mode === 'cursor' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}>CURSOR</button>
                    </div>
                    {cameraConfig.panning.mode === 'edge' ? (
                        <PhysicsSlider label="Edge Zone" value={cameraConfig.panning.zoneSize} min={10} max={200} step={10} onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, zoneSize: v } }))} />
                    ) : (
                        <PhysicsSlider label="Deadzone" value={cameraConfig.panning.deadzone} min={0} max={0.4} step={0.01} onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, deadzone: v } }))} />
                    )}
                    <PhysicsSlider label="Max Speed" value={cameraConfig.panning.speed} min={5} max={50} step={1} onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, speed: v } }))} />
                </>
            )}
        </div>
        <PhysicsSlider label="Zoom Sensitivity" value={cameraConfig.zoomSensitivity} min={0.05} max={0.5} step={0.05} onChange={(v) => setCameraConfig({ zoomSensitivity: v })} />
    </div>
);