# Directory Structure
```
src/
  components/
    SearchBar.tsx
  index.css
tailwind.config.js
```

# Files

## File: src/components/SearchBar.tsx
```typescript
import React, { useState, useEffect, useRef } from 'react';
import { Search, X, CornerDownLeft, Command } from 'lucide-react';
import { useGraphStore } from '../store/graphStore';
import { searchNodes, getTypeIcon, getColorString } from '../utils/helpers';
import { NodeData } from '../types';

export const SearchBar: React.FC = () => {
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [results, setResults] = useState<NodeData[]>([]);
    
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Store Actions
    const nodes = useGraphStore(state => state.data.nodes);
    const setSelectedNode = useGraphStore(state => state.setSelectedNode);
    const fitToFocusedNode = useGraphStore(state => state.fitToFocusedNode);

    // Search Logic
    useEffect(() => {
        if (!query) {
            setResults([]);
            setIsOpen(false);
            return;
        }
        const matches = searchNodes(nodes, query);
        setResults(matches);
        setIsOpen(matches.length > 0);
        setActiveIndex(-1); // Reset selection on new query
    }, [query, nodes]);

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Command/Ctrl + K to focus
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                inputRef.current?.focus();
            }

            if (!isOpen) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeIndex >= 0 && results[activeIndex]) {
                    handleSelect(results[activeIndex]);
                } else if (results.length > 0) {
                    handleSelect(results[0]);
                }
            } else if (e.key === 'Escape') {
                setIsOpen(false);
                inputRef.current?.blur();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, results, activeIndex]);

    // Click Outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (node: NodeData) => {
        setSelectedNode(node.id);
        
        // Small delay to allow store update before flying
        setTimeout(() => fitToFocusedNode(), 10);
        
        setQuery(''); 
        setIsOpen(false);
        inputRef.current?.blur();
    };

    return (
        <div 
            ref={containerRef}
            className="fixed z-50 transition-all duration-300 ease-out font-sans pointer-events-auto
                /* Mobile: Top center with margin, preventing overlap with top-right elements */
                top-4 left-4 right-16
                /* Desktop: Top Left specific width */
                md:top-6 md:left-6 md:right-auto md:w-96
            "
        >
            {/* Input Container */}
            <div className={`
                relative flex items-center bg-[#1c1f26]/90 backdrop-blur-xl border border-white/10 
                rounded-2xl shadow-2xl transition-all duration-200 group
                ${isOpen ? 'rounded-b-none border-b-0 bg-[#1c1f26]' : 'hover:bg-[#1c1f26]'}
            `}>
                <div className="pl-4 text-gray-400 group-focus-within:text-graph-teal transition-colors">
                    <Search size={20} />
                </div>
                
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => query && setResults.length > 0 && setIsOpen(true)}
                    placeholder="Search..."
                    className="w-full bg-transparent text-white px-3 py-3.5 outline-none placeholder-gray-500 font-sans"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck="false"
                />

                <div className="pr-3 flex items-center gap-2">
                    {query ? (
                        <button 
                            onClick={() => { setQuery(''); inputRef.current?.focus(); }}
                            className="p-1 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                        >
                            <X size={16} />
                        </button>
                    ) : (
                        <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded bg-white/5 border border-white/5 text-[10px] text-gray-500 font-mono select-none pointer-events-none">
                            <Command size={10} />
                            <span>K</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Dropdown Results */}
            {isOpen && (
                <div className="absolute top-full left-0 w-full bg-[#1c1f26]/95 backdrop-blur-xl border border-t-0 border-white/10 rounded-b-2xl shadow-xl overflow-hidden animate-slide-down">
                    <div className="max-h-[60vh] overflow-y-auto custom-scrollbar py-1">
                        {results.length > 0 ? (
                            <>
                                <div className="px-4 py-2 text-[10px] uppercase tracking-wider text-gray-500 font-semibold select-none">
                                    Best Matches
                                </div>
                                {results.map((node, index) => {
                                    const isActive = index === activeIndex;
                                    const color = getColorString(node.type);
                                    
                                    return (
                                        <button
                                            key={node.id}
                                            onClick={() => handleSelect(node)}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            className={`
                                                w-full px-4 py-3 flex items-center gap-3 text-left transition-all duration-150
                                                ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}
                                            `}
                                        >
                                            {/* Node Icon / Avatar */}
                                            <div 
                                                className="w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-lg shrink-0 transition-transform duration-200"
                                                style={{ 
                                                    backgroundColor: `${color}30`, 
                                                    color: color, 
                                                    border: `1px solid ${color}60`,
                                                    transform: isActive ? 'scale(1.1)' : 'scale(1)'
                                                }}
                                            >
                                                {getTypeIcon(node.type)}
                                            </div>

                                            {/* Text Info */}
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm text-gray-200 font-medium truncate">
                                                    {highlightMatch(node.name, query)}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className={`w-1.5 h-1.5 rounded-full ${getStatusColor(node.status)}`}></span>
                                                    <span className="text-[10px] text-gray-500 uppercase tracking-wide truncate">
                                                        {node.type} • {node.status}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Enter hint */}
                                            {isActive && (
                                                <div className="text-gray-500 hidden sm:block">
                                                    <CornerDownLeft size={14} />
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </>
                        ) : (
                            <div className="p-8 text-center text-gray-500">
                                <p className="text-sm">No results found for "{query}"</p>
                            </div>
                        )}
                    </div>
                    
                    {/* Footer / Legend */}
                    <div className="px-4 py-2 bg-black/20 border-t border-white/5 flex items-center justify-between text-[10px] text-gray-500">
                         <span>Navigate <span className="font-mono text-gray-400">↑↓</span></span>
                         <span>Select <span className="font-mono text-gray-400">↵</span></span>
                    </div>
                </div>
            )}
        </div>
    );
};

// Helper to escape regex special characters
const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); 
};

// Helper to highlight text
const highlightMatch = (text: string, query: string) => {
    if (!query) return text;
    const escapedQuery = escapeRegExp(query);
    const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));
    return (
        <span>
            {parts.map((part, i) => 
                part.toLowerCase() === query.toLowerCase() ? (
                    <span key={i} className="text-white font-bold underline decoration-graph-teal decoration-2 underline-offset-2">{part}</span>
                ) : (
                    <span key={i}>{part}</span>
                )
            )}
        </span>
    );
};

const getStatusColor = (status: string) => {
    switch (status) {
        case 'active': return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]';
        case 'blocked': return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]';
        case 'completed': return 'bg-blue-500';
        default: return 'bg-gray-500';
    }
};
```

## File: tailwind.config.js
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['SF Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        graph: {
          bg: '#0a0c0f',
          panel: 'rgba(15, 18, 23, 0.9)',
          teal: '#38bdba',
          amber: '#f59e42',
          text: '#e8f4f3',
          muted: '#6b7280'
        }
      }
    },
  },
  plugins: [],
}
```

## File: src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  overscroll-behavior: none;
  background-color: #0a0c0f;
}

canvas {
  display: block;
}

.blinders-vignette {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 30; /* Above canvas/overlay (0-10), below UI (40-50) */
  opacity: 0;
  transition: opacity 0.4s ease-out;
  /* Stronger black gradient for clear visibility */
  background: radial-gradient(
      circle at var(--focus-x, 50%) var(--focus-y, 50%),
      transparent 150px,
      rgba(0, 0, 0, 0.6) 300px,
      rgba(5, 5, 10, 0.98) 100%
  );
  will-change: background-position; /* Optimize repaint */
}

.blinders-vignette.active {
  opacity: 1;
}

/* Custom Scrollbar for Search Dropdown */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slide-down {
  animation: slideDown 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
```
