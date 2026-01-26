# Directory Structure
```
src/
  components/
    GraphCard.tsx
    GraphControls.tsx
    MiniCard.tsx
    Minimap.tsx
    WorkforceGraph.tsx
    ZoomControls.tsx
  engine/
    GraphEngine.ts
  store/
    graphStore.ts
  utils/
    constants.ts
    helpers.ts
  index.css
  index.ts
  main.tsx
  types.ts
.gitignore
index.html
package.json
postcss.config.js
tailwind.config.js
tsconfig.json
tsconfig.node.json
vite.config.d.ts
vite.config.js
vite.config.ts
```

# Files

## File: src/components/GraphControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';
import { Layers, Cuboid } from 'lucide-react';

export const GraphControls: React.FC = () => {
    const isGroupingEnabled = useGraphStore(state => state.isGroupingEnabled);
    const toggleGrouping = useGraphStore(state => state.toggleGrouping);

    return (
        <div className="fixed top-4 left-4 z-50 flex gap-2">
            <button
                onClick={toggleGrouping}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border backdrop-blur-md transition-all shadow-lg text-xs font-bold tracking-wider uppercase ${
                    isGroupingEnabled 
                    ? 'bg-graph-teal/10 border-graph-teal text-graph-teal shadow-[0_0_15px_rgba(56,189,186,0.2)]' 
                    : 'bg-graph-panel border-white/10 text-graph-muted hover:border-white/30'
                }`}
            >
                {isGroupingEnabled ? <Layers size={14} /> : <Cuboid size={14} />}
                <span>{isGroupingEnabled ? 'Groups On' : 'Groups Off'}</span>
            </button>
        </div>
    );
};
```

## File: vite.config.d.ts
```typescript
declare const _default: import("vite").UserConfig;
export default _default;
```

## File: vite.config.js
```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    build: {
        lib: {
            entry: path.resolve(__dirname, 'src/index.ts'),
            name: 'WorkforceGraph',
            fileName: function (format) { return "workforce-graph.".concat(format, ".js"); }
        },
        rollupOptions: {
            external: ['react', 'react-dom'],
            output: {
                globals: {
                    react: 'React',
                    'react-dom': 'ReactDOM'
                }
            }
        }
    }
});
```

## File: src/components/GraphCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { COLORS } from '../utils/constants';

interface GraphCardProps {
    node: NodeData;
    style?: React.CSSProperties;
    scale?: number;
}

export const GraphCard = React.forwardRef<HTMLDivElement, GraphCardProps>(({ node, style }, ref) => {
    const colorHex = (COLORS as any)[node.type];
    const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[200px] -ml-[100px] -mt-[50px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217]/95 backdrop-blur-md rounded-lg border border-white/10 shadow-xl overflow-hidden">
                {/* Top colored bar */}
                <div
                    className="h-1 w-full"
                    style={{ backgroundColor: colorString }}
                />

                <div className="p-3">
                    <div className="flex justify-between items-start mb-2">
                        <span
                            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                            style={{
                                color: colorString,
                                backgroundColor: `${colorString}20`
                            }}
                        >
                            {node.type}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="text-[8px] text-gray-500 uppercase">{node.status}</span>
                            <div
                                className={`w-2 h-2 rounded-full ${node.status === 'active' ? 'animate-pulse' : ''}`}
                                style={{ backgroundColor: colorString }}
                            />
                        </div>
                    </div>

                    <h3 className="text-white font-semibold text-xs leading-tight mb-2 truncate">
                        {node.name}
                    </h3>

                    <div className="flex gap-3 mb-2 text-[9px] text-gray-400">
                        <div>
                            <span className="text-gray-500">Assignees: </span>
                            <span className="text-white font-medium">{node.assignees}</span>
                        </div>
                        <div>
                            <span className="text-gray-500">P</span>
                            <span className="text-white font-medium">{node.priority}</span>
                        </div>
                        <div>
                            <span className="text-white font-medium">{node.progress}%</span>
                        </div>
                    </div>

                    <div className="relative h-1 w-full bg-gray-800/50 rounded-full overflow-hidden">
                        <div
                            className="absolute top-0 left-0 h-full rounded-full"
                            style={{
                                width: `${node.progress}%`,
                                backgroundColor: colorString
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
});
GraphCard.displayName = 'GraphCard';
```

## File: src/components/MiniCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { COLORS } from '../utils/constants';
import { getTypeIcon } from '../utils/helpers';

interface MiniCardProps {
    node: NodeData;
    style?: React.CSSProperties;
}

export const MiniCard = React.forwardRef<HTMLDivElement, MiniCardProps>(({ node, style }, ref) => {
    const colorHex = (COLORS as any)[node.type];
    const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[140px] -ml-[70px] -mt-[24px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217]/90 backdrop-blur-sm rounded-lg border border-white/10 shadow-lg overflow-hidden">
                {/* Colored left edge */}
                <div 
                    className="absolute left-0 top-0 bottom-0 w-1" 
                    style={{ backgroundColor: colorString }} 
                />
                
                <div className="px-3 py-2 pl-4 flex items-center gap-2">
                    {/* Icon */}
                    <div 
                        className="text-lg leading-none"
                        style={{ color: colorString }}
                    >
                        {getTypeIcon(node.type)}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="text-white text-xs font-medium truncate leading-tight">
                            {node.name}
                        </div>
                        <div 
                            className="text-[9px] font-mono uppercase tracking-wider mt-0.5"
                            style={{ color: colorString }}
                        >
                            {node.type}
                        </div>
                    </div>
                    
                    {/* Status dot */}
                    <div 
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${node.status === 'active' ? 'animate-pulse' : ''}`}
                        style={{ backgroundColor: colorString }}
                    />
                </div>
            </div>
        </div>
    );
});
MiniCard.displayName = 'MiniCard';
```

## File: src/utils/constants.ts
```typescript
export const COLORS = {
  bg: 0x0a0c0f,
  bgLight: 0x0f1217,
  
  // Node type colors
  project: 0x38bdba,    // Teal
  task: 0xf59e42,       // Amber
  person: 0xa78bfa,     // Purple
  milestone: 0x34d399,  // Green
  blocker: 0xef4444,    // Red
  
  // UI colors
  edge: 0x2a3441,
  edgeActive: 0x38bdba,
  text: 0xe8f4f3,
  textMuted: 0x6b7280,
  
  // Heat map gradient
  heatLow: 0x1e3a5f,
  heatMid: 0x38bdba,
  heatHigh: 0xf59e42
};

export const ZOOM_LEVELS: Record<string, import('../types').ZoomLevelDef> = {
  HEAT: { min: 0.1, max: 0.25, name: 'HEAT MAP', detail: 1 },
  DOTS: { min: 0.25, max: 0.5, name: 'CLUSTERS', detail: 2 },
  BADGES: { min: 0.5, max: 1.0, name: 'BADGES', detail: 3 },
  CARDS_MINI: { min: 1.0, max: 2.0, name: 'MINI CARDS', detail: 4 },
  CARDS_FULL: { min: 2.0, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};
```

## File: src/utils/helpers.ts
```typescript
export function getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
        project: '◆',
        task: '▣',
        person: '●',
        milestone: '★',
        blocker: '⚠'
    };
    return icons[type] || '●';
}

export function truncate(str: string, len: number): string {
    return str.length > len ? str.slice(0, len) + '…' : str;
}

export function lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}

// Monotone Chain Convex Hull Algorithm
export function getConvexHull(points: {x: number, y: number}[]): {x: number, y: number}[] {
    points.sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);

    const cross = (o: {x: number, y: number}, a: {x: number, y: number}, b: {x: number, y: number}) => {
        return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    };

    const lower: {x: number, y: number}[] = [];
    for (const p of points) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper: {x: number, y: number}[] = [];
    for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }

    upper.pop();
    lower.pop();
    return lower.concat(upper);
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
  background-color: #0a0c0f;
}

canvas {
  display: block;
}
```

## File: src/index.ts
```typescript
export { WorkforceGraph } from './components/WorkforceGraph';
export { ZoomControls } from './components/ZoomControls';
export { GraphCard } from './components/GraphCard';
export { MiniCard } from './components/MiniCard';
export { Minimap } from './components/Minimap';
export { GraphControls } from './components/GraphControls';
export { useGraphStore } from './store/graphStore';
export * from './types';
```

## File: src/main.tsx
```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { WorkforceGraph } from './components/WorkforceGraph';
import './index.css';
import { GraphData, NodeData, EdgeData, GroupData } from './types';
import { COLORS } from './utils/constants';

// Mock Data Generator (moved from original script for testing)
const generateGraphData = (): GraphData => {
    const nodes: NodeData[] = [];
    const edges: EdgeData[] = [];
    const groups: GroupData[] = [];
    const types = ['project', 'task', 'person', 'milestone', 'blocker'] as const;
    const statuses = ['active', 'pending', 'completed', 'blocked'] as const;
    const names = [
        'API Integration', 'UI Redesign', 'Database Migration', 'Auth System',
        'Sarah Chen', 'Mike Ross', 'Alex Kim', 'Jordan Lee', 'Casey Brown',
        'Sprint Review', 'Launch v2.0', 'Q4 Goals', 'Security Audit',
        'Performance Fix', 'Bug Triage', 'Code Review', 'Deploy Pipeline'
    ];
    
    const groupDefinitions = [
        { id: 'g1', name: 'Core Platform', color: COLORS.project, x: 0, y: 0 },
        { id: 'g2', name: 'Mobile App', color: COLORS.person, x: 800, y: -400 },
        { id: 'g3', name: 'Analytics', color: COLORS.task, x: -600, y: 400 },
        { id: 'g4', name: 'Security', color: COLORS.blocker, x: 400, y: 600 },
        { id: 'g5', name: 'Design Sys', color: COLORS.milestone, x: -800, y: -300 }
    ];
    
    groups.push(...groupDefinitions.map(({id, name, color}) => ({ id, name, color })));
    
    for (let i = 0; i < 80; i++) {
        const groupIndex = Math.floor(Math.random() * groupDefinitions.length);
        const group = groupDefinitions[groupIndex];
        
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 300 + 50;
        
        nodes.push({
            id: `n-${i}`,
            x: group.x + Math.cos(angle) * dist,
            y: group.y + Math.sin(angle) * dist,
            type: types[Math.floor(Math.random() * types.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            name: names[Math.floor(Math.random() * names.length)],
            priority: Math.floor(Math.random() * 5) + 1,
            progress: Math.floor(Math.random() * 100),
            assignees: Math.floor(Math.random() * 4) + 1,
            heat: Math.random(),
            groupId: group.id
        });
    }
    
    for (let i = 0; i < nodes.length; i++) {
        const numConnections = Math.floor(Math.random() * 3) + 1;
        for (let j = 0; j < numConnections; j++) {
            const target = Math.floor(Math.random() * nodes.length);
            if (target !== i) {
                edges.push({
                    source: i,
                    target: target,
                    strength: Math.random() * 0.5 + 0.5
                });
            }
        }
    }
    
    return { nodes, edges, groups };
};

const data = generateGraphData();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WorkforceGraph data={data} />
  </React.StrictMode>,
);
```

## File: src/types.ts
```typescript
export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  type: NodeType;
  status: NodeStatus;
  name: string;
  priority: number;
  progress: number;
  assignees: number;
  heat: number;
  groupId?: string;
  [key: string]: any;
}

export interface EdgeData {
  source: number; // Index in nodes array
  target: number; // Index in nodes array
  strength: number;
}

export interface GroupStats {
  totalNodes: number;
  avgProgress: number;
  avgHeat: number;
}

export interface GroupData {
  id: string;
  name: string;
  color: number; // Hex color
  stats?: GroupStats;
  [key: string]: any;
}

export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
  groups: GroupData[];
}

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}
```

## File: .gitignore
```
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Directory for instrumented libs generated by jscoverage/JSCover
lib-cov

# Coverage directory used by tools like istanbul
coverage
*.lcov

# nyc test coverage
.nyc_output

# Grunt intermediate storage (https://gruntjs.com/creating-plugins#storing-task-files)
.grunt

# Bower dependency directory (https://bower.io/)
bower_components

# node-waf configuration
.lock-wscript

# Compiled binary addons (https://nodejs.org/api/addons.html)
build/Release

# Dependency directories
node_modules/
jspm_packages/

# TypeScript v1 declaration files
typings/

# TypeScript cache
*.tsbuildinfo

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Microbundle cache
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env
.env.test

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# Next.js build output
.next
out

# Nuxt.js build / generate output
.nuxt
dist

# Gatsby files
.cache/
# Comment in the public line in if your project uses Gatsby and not Next.js
# public

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless/

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/

# TernJS port file
.tern-port

# Stores VSCode versions used for testing VSCode extensions
.vscode-test

# yarn v2
.yarn/cache
.yarn/unplugged
.yarn/build-state.yml
.yarn/install-state.gz
.pnp.*

# Vite
dist
```

## File: index.html
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Workforce Graph Dev</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## File: package.json
```json
{
  "name": "workforce-graph-visual",
  "version": "1.0.0",
  "type": "module",
  "files": ["dist"],
  "main": "./dist/workforce-graph.umd.js",
  "module": "./dist/workforce-graph.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/workforce-graph.es.js",
      "require": "./dist/workforce-graph.umd.js"
    }
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "peerDependencies": {
    "react": "18.3.1",
    "react-dom": "18.3.1"
  },
  "dependencies": {
    "clsx": "2.1.1",
    "lucide-react": "^0.563.0",
    "pixi.js": "8.15.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@types/react": "18.3.27",
    "@types/react-dom": "18.3.7",
    "@types/node": "20.19.30",
    "@vitejs/plugin-react-swc": "3.11.0",
    "autoprefixer": "10.4.23",
    "postcss": "8.5.6",
    "tailwindcss": "3.4.19",
    "typescript": "5.9.3",
    "vite": "5.4.21",
    "react": "18.3.1",
    "react-dom": "18.3.1"
  }
}
```

## File: postcss.config.js
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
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

## File: tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

## File: tsconfig.node.json
```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

## File: vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'WorkforceGraph',
      fileName: (format) => `workforce-graph.${format}.js`
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM'
        }
      }
    }
  }
});
```

## File: src/components/Minimap.tsx
```typescript
import React, { useRef, useEffect, useState } from 'react';
import { COLORS } from '../utils/constants';
import { Map, ChevronsLeft, ChevronsRight, GripVertical, X } from 'lucide-react';
import { useGraphStore } from '../store/graphStore';

export const Minimap: React.FC = () => {
    const data = useGraphStore(state => state.data);
    const engine = useGraphStore(state => state.engine);
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const animationRef = useRef<number>();
    
    // Draggable minimap position state
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [, setIsDraggingMinimap] = useState(false);
    const minimapDragStart = useRef({ x: 0, y: 0 });
    const positionStart = useRef({ x: 0, y: 0 });
    
    // Panning the main view from minimap
    const [, setIsPanning] = useState(false);
    const panStart = useRef({ x: 0, y: 0 });
    const worldStart = useRef({ x: 0, y: 0 });
    
    const transformRef = useRef<{
        scale: number;
        offsetX: number;
        offsetY: number;
        bounds: { minX: number; minY: number; maxX: number; maxY: number };
    }>({ scale: 1, offsetX: 0, offsetY: 0, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } });
    
    useEffect(() => {
        if (window.innerWidth < 768) {
            setIsVisible(false);
        }
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const width = expanded ? 300 : 200;
        const height = expanded ? 200 : 150;
        
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        if (data.nodes.length > 0) {
            data.nodes.forEach(node => {
                minX = Math.min(minX, node.x);
                minY = Math.min(minY, node.y);
                maxX = Math.max(maxX, node.x);
                maxY = Math.max(maxY, node.y);
            });
        } else {
            minX = -100; minY = -100; maxX = 100; maxY = 100;
        }
        
        const padding = 50;
        const contentWidth = maxX - minX + padding * 2;
        const contentHeight = maxY - minY + padding * 2;
        
        const margin = 20;
        const scaleX = (width - margin * 2) / contentWidth;
        const scaleY = (height - margin * 2) / contentHeight;
        const scale = Math.min(scaleX, scaleY);
        
        const offsetX = (width - contentWidth * scale) / 2 - minX * scale + padding * scale;
        const offsetY = (height - contentHeight * scale) / 2 - minY * scale + padding * scale;
        
        transformRef.current = {
            scale,
            offsetX,
            offsetY,
            bounds: { minX, minY, maxX, maxY }
        };
        
        const worldToCanvasX = (worldX: number) => worldX * scale + offsetX;
        const worldToCanvasY = (worldY: number) => worldY * scale + offsetY;
        
        const render = () => {
            ctx.clearRect(0, 0, width, height);
            
            ctx.fillStyle = 'rgba(10, 12, 15, 0.5)';
            ctx.fillRect(0, 0, width, height);
            
            data.nodes.forEach(node => {
                const colorHex = (COLORS as any)[node.type];
                const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;
                
                const cx = worldToCanvasX(node.x);
                const cy = worldToCanvasY(node.y);
                
                if (cx < -5 || cx > width + 5 || cy < -5 || cy > height + 5) return;
                
                ctx.beginPath();
                ctx.arc(cx, cy, expanded ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = colorString;
                ctx.fill();
            });
            
            if (engine && engine.app.renderer) {
                const worldTransform = engine.getWorldTransform();
                const { x: worldX, y: worldY, scale: zoom } = worldTransform;
                
                const viewportWorldX = -worldX / zoom;
                const viewportWorldY = -worldY / zoom;
                
                const screenW = engine.app.screen.width;
                const screenH = engine.app.screen.height;
                
                const viewportWorldWidth = screenW / zoom;
                const viewportWorldHeight = screenH / zoom;
                
                const vpX = worldToCanvasX(viewportWorldX);
                const vpY = worldToCanvasY(viewportWorldY);
                const vpWidth = viewportWorldWidth * scale;
                const vpHeight = viewportWorldHeight * scale;
                
                ctx.strokeStyle = '#38bdba';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(vpX, vpY, vpWidth, vpHeight);
                
                ctx.fillStyle = 'rgba(56, 189, 186, 0.1)';
                ctx.fillRect(vpX, vpY, vpWidth, vpHeight);
            }
            
            animationRef.current = requestAnimationFrame(render);
        };
        
        render();
        
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [data, engine, expanded]);
    
    const handleMinimapMouseDown = (e: React.MouseEvent) => {
        setIsDraggingMinimap(true);
        minimapDragStart.current = { x: e.clientX, y: e.clientY };
        positionStart.current = { ...position };
        
        const handleMouseMove = (e: MouseEvent) => {
            const dx = e.clientX - minimapDragStart.current.x;
            const dy = e.clientY - minimapDragStart.current.y;
            setPosition({
                x: positionStart.current.x + dx,
                y: positionStart.current.y + dy
            });
        };
        
        const handleMouseUp = () => {
            setIsDraggingMinimap(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!engine) return;
        
        setIsPanning(true);
        panStart.current = { x: e.clientX, y: e.clientY };
        
        const worldTransform = engine.getWorldTransform();
        worldStart.current = { x: worldTransform.x, y: worldTransform.y };
        
        const handleMouseMove = (e: MouseEvent) => {
            if (!engine) return;
            const { scale } = transformRef.current;
            const dx = (e.clientX - panStart.current.x) / scale;
            const dy = (e.clientY - panStart.current.y) / scale;
            
            engine.worldContainer.x = worldStart.current.x - dx * engine.currentZoom;
            engine.worldContainer.y = worldStart.current.y - dy * engine.currentZoom;
        };
        
        const handleMouseUp = (e: MouseEvent) => {
            setIsPanning(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            
            const dist = Math.hypot(e.clientX - panStart.current.x, e.clientY - panStart.current.y);
            if (dist < 5) {
                const rect = canvasRef.current!.getBoundingClientRect();
                const canvasX = e.clientX - rect.left;
                const canvasY = e.clientY - rect.top;
                const { scale, offsetX, offsetY } = transformRef.current;
                const worldX = (canvasX - offsetX) / scale;
                const worldY = (canvasY - offsetY) / scale;
                engine.panTo(worldX, worldY);
            }
        };
        
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="absolute top-4 right-4 md:top-20 md:right-6 z-40 bg-[#0f1217]/95 backdrop-blur-md border border-[#38bdba]/30 rounded-lg p-2 text-[#38bdba] hover:bg-[#38bdba]/10 hover:border-[#38bdba]/50 transition-all shadow-lg active:scale-95"
            >
                <Map size={24} />
            </button>
        );
    }

    return (
        <div 
            ref={containerRef}
            className={`absolute top-4 right-4 md:top-20 md:right-6 z-40 flex flex-col items-end select-none`}
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        >
            <div 
                className={`bg-[#0f1217]/95 backdrop-blur-md border border-white/10 rounded-lg shadow-xl overflow-hidden transition-all duration-300 ${
                    expanded ? 'w-[300px] h-[200px]' : 'w-[200px] h-[150px]'
                }`}
            >
                <div 
                    className="absolute top-0 left-0 right-0 h-6 bg-white/5 hover:bg-white/10 cursor-grab active:cursor-grabbing flex items-center justify-between px-2 border-b border-white/5 transition-colors z-10"
                    onMouseDown={(e) => {
                        e.stopPropagation();
                        handleMinimapMouseDown(e);
                    }}
                >
                    <div className="w-4" />
                    <GripVertical size={12} className="text-white/30" />
                    <button 
                        onClick={(e) => { e.stopPropagation(); setIsVisible(false); }}
                        className="text-white/30 hover:text-white/80 transition-colors"
                    >
                        <X size={12} />
                    </button>
                </div>
                <canvas
                    ref={canvasRef}
                    className="w-full h-full cursor-crosshair"
                    onMouseDown={handleCanvasMouseDown}
                />
            </div>
            
            <button
                onClick={() => setExpanded(!expanded)}
                className="mt-2 flex items-center gap-2 bg-[#0f1217]/95 backdrop-blur-md border border-[#38bdba]/30 rounded-md px-3 py-2 text-[#38bdba] hover:bg-[#38bdba]/10 hover:border-[#38bdba]/50 transition-all active:scale-95 shadow-lg"
            >
                <Map size={14} />
                <span className="text-[10px] uppercase tracking-wider font-semibold">
                    {expanded ? 'Collapse' : 'Expand'}
                </span>
                {expanded ? <ChevronsLeft size={14} /> : <ChevronsRight size={14} />}
            </button>
        </div>
    );
};
```

## File: src/components/WorkforceGraph.tsx
```typescript
import React, { useEffect, useRef } from 'react';
import { GraphEngine } from '../engine/GraphEngine';
import { ZoomControls } from './ZoomControls';
import { GraphControls } from './GraphControls';
import { GraphData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { Minimap } from './Minimap';
import { useGraphStore } from '../store/graphStore';

export interface WorkforceGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export const WorkforceGraph: React.FC<WorkforceGraphProps> = ({ data, className, showUI = true }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);
    const setEngine = useGraphStore(state => state.setEngine);
    const setData = useGraphStore(state => state.setData);
    
    const overlayRef = useRef<HTMLDivElement>(null);
    const miniOverlayRef = useRef<HTMLDivElement>(null);
    const fullOverlayRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());
    
    // Sync data to store
    useEffect(() => {
        setData(data);
    }, [data, setData]);

    useEffect(() => {
        if (!containerRef.current) return;
        
        const engine = new GraphEngine(containerRef.current);
        engine.init(data);
        engine.setGroupingEnabled(useGraphStore.getState().isGroupingEnabled);
        engineRef.current = engine;
        setEngine(engine);

        // Frame Loop for DOM Overlay Sync
        engine.onTick = () => {
            if (!overlayRef.current) return;

            const level = engine.getCurrentZoomLevelDef();
            const detail = level.detail;
            
            const showMini = detail === 4;
            const showFull = detail === 5;
            const showOverlay = showMini || showFull;
            
            overlayRef.current.style.opacity = showOverlay ? '1' : '0';
            overlayRef.current.style.pointerEvents = 'none';
            
            if (miniOverlayRef.current) miniOverlayRef.current.style.display = showMini ? 'block' : 'none';
            if (fullOverlayRef.current) fullOverlayRef.current.style.display = showFull ? 'block' : 'none';

            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            // Efficiently update DOM node positions
            data.nodes.forEach(node => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs) {
                    const transform = `translate(${node.x}px, ${node.y}px)`;
                    // Check focus state from engine for visual opacity
                    const isFocused = engine.isNodeFocusedById(node.id);
                    const opacity = isFocused ? '1' : '0.15';

                    if (refs.mini) {
                        refs.mini.style.transform = transform;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = transform;
                        refs.full.style.opacity = opacity;
                    }
                }
            });
        };
        
        // Show initial hint
        const hint = document.getElementById('focus-hint');
        if (hint) {
            hint.style.opacity = '1';
            setTimeout(() => { if(hint) hint.style.opacity = '0'; }, 3000);
        }

        return () => {
            engine.onTick = null;
            setEngine(null);
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono touch-none">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />

            {/* DOM Overlay for Cards */}
            <div
                ref={overlayRef}
                className="absolute top-0 left-0 w-full h-full pointer-events-none origin-top-left will-change-transform opacity-0 transition-opacity duration-200"
            >
                <div ref={miniOverlayRef} style={{ display: 'none' }}>
                    {data.nodes.map(node => (
                        <MiniCard
                            key={`mini-${node.id}`}
                            node={node}
                            ref={(el) => {
                                const existing = nodeRefsMap.current.get(node.id) || { mini: null, full: null };
                                existing.mini = el;
                                nodeRefsMap.current.set(node.id, existing);
                            }}
                            style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                        />
                    ))}
                </div>
                
                <div ref={fullOverlayRef} style={{ display: 'none' }}>
                    {data.nodes.map(node => (
                        <GraphCard
                            key={`full-${node.id}`}
                            node={node}
                            ref={(el) => {
                                const existing = nodeRefsMap.current.get(node.id) || { mini: null, full: null };
                                existing.full = el;
                                nodeRefsMap.current.set(node.id, existing);
                            }}
                            style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                        />
                    ))}
                </div>
            </div>

            {showUI && (
                <>
                    <GraphControls />
                    <ZoomControls />
                </>
            )}
            <Minimap />
        </div>
    );
};
```

## File: src/components/ZoomControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';

export const ZoomControls: React.FC = () => {
    const currentLevelDef = useGraphStore(state => state.currentLevelDef);
    const zoomIn = useGraphStore(state => state.zoomIn);
    const zoomOut = useGraphStore(state => state.zoomOut);
    const fitView = useGraphStore(state => state.fitView);

    return (
        <>
            <div className="fixed top-4 left-4 md:top-auto md:bottom-6 md:left-6 bg-graph-panel border border-graph-teal/30 rounded-lg p-3 text-graph-teal text-[11px] tracking-wider uppercase backdrop-blur-sm z-50 select-none shadow-lg transition-all">
                <div className="text-sm font-bold text-graph-text mb-1">{currentLevelDef.name}</div>
                <div className="text-[10px] text-graph-muted">Detail Level</div>
            </div>

            <div className="fixed bottom-12 right-4 md:bottom-auto md:top-1/2 md:right-6 md:-translate-y-1/2 bg-graph-panel border border-graph-teal/20 rounded-lg p-2 z-50 backdrop-blur-sm flex flex-col gap-1 shadow-lg transition-all">
                <button 
                    onClick={zoomIn}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Zoom In"
                >
                    +
                </button>
                <button 
                    onClick={zoomOut}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Zoom Out"
                >
                    −
                </button>
                <button 
                    onClick={fitView}
                    className="w-9 h-9 bg-graph-teal/10 border border-graph-teal/30 rounded-md text-graph-teal text-xl hover:bg-graph-teal/20 hover:border-graph-teal transition-all active:scale-95 flex items-center justify-center"
                    aria-label="Fit View"
                >
                    ◎
                </button>
            </div>
            
            <div id="focus-hint" className="fixed top-6 left-1/2 -translate-x-1/2 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none">
                Scroll to zoom • Drag to pan • Click node to focus
            </div>
        </>
    );
};
```

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, NodeData, ZoomLevelDef } from '../types';
import { COLORS, ZOOM_LEVELS } from '../utils/constants';
import { lerpColor, getTypeIcon, getConvexHull } from '../utils/helpers';
import { useGraphStore } from '../store/graphStore';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;
    
    graphData: GraphData;
    nodeSprites: PIXI.Container[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    
    currentZoom: number = 0.5;
    targetZoom: number = 0.5;
    
    // Interaction State
    private isDragging: boolean = false;
    private hasMoved: boolean = false; // To distinguish click vs drag
    private dragThreshold: number = 5;
    
    // Pointer State
    private activePointers = new Map<number, { x: number, y: number }>();
    private startPointerPos = new Map<number, { x: number, y: number }>();
    private lastCentroid = { x: 0, y: 0 };
    
    // Pinch State
    private pinchStartDist = 0;
    private pinchStartZoom = 0;
    
    // Double Tap State
    private lastTapTime = 0;
    private lastTapPos = { x: 0, y: 0 };
    private tapCount = 0;
    private tapTimer: any = null;
    
    // Animation
    private zoomCenter = { x: 0, y: 0 };
    private panAnimationId: number = 0;
    private lastLevelName = '';
    private lastDetailLevel = 0;
    private lodTransitionFrames = 0;

    // External Tick Callback for React Sync
    public onTick: (() => void) | null = null;
    
    // Connected nodes cache for focus mode
    private connectedNodes: Set<number> = new Set();
    
    // Visual References
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    
    // Feature Flags
    public isGroupingEnabled: boolean = true;

    private isInitialized = false;
    private isDestroyed = false;
    
    constructor(container: HTMLElement) {
        this.container = container;
        this.app = new PIXI.Application(); 
        this.graphData = { nodes: [], edges: [], groups: [] };
        
        this.worldContainer = new PIXI.Container();
        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();
        this.edgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();
        
        // Layer Order
        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.groupLabels);
        
        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
    }
    
    async init(data: GraphData) {
        if (this.isDestroyed) return;

        await this.app.init({
            background: COLORS.bg, 
            resizeTo: this.container,
            antialias: true,
            resolution: Math.max(window.devicePixelRatio, 2),
            autoDensity: true,
        });
        
        if (this.isDestroyed) {
            this.app.destroy(true, { children: true });
            return;
        }

        this.isInitialized = true;
        
        this.app.canvas.style.width = '100%';
        this.app.canvas.style.height = '100%';
        this.app.canvas.style.touchAction = 'none'; // Critical for mobile gestures
        this.container.appendChild(this.app.canvas);
        this.app.stage.addChild(this.worldContainer);
        
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        this.worldContainer.eventMode = 'static'; // Make world interactable
        
        this.zoomCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
        this.setData(data);
        this.bindEvents();
        
        this.app.ticker.add(() => {
            if (this.isDestroyed) return;
            this.resolveCollisions();
            this.applyPhysics();
            this.drawGroups();
            this.drawEdges();
            this.updateDetailLevel();
            this.updateZoom();
            this.onTick?.();
        });
        
        // Initial Zoom State
        this.targetZoom = 0.5;
        this.currentZoom = 0.5;
        this.worldContainer.scale.set(0.5);
        useGraphStore.getState().setZoomLevel(0.5);
    }
    
    setData(data: GraphData) {
        this.graphData = data;
        
        this.nodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupTextMap.clear();
        this.connectedNodes.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;
        
        data.nodes.forEach((node, index) => {
            const sprite = this.createNodeSprite(node, index);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });
    }

    setGroupingEnabled(enabled: boolean) {
        this.isGroupingEnabled = enabled;
        if (!enabled) {
            this.groupsGraphics.clear();
            this.groupLabels.visible = false;
        } else {
            this.groupLabels.visible = true;
        }
    }
    
    createNodeSprite(node: NodeData, index: number) {
        const container = new PIXI.Container();
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';
        
        (container as any).nodeData = node;
        (container as any).nodeIndex = index;
        
        // Level 1: Heat dot
        const heatDot = new PIXI.Graphics();
        const heatColor = lerpColor(COLORS.heatLow, COLORS.heatHigh, node.heat);
        heatDot.circle(0, 0, 8); 
        heatDot.fill({ color: heatColor, alpha: 0.8 }); 
        heatDot.label = 'heatDot'; 
        container.addChild(heatDot);
        
        // Level 2: Glow dot
        const glowDot = new PIXI.Graphics();
        glowDot.circle(0, 0, 16);
        glowDot.fill({ color: (COLORS as any)[node.type], alpha: 0.6 });
        glowDot.circle(0, 0, 12);
        glowDot.fill({ color: (COLORS as any)[node.type], alpha: 0.9 });
        glowDot.label = 'glowDot';
        glowDot.visible = false;
        container.addChild(glowDot);
        
        // Level 3: Badge
        const badge = new PIXI.Container();
        const badgeBg = new PIXI.Graphics();
        badgeBg.roundRect(-20, -20, 40, 40, 8);
        badgeBg.fill({ color: COLORS.bgLight });
        badgeBg.stroke({ color: (COLORS as any)[node.type], width: 2 });
        badge.addChild(badgeBg);
        
        const badgeIcon = new PIXI.Text({
            text: getTypeIcon(node.type),
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 20,
                fill: (COLORS as any)[node.type],
            },
            resolution: window.devicePixelRatio * 2
        });
        badgeIcon.anchor.set(0.5);
        badge.addChild(badgeIcon);
        badge.label = 'badge';
        badge.visible = false;
        container.addChild(badge);
        
        // Selection ring
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

        // Hover Visuals Only - Selection is handled in bindEvents to prevent drag conflicts
        container.on('pointerover', () => {
            if (!this.isDragging) {
                useGraphStore.getState().setHoveredNode(node.id);
            }
        });
        
        container.on('pointerout', () => {
            if (useGraphStore.getState().hoveredNodeId === node.id) {
                useGraphStore.getState().setHoveredNode(null);
            }
        });
        
        return container;
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        if (nodeId === null) {
            this.selectedNodeSprite = null;
            this.connectedNodes.clear();
        } else {
            const index = this.graphData.nodes.findIndex(n => n.id === nodeId);
            if (index !== -1) {
                const node = this.graphData.nodes[index];
                this.selectedNodeSprite = this.nodeSprites[index];
                this.updateConnectedNodes(index);
                
                // Auto-center on focus
                this.panTo(node.x, node.y);
            }
        }
    }

    handleStoreHoverChange(nodeId: string | number | null) {
        if (nodeId === null) {
            this.hoveredNodeSprite = null;
        } else {
             const index = this.graphData.nodes.findIndex(n => n.id === nodeId);
             if (index !== -1) {
                 this.hoveredNodeSprite = this.nodeSprites[index];
             }
        }
    }
    
    bindEvents() {
        const canvas = this.app.canvas;

        // Wheel Zoom
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            // Cancel any auto-pan animation on user interaction
            this.panAnimationId++;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.setZoom(this.targetZoom * delta, x, y);
        }, { passive: false });
        
        // Pointer Down
        canvas.addEventListener('pointerdown', (e) => {
            // Cancel any auto-pan animation on user interaction
            this.panAnimationId++;

            canvas.setPointerCapture(e.pointerId);
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            this.activePointers.set(e.pointerId, { x, y });
            this.startPointerPos.set(e.pointerId, { x, y });
            
            this.hasMoved = false; // Reset move flag
            
            this.handlePointerDown();
        });
        
        // Pointer Move
        canvas.addEventListener('pointermove', (e) => {
            if (!this.activePointers.has(e.pointerId)) return;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Update pointer position
            this.activePointers.set(e.pointerId, { x, y });
            
            // Check threshold for "Drag" vs "Click"
            const start = this.startPointerPos.get(e.pointerId);
            if (start) {
                const dist = Math.hypot(x - start.x, y - start.y);
                if (dist > this.dragThreshold) {
                    this.hasMoved = true;
                }
            }

            this.handlePointerMove();
        });
        
        // Pointer Up / Leave
        const onPointerUp = (e: PointerEvent) => {
            canvas.releasePointerCapture(e.pointerId);
            
            // Handle Tap interactions only if we haven't dragged significantly
            if (this.activePointers.size === 1 && !this.hasMoved) {
                const rect = canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                this.handleTap(x, y);
            }
            
            this.activePointers.delete(e.pointerId);
            this.startPointerPos.delete(e.pointerId);
            
            this.handlePointerUp();
        };
        
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerUp);
        
        window.addEventListener('resize', () => {
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
            }
        });
    }

    handlePointerDown() {
        if (this.activePointers.size === 0) return;
        
        this.isDragging = true;
        this.app.canvas.style.cursor = 'grabbing';
        this.lastCentroid = this.getCentroid();
        
        // Initialize Pinch
        if (this.activePointers.size === 2) {
            const points = Array.from(this.activePointers.values());
            this.pinchStartDist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            this.pinchStartZoom = this.currentZoom; 
        }
    }

    handlePointerMove() {
        if (this.activePointers.size === 0) return;
        const currentCentroid = this.getCentroid();

        if (this.activePointers.size >= 2) {
            // Pinch Zoom Logic
            const points = Array.from(this.activePointers.values());
            const dist = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
            
            if (this.pinchStartDist > 0) {
                const scale = dist / this.pinchStartDist;
                const newZoom = Math.max(0.1, Math.min(5, this.pinchStartZoom * scale));
                
                // Zoom towards the centroid of the fingers
                const worldX = (currentCentroid.x - this.worldContainer.x) / this.currentZoom;
                const worldY = (currentCentroid.y - this.worldContainer.y) / this.currentZoom;
                
                this.currentZoom = newZoom;
                this.targetZoom = newZoom;
                this.worldContainer.scale.set(this.currentZoom);
                this.worldContainer.x = currentCentroid.x - worldX * this.currentZoom;
                this.worldContainer.y = currentCentroid.y - worldY * this.currentZoom;
                
                this.syncZoomLevel();
            }
        } else {
            // Pan Logic (Single Pointer)
            const dx = currentCentroid.x - this.lastCentroid.x;
            const dy = currentCentroid.y - this.lastCentroid.y;
            this.worldContainer.x += dx;
            this.worldContainer.y += dy;
        }
        this.lastCentroid = currentCentroid;
    }

    handlePointerUp() {
        if (this.activePointers.size === 0) {
            this.isDragging = false;
            this.app.canvas.style.cursor = 'grab';
        } else {
            // If one finger lifts during pinch, reset centroid for the remaining finger
            // to prevent jumping
            this.lastCentroid = this.getCentroid();
        }
    }

    handleTap(x: number, y: number) {
        const now = Date.now();
        const distFromLastTap = Math.hypot(x - this.lastTapPos.x, y - this.lastTapPos.y);
        
        // Reset count if too much time passed or moved too far
        if (now - this.lastTapTime > 400 || distFromLastTap > 40) {
            this.tapCount = 0;
        }
        
        this.tapCount++;
        this.lastTapTime = now;
        this.lastTapPos = { x, y };
        
        if (this.tapTimer) {
            clearTimeout(this.tapTimer);
            this.tapTimer = null;
        }
        
        if (this.tapCount === 3) {
            this.handleTripleTap(x, y);
            this.tapCount = 0;
        } else {
            this.tapTimer = setTimeout(() => {
                if (this.tapCount === 1) this.handleSingleTap(x, y);
                else if (this.tapCount === 2) this.handleDoubleTap(x, y);
                this.tapCount = 0;
                this.tapTimer = null;
            }, 300);
        }
    }

    handleSingleTap(x: number, y: number) {
        const foundNodeId = this.hitTestNode(x, y);
        const currentSelected = useGraphStore.getState().selectedNodeId;

        if (foundNodeId !== null) {
            if (currentSelected !== foundNodeId) {
                useGraphStore.getState().setSelectedNode(foundNodeId);
            } else {
                useGraphStore.getState().setSelectedNode(null);
            }
            return;
        }

        // Background click: Deselect if something is active
        if (currentSelected !== null) {
            useGraphStore.getState().setSelectedNode(null);
        }
    }

    handleDoubleTap(x: number, y: number) {
        const foundNodeId = this.hitTestNode(x, y);
        
        if (foundNodeId !== null) {
            const node = this.graphData.nodes.find(n => n.id === foundNodeId);
            if (node) {
                // Center zoom on the node itself to prevent visual drift
                const t = this.getWorldTransform();
                const screenX = t.x + node.x * t.scale;
                const screenY = t.y + node.y * t.scale;
                
                this.zoomInLevel(screenX, screenY);
                
                // Ensure node is selected
                useGraphStore.getState().setSelectedNode(foundNodeId);
                return;
            }
        }
        
        this.zoomInLevel(x, y);
    }

    hitTestNode(x: number, y: number): string | number | null {
        // Manual Hit Test for reliability across LOD states (Desktop & Mobile)
        const t = this.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;
        
        const level = this.getCurrentZoomLevelDef();
        const detail = level.detail;
        
        // Iterate nodes in reverse to match render order (last on top)
        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            const dx = wx - node.x;
            const dy = wy - node.y;
            
            let isHit = false;
            
            if (detail <= 3) {
                // Circular detection for dots/badges
                const radius = detail === 1 ? 15 : (detail === 2 ? 25 : 40);
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                // Mini Card: Rect -70, -24, 140, 48
                if (dx >= -70 && dx <= 70 && dy >= -24 && dy <= 24) isHit = true;
            } else {
                // Full Card: Rect -100, -50, 200, 120
                if (dx >= -100 && dx <= 100 && dy >= -50 && dy <= 70) isHit = true;
            }
            
            if (isHit) return node.id;
        }
        return null;
    }

    handleTripleTap(x: number, y: number) {
        this.zoomOutLevel(x, y);
    }

    zoomInLevel(x?: number, y?: number) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        if (idx < levels.length - 1) {
            const nextLevel = levels[idx + 1];
            const target = (nextLevel.min + nextLevel.max) / 2;
            this.setZoom(target, x, y);
        } else {
            // Mobile Optimization: Ensure full details can reach max zoom
            if (this.currentZoom < currentDef.max - 0.1) {
                this.setZoom(currentDef.max, x, y);
            } else {
                this.setZoom(this.currentZoom * 1.5, x, y);
            }
        }
    }

    zoomOutLevel(x?: number, y?: number) {
        const levels = Object.values(ZOOM_LEVELS).sort((a, b) => a.min - b.min);
        const currentDef = this.getCurrentZoomLevelDef();
        const idx = levels.findIndex(l => l.name === currentDef.name);
        
        if (idx > 0) {
            const prevLevel = levels[idx - 1];
            const target = (prevLevel.min + prevLevel.max) / 2;
            this.setZoom(target, x, y);
        } else {
            this.setZoom(this.currentZoom * 0.7, x, y);
        }
    }

    hitTestEdge(wx: number, wy: number): boolean {
        const threshold = 12 / this.currentZoom; 
        for (const edge of this.graphData.edges) {
            const n1 = this.graphData.nodes[edge.source];
            const n2 = this.graphData.nodes[edge.target];
            if (!n1 || !n2) continue;
            if (this.distToSegment({x: wx, y: wy}, n1, n2) < threshold) {
                return true;
            }
        }
        return false;
    }

    distToSegment(p: {x: number, y: number}, v: {x: number, y: number}, w: {x: number, y: number}) {
        const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
        if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
        let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
    }

    getCentroid() {
        let x = 0, y = 0;
        this.activePointers.forEach(p => { x += p.x; y += p.y; });
        const size = this.activePointers.size || 1;
        return { x: x / size, y: y / size };
    }
    
    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        this.zoomCenter = { x: centerX, y: centerY };
    }
    
    syncZoomLevel() {
        const currentLevelDef = this.getCurrentZoomLevelDef();
        if (currentLevelDef.name !== this.lastLevelName) {
            this.lastLevelName = currentLevelDef.name;
            useGraphStore.getState().setZoomLevel(this.currentZoom);
        }
    }

    // Public Actions
    zoomIn() { this.setZoom(this.currentZoom * 1.5); }
    zoomOut() { this.setZoom(this.currentZoom * 0.7); }
    fitView() { this.setZoom(0.5); this.panTo(0, 0); }

    updateZoom() {
        if (Math.abs(this.currentZoom - this.targetZoom) > 0.001) {
            const lerpFactor = 0.15;
            const newZoom = this.currentZoom + (this.targetZoom - this.currentZoom) * lerpFactor;
            
            const wx = (this.zoomCenter.x - this.worldContainer.x) / this.currentZoom;
            const wy = (this.zoomCenter.y - this.worldContainer.y) / this.currentZoom;
            
            this.worldContainer.x = this.zoomCenter.x - wx * newZoom;
            this.worldContainer.y = this.zoomCenter.y - wy * newZoom;
            
            this.currentZoom = newZoom;
            this.worldContainer.scale.set(this.currentZoom);
            
            this.syncZoomLevel();
        }
    }
    
    panTo(x: number, y: number) {
        this.panAnimationId++;
        const currentAnimId = this.panAnimationId;
        
        const animate = () => {
            if (this.isDestroyed || this.panAnimationId !== currentAnimId || this.isDragging) return;
            
            const targetX = this.app.screen.width / 2 - x * this.currentZoom;
            const targetY = this.app.screen.height / 2 - y * this.currentZoom;
            
            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.12;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.12;
            
            if (Math.abs(targetX - this.worldContainer.x) > 0.5 || Math.abs(targetY - this.worldContainer.y) > 0.5) {
                requestAnimationFrame(animate);
            }
        };
        animate();
    }
    
    getCurrentZoomLevelDef(): ZoomLevelDef {
        for (const def of Object.values(ZOOM_LEVELS)) {
            if (this.currentZoom >= def.min && this.currentZoom < def.max) {
                return def;
            }
        }
        return ZOOM_LEVELS.CARDS_FULL;
    }
    
    getInterpolatedRingSize(): number {
        const zoomPoints = [
            { zoom: 0.1, size: 15 },
            { zoom: 0.25, size: 25 },
            { zoom: 0.5, size: 35 },
            { zoom: 1.0, size: 60 },
            { zoom: 2.0, size: 90 },
            { zoom: 5.0, size: 120 },
        ];
        
        const zoom = this.currentZoom;
        for (let i = 0; i < zoomPoints.length - 1; i++) {
            if (zoom >= zoomPoints[i].zoom && zoom < zoomPoints[i + 1].zoom) {
                const t = (zoom - zoomPoints[i].zoom) / (zoomPoints[i + 1].zoom - zoomPoints[i].zoom);
                return zoomPoints[i].size + (zoomPoints[i + 1].size - zoomPoints[i].size) * t;
            }
        }
        return zoom < zoomPoints[0].zoom ? zoomPoints[0].size : zoomPoints[zoomPoints.length - 1].size;
    }
    
    updateConnectedNodes(nodeIndex: number) {
        this.connectedNodes.clear();
        this.connectedNodes.add(nodeIndex);
        this.graphData.edges.forEach(edge => {
            if (edge.source === nodeIndex) this.connectedNodes.add(edge.target);
            else if (edge.target === nodeIndex) this.connectedNodes.add(edge.source);
        });
    }
    
    isNodeFocused(nodeIndex: number): boolean {
        if (!this.selectedNodeSprite) return true;
        return this.connectedNodes.has(nodeIndex);
    }
    
    isNodeFocusedById(nodeId: string | number): boolean {
        const nodeIndex = this.graphData.nodes.findIndex(n => n.id === nodeId);
        return this.isNodeFocused(nodeIndex);
    }
    
    updateDetailLevel() {
        const level = this.getCurrentZoomLevelDef();
        const detail = level.detail;
        const lerpSpeed = 0.12;
        
        let currentHitArea: PIXI.Circle | PIXI.Rectangle;
        if (detail <= 3) {
            const radius = detail === 1 ? 15 : (detail === 2 ? 25 : 40);
            currentHitArea = new PIXI.Circle(0, 0, radius);
        } else if (detail === 4) {
            currentHitArea = new PIXI.Rectangle(-70, -24, 140, 48);
        } else {
            currentHitArea = new PIXI.Rectangle(-100, -50, 200, 120);
        }
        
        this.nodeSprites.forEach((sprite, index) => {
            sprite.hitArea = currentHitArea;
            
            const heatDot = sprite.getChildByLabel('heatDot')!;
            const glowDot = sprite.getChildByLabel('glowDot')!;
            const badge = sprite.getChildByLabel('badge')!;
            const selectionRing = sprite.getChildByLabel('selectionRing') as PIXI.Graphics;
            
            const isFocused = this.isNodeFocused(index);
            const focusAlpha = isFocused ? 1.0 : 0.15;
            
            const targetHeat = detail === 1 ? focusAlpha : 0;
            const targetGlow = detail === 2 ? focusAlpha : 0;
            const targetBadge = detail === 3 ? focusAlpha : 0;
            
            // Helper for lerp and visibility
            const updateChild = (child: PIXI.Container, target: number) => {
                child.visible = true;
                child.alpha = child.alpha + (target - child.alpha) * lerpSpeed;
                if (child.alpha < 0.01) child.visible = false;
            };

            updateChild(heatDot, targetHeat);
            updateChild(glowDot, targetGlow);
            updateChild(badge, targetBadge);
            
            if (sprite === this.selectedNodeSprite || sprite === this.hoveredNodeSprite) {
                selectionRing.visible = true;
                const ringSize = this.getInterpolatedRingSize();
                selectionRing.clear();
                selectionRing.circle(0, 0, ringSize);
                selectionRing.stroke({ 
                    color: sprite === this.selectedNodeSprite ? COLORS.project : COLORS.textMuted, 
                    width: 2, 
                    alpha: 0.6 
                });
            } else {
                selectionRing.visible = false;
            }
        });
    }
    
    getWorldTransform() {
        return { x: this.worldContainer.x, y: this.worldContainer.y, scale: this.worldContainer.scale.x };
    }
    
    drawEdges() {
        this.edgesGraphics.clear();
        const level = this.getCurrentZoomLevelDef();
        
        this.graphData.edges.forEach(edge => {
            const source = this.graphData.nodes[edge.source];
            const target = this.graphData.nodes[edge.target];
            
            const isHighlighted = 
                (this.selectedNodeSprite && ((this.selectedNodeSprite as any).nodeIndex === edge.source || (this.selectedNodeSprite as any).nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && ((this.hoveredNodeSprite as any).nodeIndex === edge.source || (this.hoveredNodeSprite as any).nodeIndex === edge.target));
            
            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;
            
            this.edgesGraphics.moveTo(source.x, source.y);
            this.edgesGraphics.lineTo(target.x, target.y);
            this.edgesGraphics.stroke({ color, width, alpha });
        });
    }
    
    drawGroups() {
        if (!this.isGroupingEnabled) return;
        
        this.groupsGraphics.clear();
        const groupNodesMap = new Map<string, NodeData[]>();

        // 1. Group nodes
        this.graphData.nodes.forEach(node => {
            if (node.groupId) {
                if (!groupNodesMap.has(node.groupId)) groupNodesMap.set(node.groupId, []);
                groupNodesMap.get(node.groupId)!.push(node);
            }
        });

        // 2. Process each group
        this.graphData.groups.forEach(group => {
            const nodes = groupNodesMap.get(group.id);
            if (!nodes || nodes.length < 3) return; // Need at least 3 points for a hull

            // Calculate Aggregates
            const totalProgress = nodes.reduce((sum, n) => sum + n.progress, 0);
            const avgProgress = Math.round(totalProgress / nodes.length);
            
            // Convex Hull
            const points = nodes.map(n => ({x: n.x, y: n.y}));
            const hull = getConvexHull(points);
            
            if (hull.length < 3) return;

            // Draw Hull
            this.groupsGraphics.beginPath();
            this.groupsGraphics.moveTo(hull[0].x, hull[0].y);
            for (let i = 1; i < hull.length; i++) {
                this.groupsGraphics.lineTo(hull[i].x, hull[i].y);
            }
            this.groupsGraphics.closePath();
            
            // Dynamic Style based on "Health/Progress"
            // Tint the group color slightly based on progress (Greener if high progress)
            const baseColor = group.color;
            const alpha = 0.15 + (avgProgress / 200); // 0.15 to 0.65 opacity
            
            this.groupsGraphics.fill({ color: baseColor, alpha: 0.1 }); // Keep fill subtle
            this.groupsGraphics.stroke({ color: baseColor, width: 40, alpha: 0.05, join: 'round', cap: 'round' }); // Soft glow
            this.groupsGraphics.stroke({ color: baseColor, width: 2, alpha: alpha }); // Border

            // Handle Labels
            let label = this.groupTextMap.get(group.id);
            if (!label) {
                label = new PIXI.Text({
                    text: '',
                    style: {
                        fontFamily: 'SF Mono, monospace',
                        fontSize: 12,
                        fill: group.color,
                        fontWeight: 'bold',
                        letterSpacing: 1,
                        align: 'center'
                    },
                    resolution: window.devicePixelRatio * 2
                });
                label.anchor.set(0.5);
                this.groupLabels.addChild(label);
                this.groupTextMap.set(group.id, label);
            }

            // Centroid for label
            let cx = 0, cy = 0;
            hull.forEach(p => { cx += p.x; cy += p.y; });
            cx /= hull.length;
            cy /= hull.length;
            
            label.x = cx;
            label.y = cy;
            label.text = `${group.name.toUpperCase()}\n${nodes.length} NODES • ${avgProgress}%`;
            
            // Fade labels based on zoom
            const zoomLevel = this.getCurrentZoomLevelDef();
            if (zoomLevel.detail >= 4) {
                label.alpha = 0.2; // Fade out when zoomed in to cards
            } else {
                label.alpha = 1;
            }
        });
    }

    resolveCollisions() {
        const level = this.getCurrentZoomLevelDef();
        const currentDetail = level.detail;
        
        if (currentDetail !== this.lastDetailLevel) {
            if (currentDetail > this.lastDetailLevel) {
                this.lodTransitionFrames = 60;
            }
            this.lastDetailLevel = currentDetail;
        }
        
        if (this.lodTransitionFrames > 0) this.lodTransitionFrames--;
        
        let halfWidth = 10;
        let halfHeight = 10;
        let baseForce = 0.05;
        
        switch (currentDetail) {
            case 1: halfWidth = 15; halfHeight = 15; break;
            case 2: halfWidth = 25; halfHeight = 25; break;
            case 3: halfWidth = 35; halfHeight = 35; baseForce = 0.1; break;
            case 4: halfWidth = 100; halfHeight = 50; baseForce = 0.3; break;
            case 5: halfWidth = 130; halfHeight = 75; baseForce = 0.4; break;
        }
        
        const transitionMultiplier = this.lodTransitionFrames > 0 ? 3.0 : 1.0;
        const force = baseForce * transitionMultiplier;

        for (let i = 0; i < this.graphData.nodes.length; i++) {
            for (let j = i + 1; j < this.graphData.nodes.length; j++) {
                const n1 = this.graphData.nodes[i];
                const n2 = this.graphData.nodes[j];
                
                const dx = n1.x - n2.x;
                const dy = n1.y - n2.y;
                
                const overlapX = (halfWidth * 2) - Math.abs(dx);
                const overlapY = (halfHeight * 2) - Math.abs(dy);
                
                if (overlapX > 0 && overlapY > 0) {
                    if (overlapX < overlapY) {
                        const pushX = overlapX * force * (dx > 0 ? 1 : -1);
                        n1.x += pushX;
                        n2.x -= pushX;
                    } else {
                        const pushY = overlapY * force * (dy > 0 ? 1 : -1);
                        n1.y += pushY;
                        n2.y -= pushY;
                    }
                }
            }
        }
    }

    applyPhysics() {
        const time = Date.now() * 0.001;
        const selectedId = useGraphStore.getState().selectedNodeId;
        
        // Calculate Group Centroids for Cohesion
        const groupCentroids = new Map<string, {x: number, y: number, count: number}>();
        if (this.isGroupingEnabled) {
            this.graphData.nodes.forEach(node => {
                if (node.groupId) {
                    if (!groupCentroids.has(node.groupId)) {
                        groupCentroids.set(node.groupId, {x: 0, y: 0, count: 0});
                    }
                    const c = groupCentroids.get(node.groupId)!;
                    c.x += node.x;
                    c.y += node.y;
                    c.count++;
                }
            });
        }

        this.graphData.nodes.forEach((node, i) => {
            // If node is selected, dampen physics so it doesn't drift while camera is focused on it
            if (node.id === selectedId) return;

            const offset = i * 0.5;
            let dx = Math.sin(time + offset) * 0.02;
            let dy = Math.cos(time * 0.7 + offset) * 0.02;

            // Group Cohesion Force
            if (this.isGroupingEnabled && node.groupId) {
                const c = groupCentroids.get(node.groupId);
                if (c && c.count > 0) {
                    const centerX = c.x / c.count;
                    const centerY = c.y / c.count;
                    
                    // Pull towards center
                    dx += (centerX - node.x) * 0.002;
                    dy += (centerY - node.y) * 0.002;
                }
            }

            node.x += dx;
            node.y += dy;
            
            if (this.nodeSprites[i]) {
                this.nodeSprites[i].x = node.x;
                this.nodeSprites[i].y = node.y;
            }
        });
    }
    
    destroy() {
        this.isDestroyed = true;
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef } from '../types';
import { ZOOM_LEVELS } from '../utils/constants';
import type { GraphEngine } from '../engine/GraphEngine';

interface GraphState {
  // Data
  data: GraphData;
  setData: (data: GraphData) => void;

  // Engine Reference
  engine: GraphEngine | null;
  setEngine: (engine: GraphEngine | null) => void;

  // Viewport State
  zoomLevel: number;
  currentLevelDef: ZoomLevelDef;
  setZoomLevel: (level: number) => void;
  
  // Selection & Interaction
  selectedNodeId: string | number | null;
  hoveredNodeId: string | number | null;
  setSelectedNode: (id: string | number | null) => void;
  setHoveredNode: (id: string | number | null) => void;

  // Controls
  isGroupingEnabled: boolean;
  toggleGrouping: () => void;

  // Engine Actions (Proxies)
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
}

export const useGraphStore = create<GraphState>((set, get) => ({
  data: { nodes: [], edges: [], groups: [] },
  
  setData: (data) => {
    set({ data });
    // Sync to engine if it exists
    const engine = get().engine;
    if (engine) {
        engine.setData(data);
    }
  },

  engine: null,
  setEngine: (engine) => set({ engine }),

  zoomLevel: 0.5,
  currentLevelDef: ZOOM_LEVELS.BADGES, // Default
  setZoomLevel: (level) => {
    // Calculate new level definition
    let currentDef = ZOOM_LEVELS.CARDS_FULL;
    for (const def of Object.values(ZOOM_LEVELS)) {
        if (level >= def.min && level < def.max) {
            currentDef = def;
            break;
        }
    }
    set({ zoomLevel: level, currentLevelDef: currentDef });
  },

  selectedNodeId: null,
  hoveredNodeId: null,
  
  setSelectedNode: (id) => {
    if (get().selectedNodeId === id) return; // Prevent loop/redundant updates
    set({ selectedNodeId: id });
    // Notify engine to update visuals
    const engine = get().engine;
    if (engine) {
        engine.handleStoreSelectionChange(id);
    }
  },
  
  setHoveredNode: (id) => {
    set({ hoveredNodeId: id });
    // Notify engine to update visuals
    const engine = get().engine;
    if (engine) {
        engine.handleStoreHoverChange(id);
    }
  },

  isGroupingEnabled: true,
  toggleGrouping: () => {
    const newState = !get().isGroupingEnabled;
    set({ isGroupingEnabled: newState });
    const engine = get().engine;
    if (engine) {
        engine.setGroupingEnabled(newState);
    }
  },

  zoomIn: () => {
    const engine = get().engine;
    if (engine) engine.zoomIn();
  },
  
  zoomOut: () => {
    const engine = get().engine;
    if (engine) engine.zoomOut();
  },
  
  fitView: () => {
    const engine = get().engine;
    if (engine) engine.fitView();
  }
}));
```
