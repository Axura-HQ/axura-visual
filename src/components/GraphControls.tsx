import React, { useState } from 'react';
import { useGraphStore } from '../store/graphStore';
import { Settings } from 'lucide-react';
import { PhysicsConfig } from '../types';
import { GraphInspector } from './controls/GraphInspector';
import { FilterPanel } from './controls/FilterPanel';
import { Filter } from 'lucide-react';

export const GraphControls: React.FC = () => {
    const [activePanel, setActivePanel] = useState<'none' | 'settings' | 'filters'>('none');

    const isGroupingEnabled = useGraphStore(state => state.isGroupingEnabled);
    const toggleGrouping = useGraphStore(state => state.toggleGrouping);

    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const toggleTunnelVision = useGraphStore(state => state.toggleTunnelVision);

    const renderMode = useGraphStore(state => state.renderMode);
    const setRenderMode = useGraphStore(state => state.setRenderMode);

    const physics = useGraphStore(state => state.physicsConfig);
    const setPhysics = useGraphStore(state => state.setPhysicsConfig);

    const groupingField = useGraphStore(state => state.groupingField);
    const setGroupingField = useGraphStore(state => state.setGroupingField);

    const handlePhysicsChange = (key: keyof PhysicsConfig, value: number) => {
        setPhysics({ [key]: value });
    };

    const resetPhysics = () => {
        setPhysics({
            gravity: 0.3,
            friction: 0.75,
            repulsion: 0.4,
            stiffness: 0.05,
            collisionRadius: 80,
            groupingForce: 0.5,
            groupDistance: 100,
            orbitSpeed: 1.0
        });
    };

    return (
        <>
            <div className="fixed top-4 left-4 z-50 flex gap-2">
                <button
                    onClick={() => setActivePanel(activePanel === 'settings' ? 'none' : 'settings')}
                    className={`flex items-center gap-2 px-3 py-3 md:py-2 rounded-lg border backdrop-blur-md transition-all shadow-lg text-xs font-bold tracking-wider uppercase ${activePanel === 'settings'
                        ? 'bg-graph-teal/10 border-graph-teal text-graph-teal shadow-[0_0_15px_rgba(56,189,186,0.2)]'
                        : 'bg-graph-panel border-white/10 text-graph-muted hover:border-white/30'
                        }`}
                >
                    <Settings size={14} />
                    <span className="hidden md:inline">Controls</span>
                </button>

                <button
                    onClick={() => setActivePanel(activePanel === 'filters' ? 'none' : 'filters')}
                    className={`flex items-center gap-2 px-3 py-3 md:py-2 rounded-lg border backdrop-blur-md transition-all shadow-lg text-xs font-bold tracking-wider uppercase ${activePanel === 'filters'
                        ? 'bg-graph-teal/10 border-graph-teal text-graph-teal shadow-[0_0_15px_rgba(56,189,186,0.2)]'
                        : 'bg-graph-panel border-white/10 text-graph-muted hover:border-white/30'
                        }`}
                >
                    <Filter size={14} />
                    <span className="hidden md:inline">Filters</span>
                </button>
            </div>

            <GraphInspector
                isOpen={activePanel === 'settings'}
                onClose={() => setActivePanel('none')}
                isGroupingEnabled={isGroupingEnabled}
                toggleGrouping={toggleGrouping}
                isTunnelVisionEnabled={isTunnelVisionEnabled}
                toggleTunnelVision={toggleTunnelVision}
                groupingField={groupingField}
                setGroupingField={setGroupingField}
                renderMode={renderMode}
                setRenderMode={setRenderMode}
                physics={physics}
                handlePhysicsChange={handlePhysicsChange}
                resetPhysics={resetPhysics}
            />

            <FilterPanel
                isOpen={activePanel === 'filters'}
                onClose={() => setActivePanel('none')}
            />
        </>
    );
};