import React from 'react';
import { RotateCcw } from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { PhysicsConfig } from '../../../types';

interface Props {
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}

export const PhysicsPanel: React.FC<Props> = ({ physics, handlePhysicsChange, resetPhysics }) => (
    <div className="space-y-5">
        <div className="flex justify-between items-center">
            <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Physics Engine</label>
            <button onClick={resetPhysics} className="text-[9px] text-white/30 hover:text-white flex items-center gap-1 uppercase tracking-wider"><RotateCcw size={10} /> Reset</button>
        </div>
        <PhysicsSlider label="Gravity" value={physics.gravity} min={0} max={2} step={0.1} onChange={(v) => handlePhysicsChange('gravity', v)} />
        <PhysicsSlider label="Repulsion" value={physics.repulsion} min={0} max={2} step={0.1} onChange={(v) => handlePhysicsChange('repulsion', v)} />
        <PhysicsSlider label="Collision Radius" value={physics.collisionRadius} min={20} max={250} step={5} onChange={(v) => handlePhysicsChange('collisionRadius', v)} />
        <PhysicsSlider label="Friction (Decay)" value={physics.friction} min={0.5} max={0.99} step={0.01} onChange={(v) => handlePhysicsChange('friction', v)} />
        <PhysicsSlider label="Group Force" value={physics.groupingForce} min={0} max={1} step={0.05} onChange={(v) => handlePhysicsChange('groupingForce', v)} />
    </div>
);