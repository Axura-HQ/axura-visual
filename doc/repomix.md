# Directory Structure
```
apps/
  web/
    src/
      data.ts
      main.tsx
    package.json
packages/
  axura-visual/
    src/
      components/
        controls/
          inspector/
            AgentPanel.tsx
            CameraPanel.tsx
            ParallaxPanel.tsx
            PhysicsPanel.tsx
            VisualPanel.tsx
          FilterPanel.tsx
          GraphInspector.tsx
          GroupPanel.tsx
          LayerPanel.tsx
          PhysicsSlider.tsx
        filters/
          PropertyFilter.tsx
        AxuraGraph.tsx
        DevTools.tsx
        GraphCard.tsx
        GraphControls.tsx
        GraphOverlay.tsx
        MiniCard.tsx
        Minimap.tsx
        SearchBar.tsx
        ZoomControls.tsx
      hooks/
        useMinimap.ts
      store/
        filterStore.ts
        graphStore.ts
      types/
        agent.ts
        filter.ts
        index.ts
      utils/
        constants.ts
        helpers.ts
      index.ts
    package.json
    tsconfig.json
    vite.config.ts
package.json
tsconfig.json
```

# Files

## File: apps/web/src/data.ts
```typescript
import { GraphData, NodeData, EdgeData, GroupData } from '@axura/visual';

const COLORS = {
  project: 0x38bdba,
  task: 0xf59e42,
  person: 0xa78bfa,
  milestone: 0x34d399,
  blocker: 0xef4444
};

export const generateGraphData = (): GraphData => {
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
```

## File: apps/web/src/main.tsx
```typescript
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AxuraGraph } from '@axura/visual';
import { generateGraphData } from './data';
import './index.css';

const data = generateGraphData();

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <AxuraGraph data={data} />
  </React.StrictMode>,
);
```

## File: apps/web/package.json
```json
{
  "name": "axura-web",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "lint": "biome check .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@axura/visual": "workspace:*",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react-swc": "^3.5.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "typescript": "^5.2.2",
    "vite": "^5.3.1"
  }
}
```

## File: packages/axura-visual/src/components/controls/inspector/AgentPanel.tsx
```typescript
import React, { useState } from 'react';
import { 
    Bot, Target, ZapOff, LogOut, LogOut as LogOutAll, 
    ChevronDown, ChevronRight, Settings2, Move, Eye, 
    Zap, Orbit, Clock, Users, MousePointer, Hexagon
} from 'lucide-react';
import { PhysicsSlider } from '../PhysicsSlider';
import { AgentConfig } from '../../../types';

interface Props {
    agentConfig: AgentConfig;
    setAgentConfig: (c: Partial<AgentConfig>) => void;
    assignRandomTargets: () => void;
    clearAllTargets: () => void;
    exitRandomAgents: (count?: number) => void;
    exitAllAgents: () => void;
}

type SectionKey = 'movement' | 'visual' | 'avoidance' | 'beaming' | 'warp' | 'idle' | 'types' | 'formation' | 'interaction';

interface SectionProps {
    title: string;
    icon: React.ReactNode;
    isOpen: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}

const CollapsibleSection: React.FC<SectionProps> = ({ title, icon, isOpen, onToggle, children }) => (
    <div className="border border-white/5 rounded-lg overflow-hidden">
        <button 
            onClick={onToggle}
            className="w-full flex items-center justify-between p-2 bg-white/5 hover:bg-white/10 transition-colors"
        >
            <div className="flex items-center gap-2">
                {icon}
                <span className="text-[10px] font-medium text-gray-300 uppercase tracking-wider">{title}</span>
            </div>
            {isOpen ? <ChevronDown size={12} className="text-gray-500" /> : <ChevronRight size={12} className="text-gray-500" />}
        </button>
        {isOpen && (
            <div className="p-3 space-y-3 bg-black/20">
                {children}
            </div>
        )}
    </div>
);

export const AgentPanel: React.FC<Props> = ({ 
    agentConfig, 
    setAgentConfig, 
    assignRandomTargets, 
    clearAllTargets, 
    exitRandomAgents, 
    exitAllAgents 
}) => {
    const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
        movement: true,
        visual: false,
        avoidance: false,
        beaming: false,
        warp: false,
        idle: false,
        types: false,
        formation: false,
        interaction: false
    });

    const toggleSection = (key: SectionKey) => {
        setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3 max-h-[70vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-white flex items-center gap-2">
                    <Bot size={12} className="text-purple-400" /> Agent Fleet
                </span>
                <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.enabled ? 'bg-purple-600' : 'bg-gray-700'}`} onClick={() => setAgentConfig({ enabled: !agentConfig.enabled })}>
                    <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>

            {agentConfig.enabled && (
                <>
                    {/* Basic Controls */}
                    <div className="space-y-2 pb-2 border-b border-white/10">
                        <PhysicsSlider label="Count" value={agentConfig.count} min={0} max={50} step={1} onChange={(v) => setAgentConfig({ count: v })} />
                    </div>

                    {/* Movement Section */}
                    <CollapsibleSection 
                        title="Movement" 
                        icon={<Move size={12} className="text-blue-400" />}
                        isOpen={openSections.movement}
                        onToggle={() => toggleSection('movement')}
                    >
                        <PhysicsSlider label="Speed" value={agentConfig.speed} min={0.1} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ speed: v })} />
                        <PhysicsSlider label="Acceleration" value={agentConfig.acceleration} min={0.1} max={2.0} step={0.05} onChange={(v) => setAgentConfig({ acceleration: v })} />
                        <PhysicsSlider label="Deceleration" value={agentConfig.deceleration} min={0.1} max={2.0} step={0.05} onChange={(v) => setAgentConfig({ deceleration: v })} />
                        <PhysicsSlider label="Turn Speed" value={agentConfig.turnSpeed} min={0.01} max={0.5} step={0.01} onChange={(v) => setAgentConfig({ turnSpeed: v })} />
                        <PhysicsSlider label="Orbit Speed" value={agentConfig.orbitSpeed} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ orbitSpeed: v })} />
                        <PhysicsSlider label="Orbit Radius" value={agentConfig.orbitRadius} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ orbitRadius: v })} />
                        <PhysicsSlider label="Orbit Tilt" value={agentConfig.orbitTilt} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ orbitTilt: v })} />
                        <PhysicsSlider label="Orbit Variation" value={agentConfig.orbitVariation} min={0} max={0.5} step={0.05} onChange={(v) => setAgentConfig({ orbitVariation: v })} />
                    </CollapsibleSection>

                    {/* Visual Section */}
                    <CollapsibleSection 
                        title="Visual" 
                        icon={<Eye size={12} className="text-green-400" />}
                        isOpen={openSections.visual}
                        onToggle={() => toggleSection('visual')}
                    >
                        <PhysicsSlider label="Size" value={agentConfig.size} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ size: v })} />
                        <PhysicsSlider label="Size Variation" value={agentConfig.sizeVariation} min={0} max={0.5} step={0.05} onChange={(v) => setAgentConfig({ sizeVariation: v })} />
                        <PhysicsSlider label="Glow Intensity" value={agentConfig.glowIntensity} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ glowIntensity: v })} />
                        <PhysicsSlider label="Glow Size" value={agentConfig.glowSize} min={0.5} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ glowSize: v })} />
                        <PhysicsSlider label="Trail Length" value={agentConfig.trailLength} min={0} max={20} step={1} onChange={(v) => setAgentConfig({ trailLength: v })} />
                        <PhysicsSlider label="Trail Width" value={agentConfig.trailWidth} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ trailWidth: v })} />
                        <PhysicsSlider label="Trail Fade" value={agentConfig.trailFade} min={0.5} max={0.99} step={0.01} onChange={(v) => setAgentConfig({ trailFade: v })} />
                        <PhysicsSlider label="Pulse Speed" value={agentConfig.pulseSpeed} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ pulseSpeed: v })} />
                    </CollapsibleSection>

                    {/* Avoidance Section */}
                    <CollapsibleSection 
                        title="Collision Avoidance" 
                        icon={<Settings2 size={12} className="text-orange-400" />}
                        isOpen={openSections.avoidance}
                        onToggle={() => toggleSection('avoidance')}
                    >
                        <PhysicsSlider label="Avoidance Radius" value={agentConfig.avoidanceRadius} min={50} max={300} step={10} onChange={(v) => setAgentConfig({ avoidanceRadius: v })} />
                        <PhysicsSlider label="Avoidance Strength" value={agentConfig.avoidanceStrength} min={0} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ avoidanceStrength: v })} />
                        <PhysicsSlider label="Avoidance Smoothing" value={agentConfig.avoidanceSmoothing} min={0.5} max={0.99} step={0.01} onChange={(v) => setAgentConfig({ avoidanceSmoothing: v })} />
                        <PhysicsSlider label="Separation Weight" value={agentConfig.separationWeight} min={0} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ separationWeight: v })} />
                        <PhysicsSlider label="Alignment Weight" value={agentConfig.alignmentWeight} min={0} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ alignmentWeight: v })} />
                        <PhysicsSlider label="Cohesion Weight" value={agentConfig.cohesionWeight} min={0} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ cohesionWeight: v })} />
                    </CollapsibleSection>

                    {/* Laser Beaming Section */}
                    <CollapsibleSection 
                        title="Laser Beaming" 
                        icon={<Zap size={12} className="text-yellow-400" />}
                        isOpen={openSections.beaming}
                        onToggle={() => toggleSection('beaming')}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] text-gray-400">Enable Beams</span>
                            <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.beamEnabled ? 'bg-purple-600' : 'bg-gray-700'}`} onClick={() => setAgentConfig({ beamEnabled: !agentConfig.beamEnabled })}>
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.beamEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>
                        <PhysicsSlider label="Beam Intensity" value={agentConfig.beamIntensity} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamIntensity: v })} />
                        <PhysicsSlider label="Beam Width" value={agentConfig.beamWidth} min={0.2} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamWidth: v })} />
                        <PhysicsSlider label="Beam Range" value={agentConfig.beamRange} min={50} max={300} step={10} onChange={(v) => setAgentConfig({ beamRange: v })} />
                        <PhysicsSlider label="Beam Pulse Speed" value={agentConfig.beamPulseSpeed} min={0.1} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ beamPulseSpeed: v })} />
                        <PhysicsSlider label="Beam Color Shift" value={agentConfig.beamColorShift} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ beamColorShift: v })} />
                        <PhysicsSlider label="Approach Speed" value={agentConfig.approachSpeed} min={0.5} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ approachSpeed: v })} />
                        <PhysicsSlider label="Approach Curve" value={agentConfig.approachCurve} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ approachCurve: v })} />
                        <PhysicsSlider label="Hover Speed" value={agentConfig.hoverSpeed} min={0.1} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ hoverSpeed: v })} />
                        <PhysicsSlider label="Hover Radius" value={agentConfig.hoverRadius} min={30} max={150} step={5} onChange={(v) => setAgentConfig({ hoverRadius: v })} />
                        <PhysicsSlider label="Hover Jitter" value={agentConfig.hoverJitter} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ hoverJitter: v })} />
                    </CollapsibleSection>

                    {/* Warp Section */}
                    <CollapsibleSection 
                        title="Entrance/Exit (Warp)" 
                        icon={<Orbit size={12} className="text-cyan-400" />}
                        isOpen={openSections.warp}
                        onToggle={() => toggleSection('warp')}
                    >
                        <PhysicsSlider label="Warp Speed" value={agentConfig.warpSpeed} min={0.5} max={3.0} step={0.1} onChange={(v) => setAgentConfig({ warpSpeed: v })} />
                        <PhysicsSlider label="Warp Curve" value={agentConfig.warpCurve} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ warpCurve: v })} />
                        <PhysicsSlider label="Entrance Spread" value={agentConfig.entranceSpread} min={50} max={500} step={10} onChange={(v) => setAgentConfig({ entranceSpread: v })} />
                        <PhysicsSlider label="Exit Spread" value={agentConfig.exitSpread} min={50} max={500} step={10} onChange={(v) => setAgentConfig({ exitSpread: v })} />
                        <PhysicsSlider label="Comet Trail Length" value={agentConfig.cometTrailLength} min={5} max={50} step={1} onChange={(v) => setAgentConfig({ cometTrailLength: v })} />
                        <PhysicsSlider label="Comet Glow Intensity" value={agentConfig.cometGlowIntensity} min={0.5} max={5.0} step={0.1} onChange={(v) => setAgentConfig({ cometGlowIntensity: v })} />
                    </CollapsibleSection>

                    {/* Idle Section */}
                    <CollapsibleSection 
                        title="Idle Behavior" 
                        icon={<Clock size={12} className="text-pink-400" />}
                        isOpen={openSections.idle}
                        onToggle={() => toggleSection('idle')}
                    >
                        <PhysicsSlider label="Idle Timeout (sec)" value={agentConfig.idleTimeout} min={0} max={600} step={10} onChange={(v) => setAgentConfig({ idleTimeout: v })} />
                        <div className="text-[9px] text-gray-500">0 = disabled (no auto-exit)</div>
                        <PhysicsSlider label="Idle Orbit Speed" value={agentConfig.idleOrbitSpeed} min={0.1} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ idleOrbitSpeed: v })} />
                        <PhysicsSlider label="Idle Orbit Radius" value={agentConfig.idleOrbitRadius} min={50} max={200} step={5} onChange={(v) => setAgentConfig({ idleOrbitRadius: v })} />
                        <PhysicsSlider label="Idle Wander" value={agentConfig.idleWander} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ idleWander: v })} />
                    </CollapsibleSection>

                    {/* Agent Types Section */}
                    <CollapsibleSection 
                        title="Agent Types" 
                        icon={<Users size={12} className="text-indigo-400" />}
                        isOpen={openSections.types}
                        onToggle={() => toggleSection('types')}
                    >
                        <PhysicsSlider label="Human Ratio" value={agentConfig.humanRatio} min={0} max={1} step={0.05} onChange={(v) => setAgentConfig({ humanRatio: v })} />
                        <PhysicsSlider label="Human Speed Bonus" value={agentConfig.humanSpeedBonus} min={0.5} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ humanSpeedBonus: v })} />
                        <PhysicsSlider label="AI Speed Bonus" value={agentConfig.aiSpeedBonus} min={0.5} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ aiSpeedBonus: v })} />
                    </CollapsibleSection>

                    {/* Formation Section */}
                    <CollapsibleSection 
                        title="Formation" 
                        icon={<Hexagon size={12} className="text-teal-400" />}
                        isOpen={openSections.formation}
                        onToggle={() => toggleSection('formation')}
                    >
                        <div className="mb-2">
                            <span className="text-[10px] text-gray-400 block mb-1">Formation Type</span>
                            <select
                                value={agentConfig.formationType}
                                onChange={(e) => setAgentConfig({ formationType: e.target.value as AgentConfig['formationType'] })}
                                className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-[10px] text-white"
                            >
                                <option value="swarm">Swarm</option>
                                <option value="v">V Formation</option>
                                <option value="line">Line</option>
                                <option value="circle">Circle</option>
                                <option value="random">Random</option>
                            </select>
                        </div>
                        <PhysicsSlider label="Formation Tightness" value={agentConfig.formationTightness} min={0.1} max={1} step={0.05} onChange={(v) => setAgentConfig({ formationTightness: v })} />
                        <PhysicsSlider label="Formation Speed" value={agentConfig.formationSpeed} min={0.1} max={2.0} step={0.1} onChange={(v) => setAgentConfig({ formationSpeed: v })} />
                    </CollapsibleSection>

                    {/* Interaction Section */}
                    <CollapsibleSection 
                        title="Interaction" 
                        icon={<MousePointer size={12} className="text-red-400" />}
                        isOpen={openSections.interaction}
                        onToggle={() => toggleSection('interaction')}
                    >
                        <PhysicsSlider label="Hover Scale" value={agentConfig.hoverScale} min={1} max={2} step={0.1} onChange={(v) => setAgentConfig({ hoverScale: v })} />
                        <PhysicsSlider label="Selected Scale" value={agentConfig.selectedScale} min={1} max={2.5} step={0.1} onChange={(v) => setAgentConfig({ selectedScale: v })} />
                        <PhysicsSlider label="Hit Radius" value={agentConfig.hitRadius} min={10} max={50} step={2} onChange={(v) => setAgentConfig({ hitRadius: v })} />
                    </CollapsibleSection>

                    {/* Demo Controls */}
                    <div className="pt-3 border-t border-white/10 space-y-2">
                        <div className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-2">Demo Controls</div>
                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={assignRandomTargets} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 text-[10px] font-medium"><Target size={11} /> Assign Targets</button>
                            <button onClick={clearAllTargets} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30 text-[10px] font-medium"><ZapOff size={11} /> Clear Beams</button>
                            <button onClick={() => exitRandomAgents(3)} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 text-[10px] font-medium"><LogOut size={11} /> Exit 3</button>
                            <button onClick={exitAllAgents} className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-orange-600/20 border border-orange-500/30 text-orange-300 hover:bg-orange-600/30 text-[10px] font-medium"><LogOutAll size={11} /> Exit All</button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
```

## File: packages/axura-visual/src/components/controls/inspector/CameraPanel.tsx
```typescript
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
```

## File: packages/axura-visual/src/components/controls/inspector/ParallaxPanel.tsx
```typescript
import React from 'react';
import { PhysicsSlider } from '../PhysicsSlider';
import { ParallaxConfig } from '../../../types';
import { Layers, Move3d, Maximize2, Box, Users, GitBranch, Hexagon } from 'lucide-react';

interface Props {
    parallaxConfig: ParallaxConfig;
    setParallaxConfig: (config: Partial<ParallaxConfig>) => void;
}

export const ParallaxPanel: React.FC<Props> = ({ parallaxConfig, setParallaxConfig }) => {
    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest flex items-center gap-2">
                    <Layers size={12} className="text-cyan-500" /> 3D Parallax Depth
                </label>
            </div>
            
            {/* Master Toggle */}
            <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                <div className="flex flex-col">
                    <span className="text-[11px] font-medium text-white">Enable Parallax</span>
                    <span className="text-[9px] text-gray-500">3D depth effect on pan/zoom</span>
                </div>
                <div 
                    className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.enabled ? 'bg-cyan-600' : 'bg-gray-700'}`} 
                    onClick={() => setParallaxConfig({ enabled: !parallaxConfig.enabled })}
                >
                    <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
            </div>

            {parallaxConfig.enabled && (
                <>
                    {/* Global Settings */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center gap-2 mb-1">
                            <Move3d size={12} className="text-cyan-400" />
                            <span className="text-[11px] font-medium text-white">Global Strength</span>
                        </div>
                        <PhysicsSlider 
                            label="Position Offset" 
                            value={parallaxConfig.strength} 
                            min={0} 
                            max={10} 
                            step={0.1} 
                            onChange={(v) => setParallaxConfig({ strength: v })} 
                        />
                        <PhysicsSlider 
                            label="Scale Depth" 
                            value={parallaxConfig.scaleStrength} 
                            min={0} 
                            max={10} 
                            step={0.1} 
                            onChange={(v) => setParallaxConfig({ scaleStrength: v })} 
                        />
                    </div>

                    {/* Element Toggles */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-2">
                        <div className="flex items-center gap-2 mb-2">
                            <Hexagon size={12} className="text-purple-400" />
                            <span className="text-[11px] font-medium text-white">Element Types</span>
                        </div>
                        
                        {/* Node Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <Box size={10} className="text-blue-400" />
                                <span className="text-[10px] text-gray-300">Nodes</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.nodeDepthEnabled ? 'bg-blue-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ nodeDepthEnabled: !parallaxConfig.nodeDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.nodeDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {/* Agent Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <Maximize2 size={10} className="text-green-400" />
                                <span className="text-[10px] text-gray-300">Agents</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.agentDepthEnabled ? 'bg-green-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ agentDepthEnabled: !parallaxConfig.agentDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.agentDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {/* Group Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <Users size={10} className="text-amber-400" />
                                <span className="text-[10px] text-gray-300">Groups</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.groupDepthEnabled ? 'bg-amber-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ groupDepthEnabled: !parallaxConfig.groupDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.groupDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {/* Edge Depth */}
                        <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                                <GitBranch size={10} className="text-pink-400" />
                                <span className="text-[10px] text-gray-300">Edges</span>
                            </div>
                            <div 
                                className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${parallaxConfig.edgeDepthEnabled ? 'bg-pink-600' : 'bg-gray-700'}`} 
                                onClick={() => setParallaxConfig({ edgeDepthEnabled: !parallaxConfig.edgeDepthEnabled })}
                            >
                                <div className={`w-2.5 h-2.5 bg-white rounded-full shadow-sm transition-transform ${parallaxConfig.edgeDepthEnabled ? 'translate-x-3.5' : 'translate-x-0'}`} />
                            </div>
                        </div>
                    </div>

                    {/* Info */}
                    <div className="text-[9px] text-gray-500 px-1">
                        Higher strength values create more dramatic depth perception. Each element type can be independently enabled/disabled.
                    </div>
                </>
            )}
        </div>
    );
};
```

## File: packages/axura-visual/src/components/controls/inspector/PhysicsPanel.tsx
```typescript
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
```

## File: packages/axura-visual/src/components/controls/inspector/VisualPanel.tsx
```typescript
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
```

## File: packages/axura-visual/src/components/controls/FilterPanel.tsx
```typescript
import React, { useState } from 'react';
import { Filter, X, Plus, Layers, Search } from 'lucide-react';
import { useFilterStore } from '../../store/filterStore';
import { useGraphStore } from '../../store/graphStore';
import { PropertyFilter } from '../filters/PropertyFilter';
import { NodeData } from '../../types';

interface FilterPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

const PROPERTY_OPTIONS = [
    { label: 'Type', value: 'type', type: 'select' },
    { label: 'Status', value: 'status', type: 'select' },
    { label: 'Progress', value: 'progress', type: 'number' },
    { label: 'Heat', value: 'heat', type: 'number' },
    { label: 'Priority', value: 'priority', type: 'number' },
];

export const FilterPanel: React.FC<FilterPanelProps> = ({ isOpen, onClose }) => {
    const {
        nodeFilters,
        addNodeFilter,
        removeNodeFilter,
        updateNodeFilter,
        resetFilters,
        relationshipDepth,
        setRelationshipDepth,
        visibleCount,
        totalCount
    } = useFilterStore();

    const nodes = useGraphStore(state => state.data.nodes);

    const [isAdding, setIsAdding] = useState(false);

    const handleAddFilter = (property: string) => {
        addNodeFilter({
            property,
            operator: 'eq', // Default
            value: '', // Default
            label: property.charAt(0).toUpperCase() + property.slice(1)
        });
        setIsAdding(false);
    };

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
                    <Filter size={14} className="text-graph-teal" />
                    Data Exploration
                </h2>
                <div className="flex items-center gap-3">
                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white/50">
                        {visibleCount} / {totalCount}
                    </span>
                    <button onClick={onClose} className="text-white/30 hover:text-white transition-colors">
                        <X size={16} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">

                {/* 1. Depth Control */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest flex items-center gap-2">
                            <Layers size={10} /> Relationship Depth
                        </label>
                        <span className="text-[10px] text-graph-teal font-mono">
                            {relationshipDepth === -1 ? 'ALL' : relationshipDepth}
                        </span>
                    </div>

                    <div className="space-y-2">
                        <input
                            type="range"
                            min="-1"
                            max="5"
                            step="1"
                            value={relationshipDepth}
                            onChange={(e) => setRelationshipDepth(parseInt(e.target.value))}
                            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-graph-project"
                        />
                        <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                            <span>ALL</span>
                            <span>Direct</span>
                            <span>2</span>
                            <span>3+</span>
                        </div>
                        <p className="text-[10px] text-gray-400 italic">
                            {relationshipDepth === -1
                                ? "Showing all connections (Heatmap mode)"
                                : relationshipDepth === 0
                                    ? "Showing only filtered nodes (No edges)"
                                    : `Showing nodes within ${relationshipDepth} hops`
                            }
                        </p>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* 2. Active Filters */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest flex items-center gap-2">
                            <Search size={10} /> Active Filters
                        </label>
                        {nodeFilters.length > 0 && (
                            <button onClick={resetFilters} className="text-[9px] text-red-400 hover:text-red-300 uppercase">
                                Clear All
                            </button>
                        )}
                    </div>

                    <div className="space-y-2">
                        {nodeFilters.map(filter => {
                            const def = PROPERTY_OPTIONS.find(p => p.value === filter.property);
                            const type = def?.type || 'text';
                            let options: string[] = [];

                            if (type === 'select') {
                                // Simple extraction of unique values
                                options = Array.from(new Set(nodes.map(n => String(n[filter.property as keyof NodeData] || '')))).filter(Boolean).sort();
                            }

                            return (
                                <PropertyFilter
                                    key={filter.id}
                                    filter={filter}
                                    type={type}
                                    onUpdate={(updates) => updateNodeFilter(filter.id, updates)}
                                    onRemove={() => removeNodeFilter(filter.id)}
                                    options={options}
                                />
                            );
                        })}

                        {nodeFilters.length === 0 && !isAdding && (
                            <div className="text-center py-8 border border-dashed border-white/10 rounded-xl bg-white/5">
                                <p className="text-[10px] text-gray-500">No active filters.</p>
                                <p className="text-[10px] text-gray-600">Add filters to drill down data.</p>
                            </div>
                        )}
                    </div>

                    {/* Add Filter UI */}
                    {isAdding ? (
                        <div className="bg-black/40 border border-graph-project/30 rounded-xl p-3 animate-in fade-in zoom-in-95 duration-200">
                            <div className="mb-2 text-[10px] font-bold text-gray-400 uppercase">Select Property</div>
                            <div className="grid grid-cols-2 gap-1">
                                {PROPERTY_OPTIONS.map(opt => (
                                    <button
                                        key={opt.value}
                                        onClick={() => handleAddFilter(opt.value)}
                                        className="text-left px-2 py-1.5 hover:bg-white/10 rounded text-[11px] text-white transition-colors"
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setIsAdding(false)}
                                className="w-full mt-2 py-1 text-[10px] text-gray-500 hover:text-white"
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsAdding(true)}
                            className="w-full py-2.5 border border-dashed border-white/10 rounded-xl hover:border-graph-project/50 hover:bg-graph-project/5 text-[10px] text-gray-400 hover:text-graph-project transition-all flex items-center justify-center gap-2 uppercase tracking-wide"
                        >
                            <Plus size={12} /> Add Filter
                        </button>
                    )}
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Showing {visibleCount} of {totalCount} items
            </div>
        </div>
    );
};
```

## File: packages/axura-visual/src/components/controls/GraphInspector.tsx
```typescript
import React, { useState } from 'react';
import { Sliders, X, Cpu, Zap, Eye, Video, Bot, Activity } from 'lucide-react';
import { PhysicsConfig, RenderMode } from '../../types';
import { useGraphStore } from '../../store/graphStore';
import { VisualPanel } from './inspector/VisualPanel';
import { AgentPanel } from './inspector/AgentPanel';
import { CameraPanel } from './inspector/CameraPanel';
import { PhysicsPanel } from './inspector/PhysicsPanel';
import { ParallaxPanel } from './inspector/ParallaxPanel';
import { PhysicsSlider } from './PhysicsSlider';

interface GraphInspectorProps {
    isOpen: boolean;
    onClose: () => void;
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    renderMode: RenderMode;
    setRenderMode: (mode: RenderMode) => void;
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}

type TabId = 'visuals' | 'camera' | 'agents' | 'physics';

export const GraphInspector: React.FC<GraphInspectorProps> = (props) => {
    const [activeTab, setActiveTab] = useState<TabId>('visuals');

    const store = useGraphStore(state => ({
        cardScale: state.cardScale,
        setCardScale: state.setCardScale,
        backgroundConfig: state.backgroundConfig,
        setBackgroundConfig: state.setBackgroundConfig,
        cameraConfig: state.cameraConfig,
        setCameraConfig: state.setCameraConfig,
        agentConfig: state.agentConfig,
        setAgentConfig: state.setAgentConfig,
        parallaxConfig: state.parallaxConfig,
        setParallaxConfig: state.setParallaxConfig,
        assignRandomTargets: state.assignRandomTargets,
        clearAllTargets: state.clearAllTargets,
        exitRandomAgents: state.exitRandomAgents,
        exitAllAgents: state.exitAllAgents
    }));

    const tabs = [
        { id: 'visuals', icon: Eye, label: 'Visuals' },
        { id: 'camera', icon: Video, label: 'Camera' },
        { id: 'agents', icon: Bot, label: 'Agents' },
        { id: 'physics', icon: Activity, label: 'Physics' },
    ] as const;

    return (
        <div className={`fixed z-50 bg-[#0f1217]/95 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
            bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
            ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
            md:h-[80vh] md:w-[380px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
            ${props.isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
        `}>
            {/* Mobile Drag Handle */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5 rounded-t-3xl md:rounded-t-2xl">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Sliders size={14} className="text-graph-teal" /> 
                    Graph Inspector
                </h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            {/* Main Body with Sidebar */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0">
                {/* Sidebar Tabs */}
                <div className="
                    bg-black/20 shrink-0 flex items-center
                    /* Mobile: Horizontal Top */
                    w-full flex-row border-b border-white/5 justify-evenly py-2 px-2 gap-1
                    /* Desktop: Vertical Left */
                    md:w-14 md:flex-col md:border-r md:border-b-0 md:justify-start md:py-4 md:gap-3
                ">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as TabId)}
                            className={`p-2 md:p-2.5 rounded-xl transition-all duration-200 group relative ${
                                activeTab === tab.id 
                                ? 'bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.1)]' 
                                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                            }`}
                        >
                            <tab.icon size={20} strokeWidth={1.5} />
                            {/* Tooltip */}
                            <div className="hidden md:block absolute left-full ml-3 px-2 py-1 bg-black/90 border border-white/10 rounded text-[9px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
                                {tab.label}
                            </div>
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-gradient-to-b from-transparent to-black/20">
                    <div className="p-5 space-y-6">
                        
                        {/* VISUALS TAB */}
                        <div className={activeTab === 'visuals' ? 'block space-y-6' : 'hidden'}>
                            <VisualPanel 
                                isTunnelVisionEnabled={props.isTunnelVisionEnabled} 
                                toggleTunnelVision={props.toggleTunnelVision} 
                                backgroundConfig={store.backgroundConfig} 
                                setBackgroundConfig={store.setBackgroundConfig} 
                            />
                            
                            <div className="h-px bg-white/5" />
                            
                            <ParallaxPanel 
                                parallaxConfig={store.parallaxConfig} 
                                setParallaxConfig={store.setParallaxConfig} 
                            />
                            
                            <div className="h-px bg-white/5" />
                            
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Card Scale</label>
                                </div>
                                <PhysicsSlider label="Mini Card" value={store.cardScale.mini} min={0.5} max={2.0} step={0.1} onChange={(v) => store.setCardScale({ mini: v })} />
                                <PhysicsSlider label="Full Card" value={store.cardScale.full} min={0.5} max={2.0} step={0.1} onChange={(v) => store.setCardScale({ full: v })} />
                            </div>
                        </div>

                        {/* CAMERA TAB */}
                        <div className={activeTab === 'camera' ? 'block' : 'hidden'}>
                            <CameraPanel 
                                cameraConfig={store.cameraConfig} 
                                setCameraConfig={store.setCameraConfig} 
                            />
                        </div>

                        {/* AGENTS TAB */}
                        <div className={activeTab === 'agents' ? 'block' : 'hidden'}>
                            <AgentPanel {...store} />
                        </div>

                        {/* PHYSICS TAB */}
                        <div className={activeTab === 'physics' ? 'block space-y-6' : 'hidden'}>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Rendering Engine</label>
                                </div>
                                <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-xl border border-white/5">
                                    <button 
                                        onClick={() => props.setRenderMode('react')} 
                                        className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${props.renderMode === 'react' ? 'bg-graph-teal text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        <Cpu size={12} /> REACT
                                    </button>
                                    <button 
                                        onClick={() => props.setRenderMode('pixi')} 
                                        className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${props.renderMode === 'pixi' ? 'bg-graph-amber text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        <Zap size={12} /> GPU / PIXI
                                    </button>
                                </div>
                            </div>
                            
                            <div className="h-px bg-white/5" />
                            
                            <PhysicsPanel 
                                physics={props.physics} 
                                handlePhysicsChange={props.handlePhysicsChange} 
                                resetPhysics={props.resetPhysics} 
                            />
                        </div>

                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center rounded-b-2xl">
                Workforce Graph v2.0 • WebGL + PixiJS
            </div>
        </div>
    );
};
```

## File: packages/axura-visual/src/components/controls/GroupPanel.tsx
```typescript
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
```

## File: packages/axura-visual/src/components/controls/PhysicsSlider.tsx
```typescript
import React from 'react';

interface PhysicsSliderProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onChange: (val: number) => void;
}

export const PhysicsSlider: React.FC<PhysicsSliderProps> = ({ label, value, min, max, step, onChange }) => (
    <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-gray-400 font-medium">
            <span>{label}</span>
            <span className="font-mono text-white">{value.toFixed(2)}</span>
        </div>
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-graph-teal [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-125 touch-action-none"
        />
    </div>
);
```

## File: packages/axura-visual/src/components/filters/PropertyFilter.tsx
```typescript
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
```

## File: packages/axura-visual/src/components/DevTools.tsx
```typescript
import React, { useEffect, useState, useRef } from 'react';
import { useGraphStore } from '../store/graphStore';
import { Activity, X, Bug, Cpu, Layers, MousePointer2, GripHorizontal } from 'lucide-react';

export const DevTools: React.FC = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [stats, setStats] = useState({ 
        fps: 0, 
        nodes: 0, 
        edges: 0, 
        zoom: 0,
        groups: 0,
        pointerX: 0,
        pointerY: 0
    });
    
    // Drag state
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const dragStart = useRef({ x: 0, y: 0 });
    const posStart = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        dragStart.current = { x: e.clientX, y: e.clientY };
        posStart.current = { ...position };

        const handleMouseMove = (e: MouseEvent) => {
            const dx = e.clientX - dragStart.current.x;
            const dy = e.clientY - dragStart.current.y;
            setPosition({
                x: posStart.current.x + dx,
                y: posStart.current.y + dy
            });
        };

        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };
    
    const engine = useGraphStore(state => state.engine);
    const data = useGraphStore(state => state.data);
    const requestRef = useRef<number>();

    useEffect(() => {
        if (!isVisible || !engine) return;

        const updateStats = () => {
            if (engine.app && engine.app.ticker) {
                const worldPos = engine.worldContainer ? { x: engine.worldContainer.x, y: engine.worldContainer.y } : { x: 0, y: 0 };
                
                setStats({
                    fps: Math.round(engine.app.ticker.FPS),
                    nodes: data.nodes.length,
                    edges: data.edges.length,
                    zoom: parseFloat(engine.currentZoom.toFixed(2)),
                    groups: engine.computedGroups.size,
                    pointerX: Math.round(worldPos.x),
                    pointerY: Math.round(worldPos.y)
                });
            }
            requestRef.current = requestAnimationFrame(updateStats);
        };

        requestRef.current = requestAnimationFrame(updateStats);

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [isVisible, engine, data]);

    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="fixed bottom-4 left-4 z-50 p-2.5 bg-black/20 hover:bg-black/80 text-gray-500 hover:text-green-400 rounded-lg transition-all backdrop-blur-sm border border-transparent hover:border-green-500/30 active:scale-95 shadow-sm"
                title="Open DevTools"
            >
                <Bug size={18} />
            </button>
        );
    }

    return (
        <div 
            className="fixed bottom-4 left-4 z-50 w-64 bg-[#0a0c0f]/95 border border-green-500/20 rounded-lg shadow-2xl backdrop-blur-md font-mono text-[10px] text-green-400 p-4 select-none animate-in slide-in-from-bottom-2 duration-200"
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        >
            <div 
                className="flex justify-between items-center mb-3 pb-2 border-b border-green-500/20 cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
                    <GripHorizontal size={14} className="text-green-500/30" />
                    <Activity size={14} />
                    Graph Stats
                </div>
                <button 
                    onClick={() => setIsVisible(false)} 
                    className="text-green-500/50 hover:text-green-400 transition-colors p-1"
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <X size={14} />
                </button>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                        <Cpu size={12} />
                        <span>FPS</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className={`font-bold text-sm ${stats.fps < 30 ? 'text-red-500' : 'text-green-400'}`}>
                            {stats.fps}
                        </span>
                        <span className="text-gray-600 text-[9px]">hz</span>
                    </div>
                </div>
                
                <div className="h-px bg-green-500/10 my-2" />

                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-500">Nodes</span>
                        <span className="text-gray-300">{stats.nodes}</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-gray-500">Edges</span>
                        <span className="text-gray-300">{stats.edges}</span>
                    </div>
                    <div className="flex items-center justify-between col-span-2">
                        <div className="flex items-center gap-2 text-gray-500">
                            <Layers size={12} />
                            <span>Active Groups</span>
                        </div>
                        <span className="text-gray-300">{stats.groups}</span>
                    </div>
                </div>
                
                 <div className="h-px bg-green-500/10 my-2" />
                 
                <div className="flex items-center justify-between">
                    <span className="text-gray-500">Zoom Level</span>
                    <span className="text-gray-300">{stats.zoom.toFixed(2)}x</span>
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                        <MousePointer2 size={12} />
                        <span>World Offset</span>
                    </div>
                    <span className="text-gray-300 font-mono">
                        {stats.pointerX}, {stats.pointerY}
                    </span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-gray-500">Device Pixel Ratio</span>
                    <span className="text-gray-300">{window.devicePixelRatio}x</span>
                </div>
            </div>
            
            <div className="mt-4 pt-2 border-t border-green-500/10 text-[9px] text-green-500/30 text-center uppercase tracking-widest font-semibold">
                Workforce Graph Engine
            </div>
        </div>
    );
};
```

## File: packages/axura-visual/src/components/GraphCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { getColorString } from '../utils/helpers';

interface GraphCardProps {
    node: NodeData;
    style?: React.CSSProperties;
    scale?: number;
}

export const GraphCard = React.forwardRef<HTMLDivElement, GraphCardProps>(({ node, style }, ref) => {
    const colorString = getColorString(node.type);

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[200px] -ml-[100px] -mt-[50px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217] rounded-lg border border-white/10 shadow-xl overflow-hidden">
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

## File: packages/axura-visual/src/components/GraphControls.tsx
```typescript
import React from 'react';
import { useGraphStore } from '../store/graphStore';
import { Settings, Group, Filter, Layers } from 'lucide-react';
import { PhysicsConfig } from '../types';
import { GraphInspector } from './controls/GraphInspector';
import { FilterPanel } from './controls/FilterPanel';
import { GroupPanel } from './controls/GroupPanel';
import { LayerPanel } from './controls/LayerPanel';

export const GraphControls: React.FC = () => {
    // Global State
    const activePanel = useGraphStore(state => state.activePanel);
    const setActivePanel = useGraphStore(state => state.setActivePanel);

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

    const togglePanel = (panel: 'settings' | 'filters' | 'group' | 'layers') => {
        setActivePanel(activePanel === panel ? 'none' : panel);
    };

    return (
        <>
            {/* 
              DOCK / TOOLBAR 
              Desktop: Vertical on Left
              Mobile: Horizontal on Bottom
              z-index: 40 (Below Panels, Above Canvas)
            */}
            <div className="pointer-events-auto fixed z-40 transition-all duration-300
                /* Mobile: Bottom Dock */
                bottom-6 left-1/2 -translate-x-1/2 flex-row gap-4
                /* Desktop: Left Sidebar Dock */
                md:bottom-auto md:left-6 md:top-1/2 md:-translate-y-1/2 md:flex-col md:translate-x-0
                
                flex bg-[#0f1217]/80 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl
            ">
                
                <button
                    onClick={() => togglePanel('settings')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'settings'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Settings size={20} strokeWidth={1.5} />
                    {/* Tooltip (Desktop Only) */}
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Inspector
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('group')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'group'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Group size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Grouping
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('filters')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'filters'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Filter size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Data Filter
                    </div>
                </button>

                <div className="w-px h-6 bg-white/10 self-center md:w-6 md:h-px" />

                <button
                    onClick={() => togglePanel('layers')}
                    className={`group relative p-3 rounded-xl transition-all duration-200 flex items-center justify-center
                        ${activePanel === 'layers'
                            ? 'bg-graph-teal/20 text-graph-teal shadow-[0_0_20px_rgba(56,189,186,0.2)]'
                            : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                >
                    <Layers size={20} strokeWidth={1.5} />
                    <div className="hidden md:block absolute left-full ml-4 px-2 py-1 bg-black/80 border border-white/10 rounded text-[10px] uppercase tracking-wider text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                        Layers
                    </div>
                </button>
            </div>

            {/* Panels Container - z-index 50 (Highest) */}
            <GraphInspector
                isOpen={activePanel === 'settings'}
                onClose={() => setActivePanel('none')}
                isTunnelVisionEnabled={isTunnelVisionEnabled}
                toggleTunnelVision={toggleTunnelVision}
                renderMode={renderMode}
                setRenderMode={setRenderMode}
                physics={physics}
                handlePhysicsChange={handlePhysicsChange}
                resetPhysics={resetPhysics}
            />

            <GroupPanel
                isOpen={activePanel === 'group'}
                onClose={() => setActivePanel('none')}
                isGroupingEnabled={isGroupingEnabled}
                toggleGrouping={toggleGrouping}
                groupingField={groupingField}
                setGroupingField={setGroupingField}
            />

            <FilterPanel
                isOpen={activePanel === 'filters'}
                onClose={() => setActivePanel('none')}
            />

            <LayerPanel 
                isOpen={activePanel === 'layers'}
                onClose={() => setActivePanel('none')}
            />
        </>
    );
};
```

## File: packages/axura-visual/src/components/GraphOverlay.tsx
```typescript
import { forwardRef } from 'react';
import { NodeData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { useGraphStore } from '../store/graphStore';

interface GraphOverlayProps {
    nodes: NodeData[];
    setNodeRef: (id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => void;
}

export const GraphOverlay = forwardRef<HTMLDivElement, GraphOverlayProps>(({ nodes, setNodeRef }, ref) => {
    const { mini, full } = useGraphStore(state => state.cardScale);
    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-full h-full pointer-events-none origin-top-left will-change-transform opacity-0 transition-opacity duration-200"
        >
            <div id="mini-overlay" style={{ display: 'none' }}>
                {nodes.map(node => (
                    <MiniCard
                        key={`mini-${node.id}`}
                        node={node}
                        ref={(el) => setNodeRef(node.id, 'mini', el)}
                        style={{ transform: `translate(${node.x}px, ${node.y}px) scale(${mini})` }}
                    />
                ))}
            </div>
            
            <div id="full-overlay" style={{ display: 'none' }}>
                {nodes.map(node => (
                    <GraphCard
                        key={`full-${node.id}`}
                        node={node}
                        ref={(el) => setNodeRef(node.id, 'full', el)}
                        style={{ transform: `translate(${node.x}px, ${node.y}px) scale(${full})` }}
                    />
                ))}
            </div>
        </div>
    );
});
GraphOverlay.displayName = 'GraphOverlay';
```

## File: packages/axura-visual/src/components/MiniCard.tsx
```typescript
import React from 'react';
import { NodeData } from '../types';
import { getTypeIcon, getColorString } from '../utils/helpers';

interface MiniCardProps {
    node: NodeData;
    style?: React.CSSProperties;
}

export const MiniCard = React.forwardRef<HTMLDivElement, MiniCardProps>(({ node, style }, ref) => {
    const colorString = getColorString(node.type);

    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-[140px] -ml-[70px] -mt-[24px] pointer-events-none select-none transition-opacity duration-200"
            style={style}
        >
            <div className="relative group bg-[#0f1217] rounded-lg border border-white/10 shadow-lg overflow-hidden">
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

## File: packages/axura-visual/src/components/Minimap.tsx
```typescript
import React, { useEffect, useRef, useCallback } from 'react';
import { useGraphStore } from '../store/graphStore';
import { getColorHex } from '../utils/helpers';

const CONFIG = {
    RESOLUTION: 600, // High internal resolution for crisp rendering
    NODE_SIZE: 12,   // Scaled relative to resolution
    VIEWPORT_COLOR: 'rgba(59, 130, 246, 0.2)', // Blue-500 transparent
    VIEWPORT_BORDER: 'rgba(59, 130, 246, 0.8)',
    PADDING_FACTOR: 0.2, // 20% padding to ensure nodes don't clip in the circle
};

export const Minimap: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const boundsRef = useRef({ minX: 0, maxX: 0, minY: 0, maxY: 0, scale: 1 });
    const isDragging = useRef(false);

    const engine = useGraphStore(state => state.engine);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

    // Main Render Loop
    const render = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !engine) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Access raw nodes from engine for real-time positions
        // @ts-ignore - Accessing internal graphData for performance
        const nodes = engine.graphData?.nodes || [];
        if (nodes.length === 0) return;

        // 1. Calculate World Bounds
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        
        // Fast bounds calculation
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (n.x < minX) minX = n.x;
            if (n.x > maxX) maxX = n.x;
            if (n.y < minY) minY = n.y;
            if (n.y > maxY) maxY = n.y;
        }

        // Add padding to ensure fit within circle
        const w = maxX - minX;
        const h = maxY - minY;
        const maxDim = Math.max(w, h) || 1000;
        
        // Force a square aspect ratio so we can map it to the circular canvas easily
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        // Apply padding factor
        const paddedSize = maxDim * (1 + CONFIG.PADDING_FACTOR);
        
        const renderMinX = centerX - paddedSize / 2;
        const renderMinY = centerY - paddedSize / 2;

        const scale = canvas.width / paddedSize;

        boundsRef.current = { 
            minX: renderMinX, 
            maxX: renderMinX + paddedSize, 
            minY: renderMinY, 
            maxY: renderMinY + paddedSize, 
            scale 
        };

        // 2. Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 3. Draw Nodes
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            // Map to canvas
            const x = (n.x - renderMinX) * scale;
            const y = (n.y - renderMinY) * scale;

            ctx.beginPath();
            
            // Highlight selected node
            if (n.id === selectedNodeId) {
                ctx.fillStyle = '#ffffff';
                ctx.arc(x, y, CONFIG.NODE_SIZE * 1.5, 0, Math.PI * 2);
                ctx.fill();
                // Glow
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.arc(x, y, CONFIG.NODE_SIZE * 3, 0, Math.PI * 2);
            } else {
                // Use node type color (same as canvas cluster level)
                const colorHex = getColorHex(n.type);
                const color = `#${colorHex.toString(16).padStart(6, '0')}`;
                ctx.fillStyle = color;
                ctx.arc(x, y, CONFIG.NODE_SIZE, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        // 4. Draw Viewport Rect
        const t = engine.getWorldTransform(); // {x, y, scale}
        const screenW = engine.container?.clientWidth || window.innerWidth;
        const screenH = engine.container?.clientHeight || window.innerHeight;

        // Viewport in world coords
        const vx = (-t.x) / t.scale;
        const vy = (-t.y) / t.scale;
        const vw = screenW / t.scale;
        const vh = screenH / t.scale;

        // Map to canvas
        const cvx = (vx - renderMinX) * scale;
        const cvy = (vy - renderMinY) * scale;
        const cvw = vw * scale;
        const cvh = vh * scale;

        ctx.strokeStyle = CONFIG.VIEWPORT_BORDER;
        ctx.lineWidth = 4; // Thicker line for high-res canvas
        ctx.fillStyle = CONFIG.VIEWPORT_COLOR;
        
        ctx.beginPath();
        ctx.rect(cvx, cvy, cvw, cvh);
        ctx.fill();
        ctx.stroke();

    }, [engine, selectedNodeId]);

    // Animation Loop
    useEffect(() => {
        let handle: number;
        const loop = () => {
            render();
            handle = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(handle);
    }, [render]);

    // Interaction Logic
    const handlePointer = (e: React.PointerEvent) => {
        if (e.type === 'pointerdown') {
            isDragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
        } else if (e.type === 'pointerup' || e.type === 'pointerleave') {
            isDragging.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
            return;
        }

        if (!isDragging.current || !engine) return;

        const rect = e.currentTarget.getBoundingClientRect();
        // Normalized position 0..1
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;

        const b = boundsRef.current;
        const worldX = b.minX + nx * (b.maxX - b.minX);
        const worldY = b.minY + ny * (b.maxY - b.minY);

        // Move Engine Camera
        // @ts-ignore - Assuming cameraSystem API exists based on context
        const cam = engine.cameraSystem;
        if (cam && typeof cam.setPosition === 'function') {
            cam.setPosition(worldX, worldY);
        } else {
            // Fallback manual transform logic
             const t = engine.getWorldTransform();
             const screenW = engine.container?.clientWidth || window.innerWidth;
             const screenH = engine.container?.clientHeight || window.innerHeight;
             
             // Center the world coordinate: T = Center - World * Scale
             const tx = (screenW / 2) - worldX * t.scale;
             const ty = (screenH / 2) - worldY * t.scale;
             
             // @ts-ignore
             if (engine.setTransform) engine.setTransform(tx, ty, t.scale);
        }
    };

    return (
        <div 
            className={`
                group relative 
                w-36 h-36 hover:w-72 hover:h-72
                rounded-full 
                bg-slate-950/80 backdrop-blur-md 
                border border-white/10 hover:border-blue-500/50
                shadow-2xl hover:shadow-blue-900/20
                transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]
                overflow-hidden
                cursor-crosshair
                transform origin-center
            `}
            onPointerDown={handlePointer}
            onPointerMove={handlePointer}
            onPointerUp={handlePointer}
            onPointerLeave={handlePointer}
        >
            <canvas 
                ref={canvasRef}
                width={CONFIG.RESOLUTION}
                height={CONFIG.RESOLUTION}
                className="w-full h-full block"
            />
            
            {/* Glossy Overlay */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/5 via-transparent to-transparent pointer-events-none" />
        </div>
    );
};
```

## File: packages/axura-visual/src/components/SearchBar.tsx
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

    const isExpanded = isOpen || query.length > 0;

    return (
        <div 
            ref={containerRef}
            className={`fixed z-50 transition-all duration-300 ease-out font-sans pointer-events-auto
                /* Mobile: Top center with margin, preventing overlap with top-right elements */
                top-4 left-4 right-16
                /* Desktop: Top Left specific width */
                md:top-6 md:left-6 md:right-auto
                ${isExpanded ? 'md:w-96' : 'md:w-12 hover:md:w-96 focus-within:md:w-96'}
            `}
        >
            {/* Input Container */}
            <div className={`
                relative flex items-center bg-[#1c1f26]/90 backdrop-blur-xl border border-white/10 
                rounded-2xl shadow-2xl transition-all duration-200 group overflow-hidden
                ${isOpen ? 'rounded-b-none border-b-0 bg-[#1c1f26]' : 'hover:bg-[#1c1f26]'}
            `}>
                <div className="w-12 flex justify-center items-center text-gray-400 group-focus-within:text-graph-teal transition-colors shrink-0">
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

                <div className="pr-3 flex items-center gap-2 shrink-0">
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

## File: packages/axura-visual/src/components/ZoomControls.tsx
```typescript
import React, { useRef } from 'react';
import { useGraphStore } from '../store/graphStore';

export const ZoomControls: React.FC = () => {
    const currentLevelDef = useGraphStore(state => state.currentLevelDef);
    const zoomIn = useGraphStore(state => state.zoomIn);
    const zoomOut = useGraphStore(state => state.zoomOut);
    const fitView = useGraphStore(state => state.fitView);
    const fitToFocusedNode = useGraphStore(state => state.fitToFocusedNode);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);
    const engine = useGraphStore(state => state.engine);
    const activePanel = useGraphStore(state => state.activePanel);

    const centerButtonClickTimeRef = useRef<number>(0);
    const centerButtonClickCountRef = useRef<number>(0);
    const centerButtonTimerRef = useRef<NodeJS.Timeout | null>(null);

    const handleCenter = (e: React.MouseEvent) => {
        // Prevent event from bubbling to canvas (which would trigger InputSystem's double-tap)
        e.stopPropagation();
        
        const now = Date.now();
        const timeSinceLastClick = now - centerButtonClickTimeRef.current;

        // Reset if too much time has passed
        if (timeSinceLastClick > 400) {
            centerButtonClickCountRef.current = 0;
        }

        centerButtonClickCountRef.current++;
        centerButtonClickTimeRef.current = now;

        // Clear existing timer
        if (centerButtonTimerRef.current) {
            clearTimeout(centerButtonTimerRef.current);
            centerButtonTimerRef.current = null;
        }

        // Wait to distinguish single vs double click
        centerButtonTimerRef.current = setTimeout(() => {
            if (centerButtonClickCountRef.current === 1) {
                // Single click behavior
                if (selectedNodeId && engine) {
                    // Check if we're currently in bounds tracking mode
                    const isBoundsTracking = engine.cameraSystem.isBoundsTrackingActive();
                    
                    if (isBoundsTracking) {
                        // User wants to switch from bounds tracking to single node tracking
                        engine.cameraSystem.stopTracking();
                        engine.cameraSystem.trackNode(selectedNodeId);
                    } else {
                        // Normal single-click: Track selected node
                        engine.cameraSystem.trackNode(selectedNodeId);
                    }
                } else {
                    fitView();
                }
            } else if (centerButtonClickCountRef.current >= 2) {
                // Double click: Fit to focused node with edges and relations
                if (selectedNodeId) {
                    fitToFocusedNode();
                } else {
                    fitView();
                }
            }

            centerButtonClickCountRef.current = 0;
            centerButtonTimerRef.current = null;
        }, 250);
    };

    // On mobile: Hide controls if a panel is open to prevent overlap with bottom sheet
    const visibilityClass = activePanel !== 'none' ? 'md:opacity-100 opacity-0 pointer-events-none' : 'opacity-100';

    return (
        <>
            {/* Info Box: Top-Left (Desktop), Top-Center (Mobile) */}
            <div className={`fixed top-4 left-1/2 -translate-x-1/2 md:left-24 md:translate-x-0 bg-[#0f1217]/80 border border-white/10 rounded-full px-5 py-2 text-graph-teal text-[10px] tracking-widest uppercase backdrop-blur-md z-30 select-none shadow-lg pointer-events-none transition-opacity duration-300 ${visibilityClass}`}>
                <span className="text-white font-bold mr-2">{currentLevelDef.name}</span>
                <span className="text-white/40">LEVEL {currentLevelDef.detail}</span>
            </div>

            {/* Zoom Buttons: Bottom Right Navigation Cluster */}
            <div className={`pointer-events-auto fixed bottom-24 right-4 md:bottom-8 md:right-8 flex flex-col gap-2 z-30 transition-opacity duration-300 ${visibilityClass}`}>
                <div className="bg-[#0f1217]/80 backdrop-blur-xl border border-white/10 rounded-xl p-1.5 flex flex-col gap-1 shadow-2xl">
                    <button 
                        onClick={zoomIn}
                        className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all active:scale-95 flex items-center justify-center text-lg"
                        aria-label="Zoom In"
                    >
                        +
                    </button>
                    <button 
                        onClick={zoomOut}
                        className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all active:scale-95 flex items-center justify-center text-lg"
                        aria-label="Zoom Out"
                    >
                        −
                    </button>
                    <div className="w-full h-px bg-white/10 my-0.5" />
                    <button 
                        onClick={handleCenter}
                        className="w-10 h-10 bg-graph-teal/10 hover:bg-graph-teal/20 text-graph-teal rounded-lg transition-all active:scale-95 flex items-center justify-center"
                        aria-label="Fit View"
                    >
                        ◎
                    </button>
                </div>
            </div>
            
            <div id="focus-hint" className="fixed top-20 left-1/2 -translate-x-1/2 md:top-6 bg-graph-panel border border-graph-amber/30 rounded-lg px-5 py-2.5 text-graph-amber text-[11px] tracking-wider backdrop-blur-sm z-50 opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap">
                <span className="md:hidden">Pinch to zoom • Drag to pan</span>
                <span className="hidden md:inline">Scroll to zoom • Drag to pan • Click node to focus</span>
            </div>
        </>
    );
};
```

## File: packages/axura-visual/src/hooks/useMinimap.ts
```typescript
import { useEffect, useRef, useState } from 'react';
import { COLORS } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';

export const useMinimap = (expanded: boolean) => {
    const data = useGraphStore(state => state.data);
    const engine = useGraphStore(state => state.engine);
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();
    
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const minimapDragStart = useRef({ x: 0, y: 0 });
    const positionStart = useRef({ x: 0, y: 0 });
    
    const transformRef = useRef<{
        scale: number;
        offsetX: number;
        offsetY: number;
        bounds: { minX: number; minY: number; maxX: number; maxY: number };
    }>({ scale: 1, offsetX: 0, offsetY: 0, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } });
    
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
        const scale = Math.min((width - margin * 2) / contentWidth, (height - margin * 2) / contentHeight);
        
        const offsetX = (width - contentWidth * scale) / 2 - minX * scale + padding * scale;
        const offsetY = (height - contentHeight * scale) / 2 - minY * scale + padding * scale;
        
        transformRef.current = { scale, offsetX, offsetY, bounds: { minX, minY, maxX, maxY } };
        
        const render = () => {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = 'rgba(10, 12, 15, 0.5)';
            ctx.fillRect(0, 0, width, height);
            
            data.nodes.forEach(node => {
                const cx = node.x * scale + offsetX;
                const cy = node.y * scale + offsetY;
                if (cx < -5 || cx > width + 5 || cy < -5 || cy > height + 5) return;
                
                const colorHex = COLORS[node.type as keyof typeof COLORS] as number;
                const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;
                ctx.beginPath();
                ctx.arc(cx, cy, expanded ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = colorString;
                ctx.fill();
            });
            
            if (engine && engine.app.renderer) {
                const wt = engine.getWorldTransform();
                const vpX = (-wt.x / wt.scale) * scale + offsetX;
                const vpY = (-wt.y / wt.scale) * scale + offsetY;
                const vpW = (engine.app.screen.width / wt.scale) * scale;
                const vpH = (engine.app.screen.height / wt.scale) * scale;
                
                ctx.strokeStyle = '#38bdba';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(vpX, vpY, vpW, vpH);
                ctx.fillStyle = 'rgba(56, 189, 186, 0.1)';
                ctx.fillRect(vpX, vpY, vpW, vpH);
            }
            animationRef.current = requestAnimationFrame(render);
        };
        render();
        return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
    }, [data, engine, expanded]);

    // Handlers... (drag, pan) - condensed for brevity but functional
    const handleMinimapMouseDown = (e: React.MouseEvent) => {
        minimapDragStart.current = { x: e.clientX, y: e.clientY };
        positionStart.current = { ...position };
        const mm = (ev: MouseEvent) => {
            setPosition({
                x: positionStart.current.x + (ev.clientX - minimapDragStart.current.x),
                y: positionStart.current.y + (ev.clientY - minimapDragStart.current.y)
            });
        };
        const mu = () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
        window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };

    const handleCanvasMouseDown = (e: React.MouseEvent) => {
        if (!engine) return;
        const start = { x: e.clientX, y: e.clientY };
        const wStart = engine.getWorldTransform();
        const mm = (ev: MouseEvent) => {
            const dx = (ev.clientX - start.x) / transformRef.current.scale;
            const dy = (ev.clientY - start.y) / transformRef.current.scale;
            engine.worldContainer.x = wStart.x - dx * engine.currentZoom;
            engine.worldContainer.y = wStart.y - dy * engine.currentZoom;
        };
        const mu = (ev: MouseEvent) => {
            window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
            if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) {
                const rect = canvasRef.current!.getBoundingClientRect();
                const wx = (ev.clientX - rect.left - transformRef.current.offsetX) / transformRef.current.scale;
                const wy = (ev.clientY - rect.top - transformRef.current.offsetY) / transformRef.current.scale;
                engine.panTo(wx, wy);
            }
        };
        window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };

    return { canvasRef, position, handleMinimapMouseDown, handleCanvasMouseDown };
};
```

## File: packages/axura-visual/src/index.ts
```typescript
export { AxuraGraph } from './components/AxuraGraph';
export { ZoomControls } from './components/ZoomControls';
export { GraphCard } from './components/GraphCard';
export { MiniCard } from './components/MiniCard';
export { Minimap } from './components/Minimap';
export { GraphControls } from './components/GraphControls';
export { DevTools } from './components/DevTools';
export { useGraphStore } from './store/graphStore';
export * from './types';
```

## File: packages/axura-visual/src/components/controls/LayerPanel.tsx
```typescript
import React from 'react';
import { Layers, Eye, EyeOff, ChevronUp, ChevronDown, GripVertical, X } from 'lucide-react';
import { useGraphStore } from '../../store/graphStore';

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
```

## File: packages/axura-visual/src/components/AxuraGraph.tsx
```typescript
import React, { useEffect, useRef, useCallback } from 'react';
import { GraphEngine } from '@axura/renderer-pixi';
import { ZoomControls } from './ZoomControls';
import { GraphControls } from './GraphControls';
import { DevTools } from './DevTools';
import { GraphData } from '../types';
import { Minimap } from './Minimap';
import { useGraphStore } from '../store/graphStore';
import { GraphOverlay } from './GraphOverlay';
import { SearchBar } from './SearchBar';

export interface AxuraGraphProps {
    data: GraphData;
    className?: string;
    showUI?: boolean;
}

export const AxuraGraph: React.FC<AxuraGraphProps> = ({ data, className, showUI = true }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GraphEngine | null>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const vignetteRef = useRef<HTMLDivElement>(null);
    const nodeRefsMap = useRef<Map<string | number, { mini: HTMLDivElement | null, full: HTMLDivElement | null }>>(new Map());

    const [visibleNodes, setVisibleNodes] = React.useState<typeof data.nodes>([]);
    const lastFilterTime = useRef(0);
    const prevVisibleIds = useRef<string>('');

    const setEngine = useGraphStore(state => state.setEngine);
    const setData = useGraphStore(state => state.setData);

    // Reactive State for Vignette Stability
    // We subscribe here so the component reacts immediately to UI changes
    const isTunnelVisionEnabled = useGraphStore(state => state.isTunnelVisionEnabled);
    const selectedNodeId = useGraphStore(state => state.selectedNodeId);

    useEffect(() => {
        setData(data);
    }, [data, setData]);

    // Engine reference is managed via store subscription
    // Filter syncing is now managed internally by the GraphEngine via store subscription

    useEffect(() => {
        if (!containerRef.current) return;

        const engine = new GraphEngine(containerRef.current);
        engine.init(data);
        engine.setGroupingEnabled(useGraphStore.getState().isGroupingEnabled);
        engineRef.current = engine;
        setEngine(engine);

        engine.onTick = () => {
            if (!overlayRef.current) return;
            const level = engine.getCurrentZoomLevelDef();
            const detail = level.detail;
            const renderMode = useGraphStore.getState().renderMode;

            // Viewport Culling for React Components
            // We only calculate this if we are in React mode and at a zoom level where cards are visible
            const showMini = detail === 4;
            const showFull = detail === 5;
            const shouldRenderOverlay = renderMode === 'react' && (showMini || showFull);

            const currentNodes = engine.graphData.nodes;

            if (shouldRenderOverlay) {
                const now = Date.now();
                // Throttle the bounding box calculation and state update
                if (now - lastFilterTime.current > 100) {
                    lastFilterTime.current = now;

                    const t = engine.getWorldTransform();
                    const screenW = containerRef.current?.clientWidth || window.innerWidth;
                    const screenH = containerRef.current?.clientHeight || window.innerHeight;

                    // Add padding to prevent pop-in during panning (in world units)
                    const padding = 600;
                    const worldLeft = (-t.x - padding) / t.scale;
                    const worldTop = (-t.y - padding) / t.scale;
                    const worldRight = (screenW - t.x + padding) / t.scale;
                    const worldBottom = (screenH - t.y + padding) / t.scale;

                    const nextVisibleNodes = currentNodes.filter(n =>
                        !n._isHidden &&
                        n.x >= worldLeft && n.x <= worldRight &&
                        n.y >= worldTop && n.y <= worldBottom
                    );

                    // Sort to ensure stable key generation if needed, but ID string check is enough
                    const ids = nextVisibleNodes.map(n => n.id).sort().join(',');
                    if (ids !== prevVisibleIds.current) {
                        prevVisibleIds.current = ids;
                        setVisibleNodes(nextVisibleNodes);
                    }
                }
            } else {
                // If overlay is hidden or using Pixi render mode, clear React nodes to save memory
                if (prevVisibleIds.current !== '') {
                    prevVisibleIds.current = '';
                    setVisibleNodes([]);
                }
            }

            // If Pixi mode is active, hide the entire overlay layer
            if (renderMode === 'pixi') {
                overlayRef.current.style.display = 'none';
                return;
            }
            overlayRef.current.style.display = 'block';

            overlayRef.current.style.opacity = (showMini || showFull) ? '1' : '0';

            // Direct DOM manipulation for performance
            const mini = overlayRef.current.querySelector('#mini-overlay') as HTMLElement;
            const full = overlayRef.current.querySelector('#full-overlay') as HTMLElement;
            if (mini) mini.style.display = showMini ? 'block' : 'none';
            if (full) full.style.display = showFull ? 'block' : 'none';

            const t = engine.getWorldTransform();
            overlayRef.current.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

            // Access state directly for performance in tick loop
            const tickState = useGraphStore.getState();
            const isTunnel = tickState.isTunnelVisionEnabled;
            const selectedId = tickState.selectedNodeId;
            // Get current scales from state to apply during animation loop
            const { mini: miniScale, full: fullScale } = tickState.cardScale;

            if (vignetteRef.current) {
                if (isTunnel && selectedId) {
                    // The active class is now managed by useEffect, but we still update position here
                    const selectedNode = currentNodes.find(n => n.id === selectedId);
                    if (selectedNode) {
                        const screenX = selectedNode.x * t.scale + t.x;
                        const screenY = selectedNode.y * t.scale + t.y;
                        vignetteRef.current.style.setProperty('--focus-x', `${screenX}px`);
                        vignetteRef.current.style.setProperty('--focus-y', `${screenY}px`);
                    }
                }
            }

            // Sync positions for visible nodes
            currentNodes.forEach((node, index) => {
                const refs = nodeRefsMap.current.get(node.id);
                if (refs && (refs.mini || refs.full)) {
                    // Calculate parallax offset for 3D effect
                    const parallaxOffset = engine.renderSystem.calculateParallaxOffset(node, engine.cameraSystem);
                    const parallaxScale = engine.renderSystem.calculateParallaxScale(node);

                    // Base position with parallax offset
                    const baseX = node.x + parallaxOffset.x;
                    const baseY = node.y + parallaxOffset.y;
                    const baseTransform = `translate(${baseX}px, ${baseY}px)`;

                    let opacity = '0.15';
                    // Base visibility logic: Highlight connected nodes, dim others
                    const isFocused = engine.isNodeFocusedByIndex(index);
                    opacity = isFocused ? '1' : '0.2'; // Slightly brighter dim to allow vignette to do the work

                    if (refs.mini) {
                        refs.mini.style.transform = `${baseTransform} scale(${miniScale * parallaxScale})`;
                        refs.mini.style.opacity = opacity;
                    }
                    if (refs.full) {
                        refs.full.style.transform = `${baseTransform} scale(${fullScale * parallaxScale})`;
                        refs.full.style.opacity = opacity;
                    }
                }
            });
        };

        const hint = document.getElementById('focus-hint');
        if (hint) {
            hint.style.opacity = '1';
            setTimeout(() => { if (hint) hint.style.opacity = '0'; }, 3000);
        }

        return () => {
            engine.onTick = null;
            setEngine(null);
            engine.destroy();
            engineRef.current = null;
        };
    }, []);

    // Dedicated Effect for Vignette State Stability
    // This ensures that even if the engine tick is busy or delayed, the UI state is respected immediately.
    // Vignette is temporarily deactivated during bounds tracking (when viewing focused node + connections)
    useEffect(() => {
        if (!vignetteRef.current || !engineRef.current) return;

        const isBoundsTracking = engineRef.current.cameraSystem.isBoundsTrackingActive();

        // Deactivate vignette if bounds tracking is active, otherwise respect tunnel vision state
        if (isBoundsTracking) {
            vignetteRef.current.classList.remove('active');
        } else if (isTunnelVisionEnabled && selectedNodeId) {
            vignetteRef.current.classList.add('active');
        } else {
            vignetteRef.current.classList.remove('active');
        }
    }, [isTunnelVisionEnabled, selectedNodeId]);

    // Poll for bounds tracking state changes (since it's not in store)
    useEffect(() => {
        if (!vignetteRef.current || !engineRef.current) return;

        const checkBoundsTracking = () => {
            if (!vignetteRef.current || !engineRef.current) return;

            const isBoundsTracking = engineRef.current.cameraSystem.isBoundsTrackingActive();

            // Update vignette state based on bounds tracking
            if (isBoundsTracking) {
                vignetteRef.current.classList.remove('active');
            } else if (isTunnelVisionEnabled && selectedNodeId) {
                vignetteRef.current.classList.add('active');
            } else {
                vignetteRef.current.classList.remove('active');
            }
        };

        // Check periodically for bounds tracking state
        const interval = setInterval(checkBoundsTracking, 100);

        return () => clearInterval(interval);
    }, [isTunnelVisionEnabled, selectedNodeId]);

    const setNodeRef = useCallback((id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => {
        const existing = nodeRefsMap.current.get(id) || { mini: null, full: null };
        if (type === 'mini') existing.mini = el;
        else existing.full = el;

        if (!existing.mini && !existing.full) {
            nodeRefsMap.current.delete(id);
        } else {
            nodeRefsMap.current.set(id, existing);
        }
    }, []);

    return (
        <div className="relative w-full h-full bg-graph-bg overflow-hidden font-mono touch-none">
            <div ref={containerRef} className={`w-full h-full absolute inset-0 ${className || ''}`} />

            <GraphOverlay
                ref={overlayRef}
                nodes={visibleNodes}
                setNodeRef={setNodeRef}
            />

            <div
                ref={vignetteRef}
                className="blinders-vignette"
                style={{
                    '--focus-x': '50%',
                    '--focus-y': '50%'
                } as React.CSSProperties}
            />

            {showUI && (
                <>
                    {/* Search Bar - Top Left (Desktop) / Top Center (Mobile) */}
                    <SearchBar />

                    {/* Main Dock and Panels (Highest Priority) */}
                    <GraphControls />

                    {/* Navigation Layer (Fade out when panels open on mobile) */}
                    <ZoomControls />

                    <div className="fixed top-0 right-0 p-4 z-50 pointer-events-auto">
                        <DevTools />
                    </div>

                    {/* Minimap Wrapper */}
                    <div className="fixed z-[100] top-6 right-6 pointer-events-auto">
                        <Minimap />
                    </div>
                </>
            )}
        </div>
    );
};
```

## File: packages/axura-visual/src/store/filterStore.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/src/store/graphStore.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/src/utils/constants.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/src/utils/helpers.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/tsconfig.json
```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },
    "outDir": "./dist",
    "noEmit": false,
    "emitDeclarationOnly": true
  },
  "include": ["src"]
}
```

## File: tsconfig.json
```json
{
  "files": [],
  "references": [
    { "path": "./packages/axura-visual" },
    { "path": "./apps/web" }
  ],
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
    "composite": true,
    "declaration": true,
    "declarationMap": true,
    "forceConsistentCasingInFileNames": true
  },
  "exclude": ["node_modules", "dist", "build"]
}
```

## File: packages/axura-visual/src/types/agent.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/src/types/filter.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/src/types/index.ts
```typescript
export * from '@axura/renderer-pixi';
```

## File: packages/axura-visual/package.json
```json
{
  "name": "@axura/visual",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/axura-visual.umd.js",
  "module": "./dist/axura-visual.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/axura-visual.es.js",
      "require": "./dist/axura-visual.umd.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": [
    "dist"
  ],
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "check": "tsc --noEmit"
  },
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },
  "dependencies": {
    "@axura/renderer-pixi": "workspace:*",
    "@axura/schema": "workspace:*",
    "clsx": "2.1.1",
    "gsap": "^3.12.5",
    "lucide-react": "^0.563.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@types/react": "18.3.27",
    "@types/react-dom": "18.3.7",
    "@vitejs/plugin-react-swc": "3.11.0",
    "autoprefixer": "10.4.23",
    "tailwindcss": "3.4.19",
    "typescript": "5.9.3",
    "vite": "5.4.21",
    "vite-plugin-dts": "^4.5.4"
  }
}
```

## File: packages/axura-visual/vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import dts from 'vite-plugin-dts';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    dts({
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.json',
      outDir: './dist',
      rollupTypes: false,
    }),
  ],
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'AxuraVisual',
      fileName: (format) => `axura-visual.${format}.js`
    },
    rollupOptions: {
      external: ['react', 'react-dom', '@axura/schema', '@axura/renderer-pixi'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          '@axura/renderer-pixi': 'AxuraRendererPixi'
        }
      }
    }
  }
});
```

## File: package.json
```json
{
  "name": "axura-visual-monorepo",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "workspaces": [
    "packages/*",
    "apps/*"
  ],
  "scripts": {
    "dev": "bun --filter axura-web dev",
    "build": "bun --filter '*' build",
    "check": "bun --filter '*' check",
    "lint": "biome check .",
    "format": "biome check --write ."
  },
  "dependencies": {
    "clsx": "2.1.1",
    "gsap": "^3.12.5",
    "lucide-react": "^0.563.0",
    "pixi.js": "8.15.0",
    "tailwind-merge": "2.6.0",
    "zustand": "4.5.7"
  },
  "devDependencies": {
    "@biomejs/biome": "1.9.4",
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
