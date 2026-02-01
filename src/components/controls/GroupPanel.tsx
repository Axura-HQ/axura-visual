import React from 'react';
import { Group, X, ChevronRight } from 'lucide-react';
import { GroupingField } from '../../types';

interface GroupPanelProps {
    isOpen: boolean;
    onClose: () => void;
    isGroupingEnabled: boolean;
    toggleGrouping: () => void;
    groupingField: GroupingField;
    setGroupingField: (field: GroupingField) => void;
}

export const GroupPanel: React.FC<GroupPanelProps> = ({
    isOpen,
    onClose,
    isGroupingEnabled,
    toggleGrouping,
    groupingField,
    setGroupingField
}) => {
    return (
        <div
            className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
                ${isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Floating Panel logic */
                md:h-[80vh] md:w-[340px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
                ${isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
            `}
        >
            {/* Mobile Drag Handle */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Group size={14} className="text-graph-teal" />
                    Grouping
                </h2>
                <button onClick={onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-7 custom-scrollbar">
                {/* Grouping Toggle */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Enable Grouping</label>
                        <div
                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`}
                            onClick={toggleGrouping}
                        >
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                    <p className="text-[10px] text-gray-500">
                        Group nodes together based on shared properties to organize the graph layout.
                    </p>
                </div>

                <div className="h-px bg-white/10" />

                {/* Grouping Field Selection */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Group By</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                            <button
                                key={field}
                                onClick={() => setGroupingField(field)}
                                disabled={!isGroupingEnabled}
                                className={`px-3 py-2.5 rounded-lg border text-[10px] uppercase tracking-wide transition-all text-left flex items-center justify-between
                                    ${!isGroupingEnabled ? 'opacity-50 cursor-not-allowed' : ''}
                                    ${groupingField === field && isGroupingEnabled
                                        ? 'bg-graph-teal/10 border-graph-teal/50 text-graph-teal'
                                        : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                            >
                                <span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>
                                {groupingField === field && isGroupingEnabled && <ChevronRight size={12} />}
                            </button>
                        ))}
                    </div>
                    <p className="text-[10px] text-gray-500">
                        Select the property to use for grouping nodes.
                    </p>
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Workforce Graph v2.0 • Grouping Controls
            </div>
        </div>
    );
};
