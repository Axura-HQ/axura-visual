import React from 'react';
import { Trash2 } from 'lucide-react';
import { PropertyFilter as IPropertyFilter } from '../../types/filter';

interface PropertyFilterProps {
    filter: IPropertyFilter;
    type: string; // 'number' | 'select' | 'text'
    onUpdate: (updates: Partial<IPropertyFilter>) => void;
    onRemove: () => void;
    options?: string[]; // For select type
}

export const PropertyFilter: React.FC<PropertyFilterProps> = ({ filter, type, onUpdate, onRemove, options }) => {

    const renderInput = () => {
        if (type === 'number') {
            const val = Array.isArray(filter.value) ? filter.value : [0, 100];
            const [min, max] = val as [number, number];

            return (
                <div className="space-y-2 mt-1">
                    <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                        <span>{min}</span>
                        <span>{max}</span>
                    </div>
                    {/* Simplified Range Slider (Dual inputs for now) */}
                    <div className="flex gap-2 items-center">
                        <input
                            type="number"
                            value={min}
                            onChange={(e) => onUpdate({ value: [Number(e.target.value), max], operator: 'between' })}
                            className="w-16 bg-white/5 border border-white/10 rounded px-1 text-[10px] text-white"
                        />
                        <span className="text-gray-500">-</span>
                        <input
                            type="number"
                            value={max}
                            onChange={(e) => onUpdate({ value: [min, Number(e.target.value)], operator: 'between' })}
                            className="w-16 bg-white/5 border border-white/10 rounded px-1 text-[10px] text-white"
                        />
                    </div>
                </div>
            );
        }

        if (type === 'select') {
            const val = String(filter.value);
            return (
                <div className="mt-1">
                    <div className="flex flex-wrap gap-1">
                        {options?.map(opt => (
                            <button
                                key={opt}
                                onClick={() => onUpdate({ value: opt, operator: 'eq' })}
                                className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${val === opt
                                    ? 'bg-graph-teal/20 border-graph-teal text-graph-teal'
                                    : 'bg-white/5 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                </div>
            );
        }

        return (
            <input
                type="text"
                value={String(filter.value)}
                onChange={(e) => onUpdate({ value: e.target.value, operator: 'contains' })}
                placeholder="Contains..."
                className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white mt-1 focus:border-graph-teal/50 outline-none"
            />
        );
    };

    return (
        <div className="bg-white/5 rounded border border-white/5 p-3 flex flex-col group">
            <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-gray-300 uppercase font-bold tracking-wider">{filter.label || filter.property}</span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onRemove}
                        className="text-gray-600 hover:text-red-400 transition-colors"
                    >
                        <Trash2 size={12} />
                    </button>
                </div>
            </div>
            {renderInput()}
        </div>
    );
};
