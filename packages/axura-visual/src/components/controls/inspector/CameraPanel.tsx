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
