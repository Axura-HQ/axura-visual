# Directory Structure
```
src/
  components/
    controls/
      GraphInspector.tsx
      PhysicsSlider.tsx
  engine/
    systems/
      AgentSystem.ts
    GraphEngine.ts
  store/
    graphStore.ts
  types.ts
```

# Files

## File: src/components/controls/PhysicsSlider.tsx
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

## File: src/engine/systems/AgentSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { NodeData } from '../../types';

export interface AgentData {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'human' | 'ai';
  name: string;
  energy: number;
  targetNodeId?: string | number | null;
  isBeaming: boolean;
  beamProgress: number;
  color: number;
  size: number;
  pulsePhase: number;
  rotation: number;
  rotationSpeed: number;
  orbitCenterX: number;
  orbitCenterY: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  floatOffset: number;
  floatSpeed: number;
  trail: { x: number; y: number; alpha: number }[];
  // Edge entrance/exit
  isEntering: boolean;
  isExiting: boolean;
  entranceProgress: number;
  exitProgress: number;
  entranceEdge: 'top' | 'bottom' | 'left' | 'right';
  exitEdge: 'top' | 'bottom' | 'left' | 'right';
  // Collision avoidance
  avoidanceVector: { x: number; y: number };
  avoidanceStrength: number;
}

export class AgentSystem {
  app: PIXI.Application;
  container: PIXI.Container;
  agents: AgentData[] = [];
  agentSprites: Map<string, PIXI.Container> = new Map();
  beamGraphics: PIXI.Graphics;
  trailGraphics: PIXI.Graphics;
  
  // Performance: Object pools
  private haloPool: PIXI.Graphics[] = [];
  private bodyPool: PIXI.Graphics[] = [];
  private corePool: PIXI.Graphics[] = [];
  private ringPool: PIXI.Graphics[] = [];
  private labelPool: PIXI.Text[] = [];
  
  // Visual configuration
  private config = {
    agentCount: 12,
    humanRatio: 0.5,
    colors: {
      human: 0x38bdf8, // Cyan blue
      ai: 0xa855f7,    // Purple
      beamHuman: 0x7dd3fc,
      beamAI: 0xd8b4fe
    },
    glowIntensity: 1.5,
    trailLength: 8,
    orbitSpeedBase: 0.0003,
    floatSpeedBase: 0.002,
    worldBounds: { width: 2000, height: 2000 },
    // Collision avoidance
    nodeAvoidanceRadius: 80,
    avoidanceStrength: 0.15,
    // Edge entrance/exit
    entranceDuration: 2000, // ms
    exitDuration: 1500, // ms
    edgeMargin: 100
  };

  // Time tracking
  private time = 0;

  constructor(app: PIXI.Application, worldBounds?: { width: number; height: number }) {
    this.app = app;
    this.container = new PIXI.Container();
    this.container.eventMode = 'none';
    
    if (worldBounds) {
      this.config.worldBounds = worldBounds;
    }

    // Create graphics layers
    this.trailGraphics = new PIXI.Graphics();
    this.beamGraphics = new PIXI.Graphics();
    
    this.container.addChild(this.trailGraphics);
    this.container.addChild(this.beamGraphics);

    this.initializeAgents();
  }

  private initializeAgents() {
    const centerX = 0;
    const centerY = 0;
    const edges: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right'];

    for (let i = 0; i < this.config.agentCount; i++) {
      const isHuman = i < this.config.agentCount * this.config.humanRatio;
      const angle = (i / this.config.agentCount) * Math.PI * 2;
      const radius = 300 + Math.random() * 400;
      
      // Determine entrance edge (distribute evenly)
      const entranceEdge = edges[i % edges.length];
      
      // Calculate starting position at edge
      const edgePos = this.getEdgePosition(entranceEdge);
      
      const agent: AgentData = {
        id: `agent-${i}`,
        x: edgePos.x,
        y: edgePos.y,
        vx: 0,
        vy: 0,
        type: isHuman ? 'human' : 'ai',
        name: isHuman ? `Operator ${i + 1}` : `AI Unit ${i + 1}`,
        energy: 0.7 + Math.random() * 0.3,
        targetNodeId: null,
        isBeaming: false,
        beamProgress: 0,
        color: isHuman ? this.config.colors.human : this.config.colors.ai,
        size: isHuman ? 12 : 10,
        pulsePhase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        orbitCenterX: centerX,
        orbitCenterY: centerY,
        orbitRadius: radius,
        orbitAngle: angle,
        orbitSpeed: this.config.orbitSpeedBase * (0.5 + Math.random()),
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: this.config.floatSpeedBase * (0.8 + Math.random() * 0.4),
        trail: [],
        // Edge entrance/exit
        isEntering: true,
        isExiting: false,
        entranceProgress: 0,
        exitProgress: 0,
        entranceEdge,
        exitEdge: 'right',
        // Collision avoidance
        avoidanceVector: { x: 0, y: 0 },
        avoidanceStrength: 0
      };

      this.agents.push(agent);
      this.createAgentVisual(agent);
    }
  }

  private getEdgePosition(edge: 'top' | 'bottom' | 'left' | 'right'): { x: number; y: number } {
    const margin = this.config.edgeMargin;
    const spread = this.config.worldBounds.width * 0.8;
    const offset = (Math.random() - 0.5) * spread;
    
    switch (edge) {
      case 'top':
        return { x: offset, y: -this.config.worldBounds.height / 2 - margin };
      case 'bottom':
        return { x: offset, y: this.config.worldBounds.height / 2 + margin };
      case 'left':
        return { x: -this.config.worldBounds.width / 2 - margin, y: offset };
      case 'right':
        return { x: this.config.worldBounds.width / 2 + margin, y: offset };
    }
  }

  // Performance: Object pooling for graphics
  private getFromPool<T>(pool: T[], factory: () => T): T {
    return pool.length > 0 ? pool.pop()! : factory();
  }

  private returnToPool<T>(pool: T[], item: T) {
    pool.push(item);
  }

  private createAgentVisual(agent: AgentData) {
    const container = new PIXI.Container();
    container.x = agent.x;
    container.y = agent.y;

    // Outer glow (halo) - from pool
    const halo = this.getFromPool(this.haloPool, () => new PIXI.Graphics());
    this.drawHalo(halo, agent);
    halo.name = 'halo';
    container.addChild(halo);

    // Core body - from pool
    const body = this.getFromPool(this.bodyPool, () => new PIXI.Graphics());
    this.drawBody(body, agent);
    body.name = 'body';
    container.addChild(body);

    // Inner core glow - from pool
    const core = this.getFromPool(this.corePool, () => new PIXI.Graphics());
    this.drawCore(core, agent);
    core.name = 'core';
    container.addChild(core);

    // Status ring (rotating) - from pool
    const ring = this.getFromPool(this.ringPool, () => new PIXI.Graphics());
    this.drawRing(ring, agent);
    ring.name = 'ring';
    container.addChild(ring);

    // Label (only visible on hover/zoom) - from pool
    const label = this.getFromPool(this.labelPool, () => new PIXI.Text({
      text: agent.name,
      style: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 10,
        fill: agent.color,
        align: 'center'
      }
    }));
    label.anchor.set(0.5, 0);
    label.y = agent.size + 8;
    label.alpha = 0;
    label.name = 'label';
    container.addChild(label);

    this.container.addChild(container);
    this.agentSprites.set(agent.id, container);

    // Entrance animation
    container.scale.set(0);
    gsap.to(container.scale, {
      x: 1,
      y: 1,
      duration: 0.8,
      ease: 'back.out(1.7)',
      delay: Math.random() * 0.5
    });
  }

  private drawHalo(g: PIXI.Graphics, agent: AgentData) {
    const haloSize = agent.size * 3;
    const alpha = 0.15 * agent.energy;
    
    g.clear();
    g.circle(0, 0, haloSize);
    g.fill({ color: agent.color, alpha });
    
    // Add blur filter for glow effect
    const blurFilter = new PIXI.BlurFilter();
    blurFilter.strength = 8;
    g.filters = [blurFilter];
  }

  private drawBody(g: PIXI.Graphics, agent: AgentData) {
    g.clear();
    
    if (agent.type === 'human') {
      // Human agents: Diamond shape
      g.moveTo(0, -agent.size);
      g.lineTo(agent.size * 0.7, 0);
      g.lineTo(0, agent.size);
      g.lineTo(-agent.size * 0.7, 0);
      g.closePath();
    } else {
      // AI agents: Hexagon shape
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * agent.size;
        const y = Math.sin(angle) * agent.size;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    }
    
    g.fill({ color: agent.color, alpha: 0.3 });
    g.stroke({ color: agent.color, width: 2, alpha: 0.8 });
  }

  private drawCore(g: PIXI.Graphics, agent: AgentData) {
    g.clear();
    g.circle(0, 0, agent.size * 0.4);
    g.fill({ color: 0xffffff, alpha: 0.9 });
    
    // Inner glow
    g.circle(0, 0, agent.size * 0.25);
    g.fill({ color: agent.color, alpha: 1 });
  }

  private drawRing(g: PIXI.Graphics, agent: AgentData) {
    const ringRadius = agent.size * 1.5;
    g.clear();
    
    // Dashed ring effect
    const segments = 12;
    for (let i = 0; i < segments; i += 2) {
      const startAngle = (i / segments) * Math.PI * 2;
      const endAngle = ((i + 1) / segments) * Math.PI * 2;
      
      g.arc(0, 0, ringRadius, startAngle, endAngle);
    }
    
    g.stroke({ color: agent.color, width: 1, alpha: 0.4 });
  }

  update(delta: number, nodes: NodeData[]) {
    this.time += delta;
    
    // Update agent positions and states
    this.agents.forEach(agent => {
      this.updateAgent(agent, delta, nodes);
    });

    // Update visuals
    this.updateVisuals();
    
    // Render trails
    this.renderTrails();
    
    // Render beams (if any)
    this.renderBeams(nodes);
  }

  private updateAgent(agent: AgentData, delta: number, nodes: NodeData[]) {
    // Handle entrance animation
    if (agent.isEntering) {
      agent.entranceProgress += delta * 16.67; // Convert to ms
      const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
      
      // Easing function for smooth entrance
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      
      // Calculate target orbital position
      const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Interpolate from edge to target
      const edgePos = this.getEdgePosition(agent.entranceEdge);
      agent.x = edgePos.x + (targetX - edgePos.x) * easedProgress;
      agent.y = edgePos.y + (targetY - edgePos.y) * easedProgress;
      
      if (progress >= 1) {
        agent.isEntering = false;
      }
      return; // Skip normal movement during entrance
    }
    
    // Handle exit animation
    if (agent.isExiting) {
      agent.exitProgress += delta * 16.67;
      const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
      
      // Easing function for smooth exit
      const easedProgress = Math.pow(progress, 2);
      
      // Calculate exit edge position
      const edgePos = this.getEdgePosition(agent.exitEdge);
      
      // Calculate current orbital position (starting point)
      const currentX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const currentY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Interpolate from current to edge
      agent.x = currentX + (edgePos.x - currentX) * easedProgress;
      agent.y = currentY + (edgePos.y - currentY) * easedProgress;
      
      if (progress >= 1) {
        // Reset agent for re-entry
        agent.isExiting = false;
        agent.exitProgress = 0;
        agent.isEntering = true;
        agent.entranceProgress = 0;
        agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
      }
      return; // Skip normal movement during exit
    }
    
    // Normal orbital movement
    agent.orbitAngle += agent.orbitSpeed * delta;
    
    // Floating motion (vertical bob)
    const floatY = Math.sin(this.time * agent.floatSpeed + agent.floatOffset) * 15;
    const floatX = Math.cos(this.time * agent.floatSpeed * 0.7 + agent.floatOffset) * 8;
    
    // Calculate target position
    let targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius + floatX;
    let targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6 + floatY;
    
    // Collision avoidance with nodes
    const avoidance = this.calculateNodeAvoidance(agent, nodes);
    targetX += avoidance.x;
    targetY += avoidance.y;
    
    // Smooth movement
    const dx = targetX - agent.x;
    const dy = targetY - agent.y;
    agent.vx = dx * 0.05;
    agent.vy = dy * 0.05;
    
    agent.x += agent.vx * delta;
    agent.y += agent.vy * delta;
    
    // Update rotation
    agent.rotation += agent.rotationSpeed * delta;
    
    // Update pulse
    agent.pulsePhase += 0.05 * delta;
    
    // Energy fluctuation
    agent.energy = 0.7 + Math.sin(this.time * 0.001 + agent.pulsePhase) * 0.2;

    // Update trail
    agent.trail.unshift({ x: agent.x, y: agent.y, alpha: 1 });
    if (agent.trail.length > this.config.trailLength) {
      agent.trail.pop();
    }
    agent.trail.forEach((t, i) => {
      t.alpha = 1 - (i / agent.trail.length);
    });

    // Update beam progress if beaming
    if (agent.isBeaming && agent.targetNodeId) {
      agent.beamProgress = Math.min(1, agent.beamProgress + 0.02 * delta);
    } else {
      agent.beamProgress = Math.max(0, agent.beamProgress - 0.05 * delta);
      if (agent.beamProgress <= 0) {
        agent.isBeaming = false;
      }
    }
  }

  private calculateNodeAvoidance(agent: AgentData, nodes: NodeData[]): { x: number; y: number } {
    let avoidanceX = 0;
    let avoidanceY = 0;
    const avoidanceRadius = this.config.nodeAvoidanceRadius;
    
    for (const node of nodes) {
      const dx = agent.x - node.x;
      const dy = agent.y - node.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // If agent is too close to a node, add avoidance force
      if (distance < avoidanceRadius && distance > 0) {
        const strength = (1 - distance / avoidanceRadius) * this.config.avoidanceStrength;
        avoidanceX += (dx / distance) * strength * 100;
        avoidanceY += (dy / distance) * strength * 100;
      }
    }
    
    return { x: avoidanceX, y: avoidanceY };
  }

  private updateVisuals() {
    this.agents.forEach(agent => {
      const sprite = this.agentSprites.get(agent.id);
      if (!sprite) return;

      // Position
      sprite.x = agent.x;
      sprite.y = agent.y;
      sprite.rotation = agent.rotation;

      // Update halo pulse
      const halo = sprite.getChildByName('halo') as PIXI.Graphics;
      if (halo) {
        const pulseScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
        halo.scale.set(pulseScale);
        halo.alpha = agent.energy * 0.5;
      }

      // Update ring rotation
      const ring = sprite.getChildByName('ring') as PIXI.Graphics;
      if (ring) {
        ring.rotation = -this.time * 0.001;
      }

      // Update core glow based on energy
      const core = sprite.getChildByName('core') as PIXI.Graphics;
      if (core) {
        core.alpha = 0.7 + agent.energy * 0.3;
      }

      // Scale based on beaming state
      if (agent.isBeaming) {
        sprite.scale.set(1.2);
      } else {
        sprite.scale.set(1);
      }
    });
  }

  private renderTrails() {
    this.trailGraphics.clear();
    
    this.agents.forEach(agent => {
      if (agent.trail.length < 2) return;
      
      for (let i = 0; i < agent.trail.length - 1; i++) {
        const t1 = agent.trail[i];
        const t2 = agent.trail[i + 1];
        const alpha = t1.alpha * 0.3;
        
        this.trailGraphics.moveTo(t1.x, t1.y);
        this.trailGraphics.lineTo(t2.x, t2.y);
        this.trailGraphics.stroke({ 
          color: agent.color, 
          width: 2 * (1 - i / agent.trail.length),
          alpha 
        });
      }
    });
  }

  private renderBeams(nodes: NodeData[]) {
    this.beamGraphics.clear();
    
    this.agents.forEach(agent => {
      if (!agent.isBeaming || !agent.targetNodeId || agent.beamProgress <= 0) return;
      
      const targetNode = nodes.find(n => n.id === agent.targetNodeId);
      if (!targetNode) return;
      
      const beamColor = agent.type === 'human' ? this.config.colors.beamHuman : this.config.colors.beamAI;
      const progress = agent.beamProgress;
      
      // Calculate beam end point based on progress
      const endX = agent.x + (targetNode.x - agent.x) * progress;
      const endY = agent.y + (targetNode.y - agent.y) * progress;
      
      // Main beam
      this.beamGraphics.moveTo(agent.x, agent.y);
      this.beamGraphics.lineTo(endX, endY);
      this.beamGraphics.stroke({
        color: beamColor,
        width: 3 * progress,
        alpha: 0.8 * progress
      });
      
      // Core beam (brighter)
      this.beamGraphics.moveTo(agent.x, agent.y);
      this.beamGraphics.lineTo(endX, endY);
      this.beamGraphics.stroke({
        color: 0xffffff,
        width: 1 * progress,
        alpha: progress
      });
      
      // Impact glow at beam end
      if (progress > 0.8) {
        const impactSize = 15 * (progress - 0.8) * 5;
        this.beamGraphics.circle(endX, endY, impactSize);
        this.beamGraphics.fill({ color: beamColor, alpha: 0.5 * (progress - 0.8) * 5 });
      }
    });
  }

  // Public API for controlling agents
  setAgentTarget(agentId: string, nodeId: string | number | null) {
    const agent = this.agents.find(a => a.id === agentId);
    if (!agent) return;
    
    agent.targetNodeId = nodeId;
    agent.isBeaming = nodeId !== null;
    if (nodeId) {
      agent.beamProgress = 0;
    }
  }

  setRandomTargets(nodes: NodeData[]) {
    const taskNodes = nodes.filter(n => n.type === 'task');
    if (taskNodes.length === 0) return;
    
    this.agents.forEach(agent => {
      if (Math.random() > 0.3) {
        const randomTask = taskNodes[Math.floor(Math.random() * taskNodes.length)];
        this.setAgentTarget(agent.id, randomTask.id);
      } else {
        this.setAgentTarget(agent.id, null);
      }
    });
  }

  clearAllTargets() {
    this.agents.forEach(agent => {
      this.setAgentTarget(agent.id, null);
    });
  }

  setOrbitCenter(x: number, y: number) {
    this.agents.forEach(agent => {
      agent.orbitCenterX = x;
      agent.orbitCenterY = y;
    });
  }

  showLabels(visible: boolean) {
    this.agentSprites.forEach(sprite => {
      const label = sprite.getChildByName('label') as PIXI.Text;
      if (label) {
        gsap.to(label, { alpha: visible ? 1 : 0, duration: 0.3 });
      }
    });
  }

  // Edge entrance/exit control
  exitAgent(agentId: string, edge?: 'top' | 'bottom' | 'left' | 'right') {
    const agent = this.agents.find(a => a.id === agentId);
    if (!agent || agent.isEntering || agent.isExiting) return;
    
    agent.isExiting = true;
    agent.exitProgress = 0;
    agent.exitEdge = edge || ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
    
    // Clear any active beam
    agent.isBeaming = false;
    agent.targetNodeId = null;
  }

  exitRandomAgents(count: number = 3) {
    const availableAgents = this.agents.filter(a => !a.isEntering && !a.isExiting);
    const shuffled = availableAgents.sort(() => Math.random() - 0.5);
    shuffled.slice(0, Math.min(count, shuffled.length)).forEach(agent => {
      this.exitAgent(agent.id);
    });
  }

  exitAllAgents() {
    this.agents.forEach(agent => {
      if (!agent.isEntering && !agent.isExiting) {
        this.exitAgent(agent.id);
      }
    });
  }

  destroy() {
    this.agentSprites.forEach(sprite => {
      gsap.killTweensOf(sprite);
      sprite.destroy({ children: false });
    });
    this.agentSprites.clear();
    this.agents = [];
    this.container.destroy({ children: true });
  }
}
```

## File: src/components/controls/GraphInspector.tsx
```typescript
import React from 'react';
import { Sliders, X, RotateCcw, ChevronRight, Zap, Cpu, Move } from 'lucide-react';
import { PhysicsConfig, GroupingField, RenderMode, BackgroundConfig, CameraConfig } from '../../types';
import { PhysicsSlider } from './PhysicsSlider';
import { useGraphStore } from '../../store/graphStore';

interface GraphInspectorProps {
    isOpen: boolean;
    onClose: () => void;
    isGroupingEnabled: boolean;
    toggleGrouping: () => void;
    isTunnelVisionEnabled: boolean;
    toggleTunnelVision: () => void;
    groupingField: GroupingField;
    setGroupingField: (field: GroupingField) => void;
    renderMode: RenderMode;
    setRenderMode: (mode: RenderMode) => void;
    physics: PhysicsConfig;
    handlePhysicsChange: (key: keyof PhysicsConfig, value: number) => void;
    resetPhysics: () => void;
}

export const GraphInspector: React.FC<GraphInspectorProps> = (props) => {
    const {
        cardScale, setCardScale,
        backgroundConfig, setBackgroundConfig,
        cameraConfig, setCameraConfig
    } = useGraphStore(state => ({
        cardScale: state.cardScale,
        setCardScale: state.setCardScale,
        backgroundConfig: state.backgroundConfig,
        setBackgroundConfig: state.setBackgroundConfig,
        cameraConfig: state.cameraConfig,
        setCameraConfig: state.setCameraConfig
    }));
    return (
        <div
            className={`fixed z-50 bg-[#0f1217]/90 backdrop-blur-2xl border border-white/10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] flex flex-col shadow-2xl
                /* Mobile: Bottom Sheet logic */
                bottom-0 left-0 w-full h-[75vh] rounded-t-3xl border-b-0
                ${props.isOpen ? 'translate-y-0 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]' : 'translate-y-full'}
                
                /* Desktop: Floating Panel logic */
                md:h-[80vh] md:w-[340px] md:rounded-2xl md:bottom-auto md:top-1/2 md:-translate-y-1/2
                ${props.isOpen ? 'md:translate-x-0 md:opacity-100 md:left-24' : 'md:-translate-x-4 md:opacity-0 md:pointer-events-none md:left-24'}
            `}
        >
            {/* Mobile Drag Handle (Click to close) */}
            <div className="md:hidden w-full flex justify-center pt-3 pb-1 cursor-pointer active:opacity-70" onClick={props.onClose}>
                <div className="w-12 h-1.5 rounded-full bg-white/20" />
            </div>

            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h2 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
                    <Sliders size={14} className="text-graph-teal" />
                    Graph Inspector
                </h2>
                <button onClick={props.onClose} className="text-white/30 hover:text-white transition-colors">
                    <X size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-7 custom-scrollbar">
                {/* Visual Settings */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Visuals</label>
                    </div>

                    {/* Tunnel Vision Toggle */}
                    <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                        <div className="flex flex-col">
                            <span className="text-[11px] font-medium text-white">Tunnel Vision</span>
                            <span className="text-[9px] text-gray-500">Focus mode (ADHD friendly)</span>
                        </div>
                        <div
                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isTunnelVisionEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`}
                            onClick={props.toggleTunnelVision}
                        >
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isTunnelVisionEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>

                    {/* Atmosphere Settings */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium text-white flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                Atmosphere
                            </span>
                            <div
                                className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${backgroundConfig.enabled ? 'bg-indigo-600' : 'bg-gray-700'}`}
                                onClick={() => setBackgroundConfig({ enabled: !backgroundConfig.enabled })}
                            >
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${backgroundConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {backgroundConfig.enabled && (
                            <>
                                <PhysicsSlider
                                    label="Density"
                                    value={backgroundConfig.nebulaDensity}
                                    min={0} max={1} step={0.05}
                                    onChange={(v) => setBackgroundConfig({ nebulaDensity: v })}
                                />
                                <PhysicsSlider
                                    label="Flow Speed"
                                    value={backgroundConfig.speed}
                                    min={0} max={3} step={0.1}
                                    onChange={(v) => setBackgroundConfig({ speed: v })}
                                />
                                <PhysicsSlider
                                    label="Opacity"
                                    value={backgroundConfig.opacity}
                                    min={0} max={1} step={0.05}
                                    onChange={(v) => setBackgroundConfig({ opacity: v })}
                                />
                            </>
                        )}
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* Render Mode Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Rendering Engine</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-black/20 p-1 rounded-xl">
                        <button
                            onClick={() => props.setRenderMode('react')}
                            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${
                                props.renderMode === 'react'
                                    ? 'bg-graph-teal text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Cpu size={12} /> REACT
                        </button>
                        <button
                            onClick={() => props.setRenderMode('pixi')}
                            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold transition-all ${
                                props.renderMode === 'pixi'
                                    ? 'bg-graph-amber text-black shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            <Zap size={12} /> GPU / PIXI
                        </button>
                    </div>
                </div>

                <div className="h-px bg-white/10" />

                {/* Camera / RTS Controls */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">RTS Camera</label>
                    </div>
                    
                    {/* Panning Controls */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-white flex items-center gap-2">
                                <Move size={12} className="text-graph-amber" />
                                Auto Panning
                            </span>
                            <div
                                className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${cameraConfig.panning.enabled ? 'bg-graph-amber' : 'bg-gray-700'}`}
                                onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, enabled: !prev.panning.enabled } }))}
                            >
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${cameraConfig.panning.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {cameraConfig.panning.enabled && (
                            <>
                                {/* Mode Toggle */}
                                <div className="flex bg-black/40 p-1 rounded-lg mb-2">
                                    <button
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, mode: 'edge' } }))}
                                        className={`flex-1 text-[9px] py-1 rounded transition-all ${cameraConfig.panning.mode === 'edge' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        EDGE
                                    </button>
                                    <button
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, mode: 'cursor' } }))}
                                        className={`flex-1 text-[9px] py-1 rounded transition-all ${cameraConfig.panning.mode === 'cursor' ? 'bg-graph-teal text-black font-bold' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        CURSOR
                                    </button>
                                </div>

                                <div className="flex items-center gap-2 text-[10px]">
                                    <button 
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, activeMode: 'always' } }))}
                                        className={`flex-1 py-1.5 rounded border transition-colors ${cameraConfig.panning.activeMode === 'always' ? 'bg-white/10 border-white/30 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                                    >
                                        Always On
                                    </button>
                                    <button 
                                        onClick={() => setCameraConfig(prev => ({ panning: { ...prev.panning, activeMode: 'keypress' } }))}
                                        className={`flex-1 py-1.5 rounded border transition-colors ${cameraConfig.panning.activeMode === 'keypress' ? 'bg-white/10 border-white/30 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                                    >
                                        Hold Key
                                    </button>
                                </div>
                                
                                {cameraConfig.panning.activeMode === 'keypress' && (
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-[10px] text-gray-400">Activation Key</span>
                                        <select 
                                            value={cameraConfig.panning.activationKey}
                                            onChange={(e) => setCameraConfig(prev => ({ panning: { ...prev.panning, activationKey: e.target.value as any } }))}
                                            className="bg-black border border-white/20 rounded text-[10px] text-white px-2 py-0.5 outline-none"
                                        >
                                            <option value="Control">Ctrl</option>
                                            <option value="Shift">Shift</option>
                                            <option value="Alt">Alt</option>
                                        </select>
                                    </div>
                                )}

                                {cameraConfig.panning.mode === 'edge' ? (
                                    <PhysicsSlider
                                        label="Edge Zone"
                                        value={cameraConfig.panning.zoneSize}
                                        min={10} max={200} step={10}
                                        onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, zoneSize: v } }))}
                                    />
                                ) : (
                                    <>
                                        <PhysicsSlider
                                            label="Deadzone"
                                            value={cameraConfig.panning.deadzone}
                                            min={0} max={0.4} step={0.01}
                                            onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, deadzone: v } }))}
                                        />
                                        <PhysicsSlider
                                            label="Momentum"
                                            value={1 - cameraConfig.panning.smoothing}
                                            min={0.1} max={0.99} step={0.01}
                                            onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, smoothing: 1 - v } }))}
                                        />
                                    </>
                                )}

                                <PhysicsSlider
                                    label="Max Speed"
                                    value={cameraConfig.panning.speed}
                                    min={5} max={50} step={1}
                                    onChange={(v) => setCameraConfig(prev => ({ panning: { ...prev.panning, speed: v } }))}
                                />
                            </>
                        )}
                    </div>

                    <PhysicsSlider
                        label="Zoom Sensitivity"
                        value={cameraConfig.zoomSensitivity}
                        min={0.05} max={0.5} step={0.05}
                        onChange={(v) => setCameraConfig({ zoomSensitivity: v })}
                    />
                </div>

                <div className="h-px bg-white/10" />

                {/* Card Size Section */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Card Scale</label>
                    </div>
                    <PhysicsSlider
                        label="Mini Card"
                        value={cardScale.mini}
                        min={0.5} max={2.0} step={0.1}
                        onChange={(v) => setCardScale({ mini: v })}
                    />
                    <PhysicsSlider
                        label="Full Card"
                        value={cardScale.full}
                        min={0.5} max={2.0} step={0.1}
                        onChange={(v) => setCardScale({ full: v })}
                    />
                </div>

                <div className="h-px bg-white/10" />

                {/* Grouping Section */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Grouping</label>
                        <div className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${props.isGroupingEnabled ? 'bg-graph-teal' : 'bg-gray-700'}`} onClick={props.toggleGrouping}>
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${props.isGroupingEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>

                    {props.isGroupingEnabled && (
                        <div className="grid grid-cols-2 gap-2">
                            {(['groupId', 'type', 'status', 'priority'] as GroupingField[]).map(field => (
                                <button
                                    key={field}
                                    onClick={() => props.setGroupingField(field)}
                                    className={`px-3 py-2.5 rounded-lg border text-[10px] uppercase tracking-wide transition-all text-left flex items-center justify-between ${
                                        props.groupingField === field
                                            ? 'bg-graph-teal/10 border-graph-teal/50 text-graph-teal'
                                            : 'bg-black/20 border-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                                >
                                    <span className="capitalize">{field === 'groupId' ? 'Default' : field}</span>
                                    {props.groupingField === field && <ChevronRight size={12} />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="h-px bg-white/10" />

                {/* Physics Section */}
                <div className="space-y-5">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Physics Engine</label>
                        <button
                            onClick={props.resetPhysics}
                            className="text-[9px] text-white/30 hover:text-white flex items-center gap-1 uppercase tracking-wider"
                        >
                            <RotateCcw size={10} /> Reset
                        </button>
                    </div>

                    <PhysicsSlider
                        label="Gravity"
                        value={props.physics.gravity}
                        min={0} max={2} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('gravity', v)}
                    />
                    <PhysicsSlider
                        label="Repulsion"
                        value={props.physics.repulsion}
                        min={0} max={2} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('repulsion', v)}
                    />
                    <PhysicsSlider
                        label="Collision Radius"
                        value={props.physics.collisionRadius}
                        min={20} max={250} step={5}
                        onChange={(v) => props.handlePhysicsChange('collisionRadius', v)}
                    />
                    <PhysicsSlider
                        label="Friction (Decay)"
                        value={props.physics.friction}
                        min={0.5} max={0.99} step={0.01}
                        onChange={(v) => props.handlePhysicsChange('friction', v)}
                    />
                    <PhysicsSlider
                        label="Group Force"
                        value={props.physics.groupingForce}
                        min={0} max={1} step={0.05}
                        onChange={(v) => props.handlePhysicsChange('groupingForce', v)}
                    />
                    <PhysicsSlider
                        label="Group Distance"
                        value={props.physics.groupDistance}
                        min={50} max={1000} step={50}
                        onChange={(v) => props.handlePhysicsChange('groupDistance', v)}
                    />
                    <PhysicsSlider
                        label="Orbit Speed"
                        value={props.physics.orbitSpeed ?? 1.0}
                        min={0} max={5} step={0.1}
                        onChange={(v) => props.handlePhysicsChange('orbitSpeed', v)}
                    />
                </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 text-[10px] text-gray-500 font-mono text-center">
                Workforce Graph v2.0 • WebGL + PixiJS
            </div>
        </div>
    );
};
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

export interface PhysicsConfig {
  gravity: number;
  friction: number;
  repulsion: number;
  stiffness: number;
  collisionRadius: number;
  groupingForce: number;
  groupDistance: number;
  orbitSpeed: number;
}

export type GroupingField = 'type' | 'status' | 'priority' | 'groupId';

export type RenderMode = 'react' | 'pixi';

export interface CardScaleConfig {
  mini: number;
  full: number;
}

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}

export interface BackgroundConfig {
  enabled: boolean;
  speed: number;
  opacity: number;
  nebulaDensity: number;
}

export interface CameraConfig {
  zoomSensitivity: number;
  panMomentum: boolean;
  panFriction: number;     // 0.0 to 1.0 (For drag flinging)
  panning: {
    enabled: boolean;
    mode: 'edge' | 'cursor'; // 'edge' = Classic RTS, 'cursor' = Joystick/Touchpad feel
    activeMode: 'always' | 'keypress';
    activationKey: 'Control' | 'Shift' | 'Alt';
    speed: number;        // Max speed
    zoneSize: number;     // Pixel distance for Edge mode
    deadzone: number;     // 0.0-1.0% radius for Cursor mode
    smoothing: number;    // 0.0-1.0, Lower = more momentum/slide
  };
}
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig } from '../types';
import { ZOOM_LEVELS, DEFAULT_CAMERA_CONFIG } from '../utils/constants';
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
  
  // Visual Sync
  visualVersion: number;
  triggerVisualUpdate: () => void;

  // Selection & Interaction
  selectedNodeId: string | number | null;
  hoveredNodeId: string | number | null;
  setSelectedNode: (id: string | number | null) => void;
  setHoveredNode: (id: string | number | null) => void;

  // Controls
  isGroupingEnabled: boolean;
  toggleGrouping: () => void;
  isTunnelVisionEnabled: boolean;
  toggleTunnelVision: () => void;
  renderMode: import('../types').RenderMode;
  setRenderMode: (mode: import('../types').RenderMode) => void;
  activePanel: 'none' | 'settings' | 'filters';
  setActivePanel: (panel: 'none' | 'settings' | 'filters') => void;

  // Physics & Advanced Controls
  physicsConfig: PhysicsConfig;
  groupingField: GroupingField;
  setPhysicsConfig: (config: Partial<PhysicsConfig>) => void;
  setGroupingField: (field: GroupingField) => void;
  
  // Card Settings
  cardScale: CardScaleConfig;
  setCardScale: (scale: Partial<CardScaleConfig>) => void;

  // Background Settings
  backgroundConfig: BackgroundConfig;
  setBackgroundConfig: (config: Partial<BackgroundConfig>) => void;

  // Camera Settings
  cameraConfig: CameraConfig;
  setCameraConfig: (config: Partial<CameraConfig> | ((prev: CameraConfig) => Partial<CameraConfig>)) => void;

  // Engine Actions (Proxies)
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  fitToFocusedNode: () => void;
}

const withEngine = (get: () => GraphState, fn: (engine: GraphEngine) => void) => {
    const engine = get().engine;
    if (engine) fn(engine);
};

export const useGraphStore = create<GraphState>((set, get) => ({
  data: { nodes: [], edges: [], groups: [] },
  
  setData: (data) => {
    set({ data });
    withEngine(get, (e) => e.setData(data));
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

  visualVersion: 0,
  triggerVisualUpdate: () => set((state) => ({ visualVersion: state.visualVersion + 1 })),

  selectedNodeId: null,
  hoveredNodeId: null,
  
  setSelectedNode: (id) => {
    if (get().selectedNodeId === id) return;
    set({ selectedNodeId: id });
    withEngine(get, (e) => e.handleStoreSelectionChange(id));
  },
  
  setHoveredNode: (id) => {
    set({ hoveredNodeId: id });
    withEngine(get, (e) => e.handleStoreHoverChange(id));
  },

  isGroupingEnabled: true,
  toggleGrouping: () => {
    const newState = !get().isGroupingEnabled;
    set({ isGroupingEnabled: newState });
    withEngine(get, (e) => e.setGroupingEnabled(newState));
  },

  isTunnelVisionEnabled: false,
  toggleTunnelVision: () => {
      const nextState = !get().isTunnelVisionEnabled;
      set({ isTunnelVisionEnabled: nextState });
      withEngine(get, (e) => {
          if (nextState && get().selectedNodeId) {
              e.cameraSystem.trackNode(get().selectedNodeId);
          }
      });
  },

  renderMode: 'react',
  setRenderMode: (mode) => {
    set({ renderMode: mode });
    withEngine(get, (e) => e.setRenderMode(mode));
  },

  activePanel: 'none',
  setActivePanel: (panel) => set({ activePanel: panel }),

  physicsConfig: {
    gravity: 0.25,
    friction: 0.85,
    repulsion: 0.8,
    stiffness: 0.05,
    collisionRadius: 80,
    groupingForce: 0.8,
    groupDistance: 100,
    orbitSpeed: 1.0
  },

  groupingField: 'groupId',

  setPhysicsConfig: (config) => {
    set((state) => ({ physicsConfig: { ...state.physicsConfig, ...config } }));
    withEngine(get, (e) => e.updatePhysicsConfig(get().physicsConfig));
  },

  setGroupingField: (field) => {
    set({ groupingField: field });
    withEngine(get, (e) => e.setGroupingField(field));
  },

  cardScale: { mini: 1.0, full: 1.0 },

  setCardScale: (scale) => {
    set((state) => ({ cardScale: { ...state.cardScale, ...scale } }));
    withEngine(get, (e) => e.updateCardScale(get().cardScale));
  },

  backgroundConfig: {
    enabled: true,
    speed: 1.0,
    opacity: 1.0,
    nebulaDensity: 0.5
  },

  setBackgroundConfig: (config) => {
    set((state) => ({ backgroundConfig: { ...state.backgroundConfig, ...config } }));
    withEngine(get, (e) => e.updateBackgroundConfig(get().backgroundConfig));
  },

  cameraConfig: DEFAULT_CAMERA_CONFIG,

  setCameraConfig: (input) => {
    set((state) => {
      const newConfig = typeof input === 'function' ? input(state.cameraConfig) : input;
      // Deep merge for panning object to prevent overwrites
      let panning = state.cameraConfig.panning;
      if (newConfig.panning) {
          panning = { ...panning, ...newConfig.panning };
      }
      
      const merged = { 
          ...state.cameraConfig, 
          ...newConfig,
          panning 
      };
      return { cameraConfig: merged };
    });
    withEngine(get, (e) => e.updateCameraConfig(get().cameraConfig));
  },

  zoomIn: () => withEngine(get, (e) => e.zoomIn()),
  zoomOut: () => withEngine(get, (e) => e.zoomOut()),
  fitView: () => withEngine(get, (e) => e.fitView()),
  
  fitToFocusedNode: () => {
    const id = get().selectedNodeId;
    if (id) withEngine(get, (e) => e.fitToFocusedNode(id));
  }
}));
```

## File: src/engine/GraphEngine.ts
```typescript
import * as PIXI from 'pixi.js';
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig } from '../types';
import { CARD_DIMENSIONS, NODE_HIT_RADII } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';
import { useFilterStore } from '../store/filterStore';

// Systems
import { GroupSystem } from './systems/GroupSystem';
import { PhysicsSystem } from './systems/PhysicsSystem';
import { CameraSystem } from './systems/CameraSystem';
import { InputSystem } from './systems/InputSystem';
import { RenderSystem } from './systems/RenderSystem';
import { BackgroundSystem } from './systems/BackgroundSystem';
import { AgentSystem } from './systems/AgentSystem';
import { FilterEngine } from './FilterEngine';
import { FilterState } from '../types/filter';

export class GraphEngine {
    app: PIXI.Application;
    container: HTMLElement;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;

    // Systems
    groupSystem: GroupSystem;
    physicsSystem: PhysicsSystem;
    backgroundSystem: BackgroundSystem;
    cameraSystem: CameraSystem;
    inputSystem: InputSystem;
    renderSystem: RenderSystem;
    agentSystem: AgentSystem;
    filterEngine: FilterEngine;

    // Data & Config
    graphData: GraphData;
    physicsConfig: PhysicsConfig;
    groupingField: GroupingField = 'groupId';
    isGroupingEnabled: boolean = true;
    cameraConfig: CameraConfig;

    // Sync
    public onTick: (() => void) | null = null;
    private unsubscribeFilterStore: (() => void) | null = null;
    private lastFilterState: Partial<FilterState> = {};
    private isInitialized = false;
    private isDestroyed = false;

    // Caching for smart diffing
    private lastVisibleNodeIds: Set<string | number> | null = null;

    constructor(container: HTMLElement) {
        this.container = container;
        this.app = new PIXI.Application();
        this.graphData = { nodes: [], edges: [], groups: [] };

        this.worldContainer = new PIXI.Container();
        this.overlayContainer = new PIXI.Container();

        const state = useGraphStore.getState();
        this.physicsConfig = state.physicsConfig;
        this.groupingField = state.groupingField;
        this.isGroupingEnabled = state.isGroupingEnabled;
        this.cameraConfig = state.cameraConfig;

        // Initialize Systems
        this.groupSystem = new GroupSystem();
        this.physicsSystem = new PhysicsSystem();
        this.backgroundSystem = new BackgroundSystem(this.app);
        this.cameraSystem = new CameraSystem(this.app, this.worldContainer);
        this.renderSystem = new RenderSystem(this.app, this.worldContainer, this.overlayContainer);
        this.agentSystem = new AgentSystem(this.app);
        this.filterEngine = new FilterEngine();

        this.renderSystem.updateCardScale(state.cardScale);
        // Init render mode from store
        this.renderSystem.setRenderMode(useGraphStore.getState().renderMode, this.cameraSystem);

        // Input system needs access to hit testing which is now visual
        this.inputSystem = new InputSystem(
            this.app,
            this.cameraSystem,
            this.hitTestNode.bind(this)
        );
        this.inputSystem.updateConfig(this.cameraConfig);

        // Restore Tunnel Vision state if active
        if (state.isTunnelVisionEnabled) {
            this.setTunnelVision(true);
            if (state.selectedNodeId) {
                this.cameraSystem.trackNode(state.selectedNodeId);
            }
        }

        // Apply initial background config
        this.backgroundSystem.updateConfig(state.backgroundConfig);

        // Subscribe to Filter Store for automatic updates
        this.unsubscribeFilterStore = useFilterStore.subscribe((state) => {
            if (this.hasFilterStateChanged(state)) {
                this.updateFilters(state);
            }
        });

        // Navigation Handler (Clicking an arrow guide)
        this.renderSystem.setNavigationHandler((targetId) => {
            // Prevent the tap from being registered as a background click
            this.inputSystem.cancelTap();

            // Update Store
            useGraphStore.getState().setSelectedNode(targetId);
        });

        // Register data getter for camera tracking
        this.cameraSystem.registerNodePositionGetter((id) => {
            const n = this.graphData.nodes.find(node => node.id === id);
            return n ? { x: n.x, y: n.y } : undefined;
        });

        // Register all nodes getter for bounds tracking
        this.cameraSystem.registerAllNodesGetter(() => this.graphData.nodes);
    }

    async init(data: GraphData) {
        if (this.isDestroyed) return;

        await this.app.init({
            background: 0x000000,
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
        this.app.canvas.style.touchAction = 'none';
        this.container.appendChild(this.app.canvas);
        this.app.stage.addChild(this.worldContainer);
        
        this.backgroundSystem.init(this.app.screen.width, this.app.screen.height);
        this.app.stage.addChildAt(this.backgroundSystem.container, 0);

        // Add agent system container between background and world
        this.worldContainer.addChildAt(this.agentSystem.container, 0);

        // Ensure overlay is always on top
        this.app.stage.addChild(this.overlayContainer);

        // Explicit resize to ensure mobile viewport is caught immediately
        this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);

        this.worldContainer.eventMode = 'static';
        this.overlayContainer.eventMode = 'none'; // Click-through

        this.cameraSystem.init();
        this.setData(data);
        this.inputSystem.bindEvents();
        useGraphStore.getState().setZoomLevel(0.5);

        window.addEventListener('resize', () => {
            if (this.isInitialized) {
                this.app.renderer.resize(this.container.clientWidth, this.container.clientHeight);
                this.backgroundSystem.resize(this.app.screen.width, this.app.screen.height);
            }
        });

        this.app.ticker.add(() => {
            if (this.isDestroyed) return;

            this.stepPhysics();

            const autoPan = this.inputSystem.processAutoPan(this.app.screen.width, this.app.screen.height);

            if (Math.abs(autoPan.x) > 0.01 || Math.abs(autoPan.y) > 0.01) {
                // Manual pan overrides other movements
                this.cameraSystem.pan(autoPan.x, autoPan.y);
            }

            // 2. Update Background (Parallax)
            const worldTransform = this.cameraSystem.getWorldTransform();
            this.backgroundSystem.update(-worldTransform.x / worldTransform.scale, -worldTransform.y / worldTransform.scale, worldTransform.scale);

            // 3. Update Agents (floating fleet)
            this.agentSystem.update(this.app.ticker.FPS > 0 ? 60 / this.app.ticker.FPS : 1, this.graphData.nodes);

            // 4. Render
            this.renderSystem.syncSprites(this.graphData.nodes);
            this.renderSystem.render(
                this.graphData,
                this.groupSystem,
                this.cameraSystem,
                this.isGroupingEnabled
            );

            this.onTick?.();
        });

        // Force an initial render so Minimap has content to grab immediately
        this.app.render();
    }

    setData(data: GraphData) {
        this.graphData = data;
        this.lastVisibleNodeIds = null; // Reset cache on new data
        this.filterEngine.setData(data);
        this.graphData.nodes.forEach(node => {
            if (typeof node.vx === 'undefined') node.vx = 0;
            if (typeof node.vy === 'undefined') node.vy = 0;
            (node as any).isSleeping = false;
            (node as any)._isHidden = false;
        });

        // Apply current filters immediately to ensure consistency
        this.updateFilters(useFilterStore.getState());

        this.renderSystem.setData(data, (id) => {
            if (this.inputSystem.isDragging) return;

            const state = useGraphStore.getState();
            // If Tunnel Vision is ON and a node is selected, ignore hovers on other nodes
            if (state.isTunnelVisionEnabled && state.selectedNodeId) {
                return;
            }
            state.setHoveredNode(id);
        });

        // Note: updateFilters already calls updateGroupStructure, so we don't need to call it explicitly here
        this.warmup();

        // Initialize counts
        useFilterStore.getState().setVisibleCount(data.nodes.length, data.nodes.length);
    }

    warmup() {
        const originalGravity = this.physicsConfig.gravity;
        const originalFriction = this.physicsConfig.friction;
        this.physicsConfig.gravity = 1.0;
        this.physicsConfig.friction = 0.70;

        for (let i = 0; i < 150; i++) {
            this.stepPhysics();
        }

        this.physicsConfig.gravity = originalGravity;
        this.physicsConfig.friction = originalFriction;
    }

    stepPhysics() {
        this.physicsSystem.applyPhysics(this.graphData, this.groupSystem, this.physicsConfig, this.isGroupingEnabled, this.groupingField);
        this.physicsSystem.resolveCollisions(this.graphData, this.physicsConfig);
        this.groupSystem.applyGroupForces(this.physicsConfig);
    }

    updateGroupStructure(shouldResetVisuals: boolean = false) {
        this.groupSystem.recomputeGroups(
            this.graphData,
            this.groupingField,
            this.isGroupingEnabled,
            this.physicsConfig.collisionRadius
        );

        if (shouldResetVisuals && this.isGroupingEnabled) {
            // Teleport nodes to avoid cross-screen flying and trigger pop-in
            this.groupSystem.computedGroups.forEach(group => {
                group.nodes.forEach(node => {
                    // Random scatter within new group
                    const angle = Math.random() * Math.PI * 2;
                    const r = Math.sqrt(Math.random()) * (group.radius * 0.4);
                    node.x = group.x + Math.cos(angle) * r;
                    node.y = group.y + Math.sin(angle) * r;
                    node.vx = 0;
                    node.vy = 0;
                });
            });
            this.renderSystem.resetNodeVisuals();
        }

        this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        useGraphStore.getState().triggerVisualUpdate();
    }

    private hasFilterStateChanged(state: FilterState): boolean {
        const changed = 
            state.nodeFilters !== this.lastFilterState.nodeFilters ||
            state.edgeFilters !== this.lastFilterState.edgeFilters ||
            state.relationshipDepth !== this.lastFilterState.relationshipDepth ||
            state.depthOrigin !== this.lastFilterState.depthOrigin ||
            state.composition !== this.lastFilterState.composition ||
            state.presets !== this.lastFilterState.presets;

        if (changed) {
            this.lastFilterState = {
                nodeFilters: state.nodeFilters,
                edgeFilters: state.edgeFilters,
                relationshipDepth: state.relationshipDepth,
                depthOrigin: state.depthOrigin,
                composition: state.composition,
                presets: state.presets
            };
        }
        return changed;
    }

    setGroupingEnabled(enabled: boolean) {
        this.isGroupingEnabled = enabled;
        this.updateGroupStructure(true);
    }

    setGroupingField(field: GroupingField) {
        if (this.groupingField === field) return;
        this.groupingField = field;
        this.updateGroupStructure(true);
    }

    setTunnelVision(_enabled: boolean) {
        // Logic moved to camera system or not needed if tracking is GSAP based
        // We can adjust tween duration in CameraSystem if we want 'tight' vs 'loose'
    }

    setRenderMode(mode: import('../types').RenderMode) {
        this.renderSystem.setRenderMode(mode, this.cameraSystem);
    }

    updatePhysicsConfig(config: PhysicsConfig) {
        const prevRadius = this.physicsConfig.collisionRadius;
        this.physicsConfig = config;

        // Only recompute structure if collisionRadius changes (affects group size).
        // Other physics changes (orbit, gravity) are applied continuously.
        if (this.isGroupingEnabled && Math.abs(prevRadius - config.collisionRadius) > 0.1) {
            this.updateGroupStructure(false);
        } else {
            this.graphData.nodes.forEach(n => (n as any).isSleeping = false);
        }
    }

    updateCameraConfig(config: CameraConfig) {
        this.cameraConfig = config;
        this.inputSystem.updateConfig(config);
    }

    updateCardScale(scale: CardScaleConfig) {
        this.renderSystem.updateCardScale(scale);
    }

    updateBackgroundConfig(config: import('../types').BackgroundConfig) {
        this.backgroundSystem.updateConfig(config);
    }

    updateFilters(state: FilterState) {
        if (this.isDestroyed) return;

        const selectedId = useGraphStore.getState().selectedNodeId;
        const alwaysVisible = selectedId ? new Set([selectedId]) : undefined;
        
        // Compute visibility (incorporating force-shown nodes directly)
        const { visibleNodes } = this.filterEngine.computeVisibleSet(state, alwaysVisible);

        // Smart Diff: If the set of visible nodes hasn't changed, ignore
        if (this.isVisibleSetEqual(visibleNodes)) {
            return;
        }
        this.lastVisibleNodeIds = visibleNodes;

        let visibleCount = 0;
        this.graphData.nodes.forEach(node => {
            const isHidden = !visibleNodes.has(node.id);
            
            (node as any)._isHidden = isHidden;
            if (!isHidden) {
                visibleCount++;
                // Only wake up visible nodes to settle new layout
                (node as any).isSleeping = false;
            }
        });

        // Update count in store for UI
        // The subscription guard prevents infinite loops
        useFilterStore.getState().setVisibleCount(visibleCount, this.graphData.nodes.length);

        // Recompute groups because empty groups should disappear
        // No visual reset needed here (standard filtering animation is handled by updateVisibility)
        this.updateGroupStructure(false);

        // Force visual sync immediately (optional, but good for responsiveness)
        this.renderSystem.syncSprites(this.graphData.nodes);
        
        // Handle exit/enter animations for smoother transitions
        this.renderSystem.updateVisibility(this.graphData.nodes);
    }

    getMinimapData() {
        const nodes = this.graphData.nodes.filter(n => (n as any)._isHidden !== true);
        const groups = Array.from(this.groupSystem.computedGroups.values()).filter(g => g.visible);
        return { nodes, groups };
    }

    private isVisibleSetEqual(newSet: Set<string | number>): boolean {
        if (!this.lastVisibleNodeIds) return false;
        if (this.lastVisibleNodeIds.size !== newSet.size) return false;
        
        for (const id of newSet) {
            if (!this.lastVisibleNodeIds.has(id)) return false;
        }
        
        return true;
    }

    hitTestNode(x: number, y: number): string | number | null {
        // Delegate to RenderSystem's sprites via basic hit logic or pass to RenderSystem if complex
        // For now, duplicate basic logic here or move hit logic to RenderSystem?
        // Let's implement hit logic here using camera transform and detail level
        const t = this.cameraSystem.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;

        const level = this.cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const hitPadding = NODE_HIT_RADII.PADDING;
        const scale = useGraphStore.getState().cardScale;

        for (let i = this.graphData.nodes.length - 1; i >= 0; i--) {
            const node = this.graphData.nodes[i];
            if ((node as any)._isHidden) continue;

            const dx = wx - node.x;
            const dy = wy - node.y;

            let isHit = false;
            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) isHit = true;
            } else if (detail === 4) {
                const { w, h } = CARD_DIMENSIONS.MINI;
                const hw = (w * scale.mini) / 2 + hitPadding;
                const hh = (h * scale.mini) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            } else {
                const { w, h } = CARD_DIMENSIONS.FULL;
                const hw = (w * scale.full) / 2 + hitPadding;
                const hh = (h * scale.full) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) isHit = true;
            }
            if (isHit) return node.id;
        }
        return null;
    }

    handleStoreSelectionChange(nodeId: string | number | null) {
        this.cameraSystem.trackNode(nodeId);

        // Sync Depth Origin to Selection
        // This enables "Focus + Depth" exploration flow
        useFilterStore.getState().setDepthOrigin(nodeId);

        // Selection affects visibility (Force-Show), so we must update filters to ensure selected node is unhidden
        this.updateFilters(useFilterStore.getState());

        this.renderSystem.updateSelectionState(
            nodeId,
            useGraphStore.getState().hoveredNodeId,
            this.graphData.nodes,
            this.graphData.edges
        );
    }

    handleStoreHoverChange(nodeId: string | number | null) {
        this.renderSystem.updateSelectionState(
            useGraphStore.getState().selectedNodeId,
            nodeId,
            this.graphData.nodes,
            this.graphData.edges
        );
    }

    zoomIn() { this.cameraSystem.zoomIn(); }
    zoomOut() { this.cameraSystem.zoomOut(); }
    fitView() { this.cameraSystem.fitView(); }
    fitToFocusedNode(nodeId: string | number) {
        this.cameraSystem.fitToFocusedNode(nodeId, this.graphData.nodes, this.graphData.edges);
    }
    panTo(x: number, y: number) { this.cameraSystem.panTo(x, y); }
    getCurrentZoomLevelDef(): ZoomLevelDef { return this.cameraSystem.getCurrentZoomLevelDef(); }
    getWorldTransform() { return this.cameraSystem.getWorldTransform(); }
    get currentZoom() { return this.cameraSystem.currentZoom; }
    get computedGroups() { return this.groupSystem.computedGroups; }
    isNodeFocusedByIndex(index: number) {
        return this.renderSystem.isNodeFocused(index);
    }

    destroy() {
        if (this.unsubscribeFilterStore) {
            this.unsubscribeFilterStore();
        }
        this.isDestroyed = true;
        if (this.agentSystem) {
            this.agentSystem.destroy();
        }
        if (this.isInitialized) {
            this.app.destroy(true, { children: true });
        }
    }
}
```
