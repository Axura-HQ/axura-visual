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
      RenderSystem.ts
    GraphEngine.ts
  store/
    graphStore.ts
  utils/
    constants.ts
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
import { NodeData, AgentConfig } from '../../types';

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
  // Target approach behavior
  isApproaching: boolean;
  approachProgress: number;
  approachOffset: { x: number; y: number };
  // Beam effects
  beamIntensity: number;
  beamPulsePhase: number;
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
    // Base config, will be overridden by store config
    humanRatio: 0.5,
    colors: {
      human: 0x38bdf8, // Cyan blue
      ai: 0xa855f7,    // Purple
      beamHuman: 0x7dd3fc,
      beamAI: 0xd8b4fe,
      beamCore: 0xffffff,
      impactGlow: 0xffd700
    },
    glowIntensity: 1.5,
    trailLength: 8,
    orbitSpeedBase: 0.0003,
    floatSpeedBase: 0.002,
    speedMultiplier: 1.0,
    sizeMultiplier: 1.0,
    orbitRadiusMultiplier: 1.0,
    worldBounds: { width: 2000, height: 2000 },
    // Collision avoidance
    nodeAvoidanceRadius: 120,
    avoidanceStrength: 0.5,
    // Edge entrance/exit
    entranceDuration: 2000, // ms
    exitDuration: 1500, // ms
    edgeMargin: 100,
    // Beam effects
    beamApproachDistance: 150, // Distance from node to stop before beaming
    beamApproachDuration: 1500, // ms
    beamPulseSpeed: 0.008,
    beamWidthBase: 4,
    beamCoreWidth: 1.5,
    impactRippleSpeed: 0.02,
    impactRippleCount: 3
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

  public updateConfig(newConfig: AgentConfig) {
    // Update internal config derived from store
    if (newConfig.speed !== undefined) {
      this.config.speedMultiplier = newConfig.speed;
    }
    if (newConfig.size !== undefined) {
      this.config.sizeMultiplier = newConfig.size;
    }
    if (newConfig.orbitRadius !== undefined) {
      this.config.orbitRadiusMultiplier = newConfig.orbitRadius;
    }
    if (newConfig.avoidanceRadius !== undefined) {
      this.config.nodeAvoidanceRadius = newConfig.avoidanceRadius;
    }
    if (newConfig.avoidanceStrength !== undefined) {
      this.config.avoidanceStrength = newConfig.avoidanceStrength;
    }

    // Handle count change
    if (newConfig.count !== undefined && newConfig.count !== this.agents.length) {
        this.reinitializeAgents(newConfig.count);
    }
    
    // Force visual update when config changes
    this.updateVisuals();
  }

  private reinitializeAgents(count: number) {
      this.agents.forEach(agent => {
          const sprite = this.agentSprites.get(agent.id);
          if (sprite) {
              gsap.killTweensOf(sprite);
              sprite.destroy({ children: true });
          }
      });
      this.agentSprites.clear();
      this.agents = [];
      this.initializeAgents(count);
  }

  private initializeAgents(count: number = 12) {
    const centerX = 0;
    const centerY = 0;
    const edges: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right'];

    for (let i = 0; i < count; i++) {
      const isHuman = i < count * this.config.humanRatio;
      const angle = (i / count) * Math.PI * 2;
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
        avoidanceStrength: 0,
        // Target approach behavior
        isApproaching: false,
        approachProgress: 0,
        approachOffset: { x: 0, y: 0 },
        // Beam effects
        beamIntensity: 0,
        beamPulsePhase: Math.random() * Math.PI * 2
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

  private createAgentVisual(agent: AgentData) {
    const container = new PIXI.Container();
    container.x = agent.x;
    container.y = agent.y;
    // Add high zIndex to ensure it stays on top if parent is sortable
    container.zIndex = 1000;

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
    const segments = 8;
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
    // Handle entrance animation with warp drive distortion effect
    if (agent.isEntering) {
      agent.entranceProgress += delta * 16.67; // Convert to ms
      const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
      
      // Warp drive easing - fast start, smooth landing
      const easedProgress = progress < 0.3 
        ? Math.pow(progress / 0.3, 0.5) * 0.3  // Fast acceleration phase
        : 0.3 + (progress - 0.3) / 0.7 * 0.7;   // Smooth deceleration
      
      // Calculate target orbital position
      const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Interpolate from edge to target
      const edgePos = this.getEdgePosition(agent.entranceEdge);
      
      // Warp distortion effect - stretch position based on velocity
      const warpIntensity = Math.sin(progress * Math.PI) * 0.5; // Peak at middle
      const dx = targetX - edgePos.x;
      const dy = targetY - edgePos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const dirX = dx / distance;
      const dirY = dy / distance;
      
      // Add warp trail offset - agents appear to stretch along movement direction
      const warpOffset = Math.sin(progress * Math.PI * 2) * 30 * warpIntensity;
      
      agent.x = edgePos.x + (targetX - edgePos.x) * easedProgress + dirX * warpOffset;
      agent.y = edgePos.y + (targetY - edgePos.y) * easedProgress + dirY * warpOffset;
      
      // Store warp effect for visual rendering
      (agent as any).warpProgress = progress;
      (agent as any).warpDirection = { x: dirX, y: dirY };
      (agent as any).warpIntensity = warpIntensity;
      
      if (progress >= 1) {
        agent.isEntering = false;
        (agent as any).warpProgress = 0;
        (agent as any).warpIntensity = 0;
      }
      return; // Skip normal movement during entrance
    }
    
    // Handle exit animation with warp drive distortion effect
    if (agent.isExiting) {
      agent.exitProgress += delta * 16.67;
      const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
      
      // Warp drive easing - smooth start, fast exit
      const easedProgress = progress < 0.7
        ? progress / 0.7 * 0.3  // Smooth start
        : 0.3 + Math.pow((progress - 0.7) / 0.3, 2) * 0.7; // Rapid acceleration at end
      
      // Calculate exit edge position
      const edgePos = this.getEdgePosition(agent.exitEdge);
      
      // Calculate current orbital position (starting point)
      const currentX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const currentY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Warp distortion effect - stretch towards exit
      const warpIntensity = Math.sin(progress * Math.PI) * 0.6 + Math.pow(progress, 3) * 0.4;
      const dx = edgePos.x - currentX;
      const dy = edgePos.y - currentY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const dirX = dx / distance;
      const dirY = dy / distance;
      
      // Add warp trail offset - agents stretch towards exit
      const warpOffset = Math.sin(progress * Math.PI) * 40 * warpIntensity;
      
      agent.x = currentX + (edgePos.x - currentX) * easedProgress + dirX * warpOffset;
      agent.y = currentY + (edgePos.y - currentY) * easedProgress + dirY * warpOffset;
      
      // Store warp effect for visual rendering
      (agent as any).warpProgress = progress;
      (agent as any).warpDirection = { x: dirX, y: dirY };
      (agent as any).warpIntensity = warpIntensity;
      
      if (progress >= 1) {
        // Reset agent for re-entry
        agent.isExiting = false;
        agent.exitProgress = 0;
        agent.isEntering = true;
        agent.entranceProgress = 0;
        agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
        (agent as any).warpProgress = 0;
        (agent as any).warpIntensity = 0;
      }
      return; // Skip normal movement during exit
    }
    
    // Handle approach to target node
    if (agent.isApproaching && agent.targetNodeId) {
      const targetNode = nodes.find(n => n.id === agent.targetNodeId);
      if (targetNode) {
        agent.approachProgress += delta * 16.67;
        const progress = Math.min(1, agent.approachProgress / this.config.beamApproachDuration);
        
        // Easing function for smooth approach
        const easedProgress = 1 - Math.pow(1 - progress, 2);
        
        // Calculate approach position (at beamApproachDistance from node)
        const angle = Math.atan2(agent.y - targetNode.y, agent.x - targetNode.x);
        const approachX = targetNode.x + Math.cos(angle) * this.config.beamApproachDistance;
        const approachY = targetNode.y + Math.sin(angle) * this.config.beamApproachDistance;
        
        // Add some orbital movement around the approach position
        const orbitAngle = this.time * 0.002 + agent.floatOffset;
        const orbitRadius = 20 * (1 - easedProgress);
        const orbitX = Math.cos(orbitAngle) * orbitRadius;
        const orbitY = Math.sin(orbitAngle) * orbitRadius;
        
        // Interpolate from current position to approach position
        const startX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
        const startY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
        
        agent.x = startX + (approachX - startX) * easedProgress + orbitX;
        agent.y = startY + (approachY - startY) * easedProgress + orbitY;
        
        // Start beaming when close enough
        if (progress >= 0.8) {
          agent.isBeaming = true;
        }
        
        if (progress >= 1) {
          agent.isApproaching = false;
        }
      }
      return; // Skip normal movement during approach
    }
    
    // Normal orbital movement
    agent.orbitAngle += agent.orbitSpeed * this.config.speedMultiplier * delta;
    
    // Floating motion (vertical bob)
    const floatY = Math.sin(this.time * agent.floatSpeed * this.config.speedMultiplier + agent.floatOffset) * 15;
    const floatX = Math.cos(this.time * agent.floatSpeed * 0.7 * this.config.speedMultiplier + agent.floatOffset) * 8;
    
    // Calculate target position
    const currentOrbitRadius = agent.orbitRadius * this.config.orbitRadiusMultiplier;
    let targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * currentOrbitRadius + floatX;
    let targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * currentOrbitRadius * 0.6 + floatY;
    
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
      agent.beamIntensity = Math.min(1, agent.beamIntensity + 0.03 * delta);
      agent.beamPulsePhase += this.config.beamPulseSpeed * delta;
    } else {
      agent.beamProgress = Math.max(0, agent.beamProgress - 0.05 * delta);
      agent.beamIntensity = Math.max(0, agent.beamIntensity - 0.05 * delta);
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
        // Strong exponential repulsion to ensure "never overlapping"
        const force = Math.pow(1 - distance / avoidanceRadius, 2) * this.config.avoidanceStrength * 250;
        avoidanceX += (dx / distance) * force;
        avoidanceY += (dy / distance) * force;
      }
    }
    
    return { x: avoidanceX, y: avoidanceY };
  }

  private updateVisuals() {
    this.agents.forEach(agent => {
      const sprite = this.agentSprites.get(agent.id);
      if (!sprite) return;

      // Apply size multiplier
      let currentScale = (agent.isBeaming ? 1.2 : 1) * this.config.sizeMultiplier;

      // Handle warp drive visual distortion during entrance/exit
      const warpIntensity = (agent as any).warpIntensity || 0;
      const warpDirection = (agent as any).warpDirection || { x: 0, y: 0 };
      
      if (warpIntensity > 0) {
        // Stretch scale based on warp intensity - creates the "warp drive" effect
        const stretchFactor = 1 + warpIntensity * 2; // Stretch up to 3x
        const squashFactor = 1 / Math.sqrt(stretchFactor); // Preserve area
        
        // Apply directional stretch
        if (Math.abs(warpDirection.x) > Math.abs(warpDirection.y)) {
          // Moving horizontally
          sprite.scale.x = currentScale * stretchFactor;
          sprite.scale.y = currentScale * squashFactor;
        } else {
          // Moving vertically
          sprite.scale.x = currentScale * squashFactor;
          sprite.scale.y = currentScale * stretchFactor;
        }
        
        // Add motion blur/trail effect via alpha
        sprite.alpha = 0.7 + (1 - warpIntensity) * 0.3;
        
        // Rotate to face movement direction during warp
        if (warpDirection.x !== 0 || warpDirection.y !== 0) {
          sprite.rotation = Math.atan2(warpDirection.y, warpDirection.x);
        }
      } else {
        // Normal state
        sprite.scale.set(currentScale);
        sprite.alpha = 1;
        sprite.rotation = agent.rotation;
      }

      // Position
      sprite.x = agent.x;
      sprite.y = agent.y;

      // Update halo pulse
      const halo = sprite.getChildByName('halo') as PIXI.Graphics;
      if (halo) {
        const pulseScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
        // Expand halo during warp for energy field effect
        const warpHaloScale = warpIntensity > 0 ? 1 + warpIntensity * 1.5 : 1;
        halo.scale.set(pulseScale * warpHaloScale);
        halo.alpha = agent.energy * 0.5 + warpIntensity * 0.3;
      }

      // Update ring rotation
      const ring = sprite.getChildByName('ring') as PIXI.Graphics;
      if (ring) {
        // Spin faster during warp
        const rotationSpeed = warpIntensity > 0 ? 0.005 : 0.001;
        ring.rotation = -this.time * rotationSpeed;
      }

      // Update core glow based on energy
      const core = sprite.getChildByName('core') as PIXI.Graphics;
      if (core) {
        // Brighter during warp
        core.alpha = 0.7 + agent.energy * 0.3 + warpIntensity * 0.4;
      }
    });
  }

  private renderTrails() {
    this.trailGraphics.clear();
    
    this.agents.forEach(agent => {
      // Render warp drive trail during entrance/exit
      const warpIntensity = (agent as any).warpIntensity || 0;
      const warpDirection = (agent as any).warpDirection || { x: 0, y: 0 };
      
      if (warpIntensity > 0) {
        // Draw warp drive energy trail
        const trailLength = 80 * warpIntensity;
        const segments = 10;
        
        for (let i = 0; i < segments; i++) {
          const t = i / segments;
          const trailX = agent.x - warpDirection.x * trailLength * t;
          const trailY = agent.y - warpDirection.y * trailLength * t;
          const size = agent.size * (1 - t * 0.7) * warpIntensity;
          const alpha = (1 - t) * 0.4 * warpIntensity;
          
          // Draw energy particles along warp trail
          this.trailGraphics.circle(trailX, trailY, size);
          this.trailGraphics.fill({ color: agent.color, alpha });
          
          // Add glow effect
          if (i % 2 === 0) {
            this.trailGraphics.circle(trailX, trailY, size * 1.5);
            this.trailGraphics.fill({ color: 0xffffff, alpha: alpha * 0.3 });
          }
        }
        
        // Draw main warp streak line
        const streakEndX = agent.x - warpDirection.x * trailLength * 1.5;
        const streakEndY = agent.y - warpDirection.y * trailLength * 1.5;
        
        this.trailGraphics.moveTo(agent.x, agent.y);
        this.trailGraphics.lineTo(streakEndX, streakEndY);
        this.trailGraphics.stroke({
          color: agent.color,
          width: agent.size * warpIntensity,
          alpha: 0.3 * warpIntensity
        });
      }
      
      // Normal trail rendering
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
      const intensity = agent.beamIntensity;
      const pulse = Math.sin(agent.beamPulsePhase) * 0.3 + 0.7;
      
      // Calculate beam end point based on progress
      const endX = agent.x + (targetNode.x - agent.x) * progress;
      const endY = agent.y + (targetNode.y - agent.y) * progress;
      
      // Calculate beam direction
      const dx = targetNode.x - agent.x;
      const dy = targetNode.y - agent.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Outer glow beam (wide, soft)
      const glowWidth = this.config.beamWidthBase * 4 * intensity * pulse;
      this.beamGraphics.moveTo(agent.x, agent.y);
      this.beamGraphics.lineTo(endX, endY);
      this.beamGraphics.stroke({
        color: beamColor,
        width: glowWidth,
        alpha: 0.15 * intensity * pulse
      });
      
      // Middle glow beam
      const midWidth = this.config.beamWidthBase * 2 * intensity * pulse;
      this.beamGraphics.moveTo(agent.x, agent.y);
      this.beamGraphics.lineTo(endX, endY);
      this.beamGraphics.stroke({
        color: beamColor,
        width: midWidth,
        alpha: 0.4 * intensity * pulse
      });
      
      // Main beam (bright, sharp)
      const mainWidth = this.config.beamWidthBase * intensity * pulse;
      this.beamGraphics.moveTo(agent.x, agent.y);
      this.beamGraphics.lineTo(endX, endY);
      this.beamGraphics.stroke({
        color: beamColor,
        width: mainWidth,
        alpha: 0.8 * intensity * pulse
      });
      
      // Core beam (white, very bright)
      const coreWidth = this.config.beamCoreWidth * intensity * pulse;
      this.beamGraphics.moveTo(agent.x, agent.y);
      this.beamGraphics.lineTo(endX, endY);
      this.beamGraphics.stroke({
        color: this.config.colors.beamCore,
        width: coreWidth,
        alpha: intensity * pulse
      });
      
      // Energy particles along the beam
      const particleCount = Math.floor(distance / 50);
      for (let i = 0; i < particleCount; i++) {
        const t = (i / particleCount + this.time * 0.002) % 1;
        const px = agent.x + dx * t;
        const py = agent.y + dy * t;
        const particleSize = 2 + Math.sin(this.time * 0.01 + i) * 1;
        
        this.beamGraphics.circle(px, py, particleSize * intensity);
        this.beamGraphics.fill({ color: this.config.colors.beamCore, alpha: 0.6 * intensity * pulse });
      }
      
      // Impact glow at beam end (node)
      if (progress > 0.5) {
        const impactProgress = (progress - 0.5) * 2;
        const impactSize = 25 * impactProgress * intensity * pulse;
        
        // Outer impact glow
        this.beamGraphics.circle(targetNode.x, targetNode.y, impactSize * 1.5);
        this.beamGraphics.fill({ color: beamColor, alpha: 0.2 * impactProgress * intensity });
        
        // Inner impact glow
        this.beamGraphics.circle(targetNode.x, targetNode.y, impactSize);
        this.beamGraphics.fill({ color: beamColor, alpha: 0.4 * impactProgress * intensity });
        
        // Core impact
        this.beamGraphics.circle(targetNode.x, targetNode.y, impactSize * 0.5);
        this.beamGraphics.fill({ color: this.config.colors.beamCore, alpha: 0.8 * impactProgress * intensity });
        
        // Impact ripples
        for (let i = 0; i < this.config.impactRippleCount; i++) {
          const ripplePhase = (this.time * this.config.impactRippleSpeed + i / this.config.impactRippleCount) % 1;
          const rippleSize = impactSize * (0.5 + ripplePhase * 1.5);
          const rippleAlpha = (1 - ripplePhase) * 0.5 * impactProgress * intensity;
          
          this.beamGraphics.circle(targetNode.x, targetNode.y, rippleSize);
          this.beamGraphics.stroke({
            color: beamColor,
            width: 2,
            alpha: rippleAlpha
          });
        }
      }
      
      // Beam source glow at agent position
      const sourceSize = 15 * intensity * pulse;
      this.beamGraphics.circle(agent.x, agent.y, sourceSize * 1.5);
      this.beamGraphics.fill({ color: beamColor, alpha: 0.3 * intensity });
      this.beamGraphics.circle(agent.x, agent.y, sourceSize);
      this.beamGraphics.fill({ color: this.config.colors.beamCore, alpha: 0.6 * intensity });
    });
  }

  // Public API for controlling agents
  setAgentTarget(agentId: string, nodeId: string | number | null) {
    const agent = this.agents.find(a => a.id === agentId);
    if (!agent) return;
    
    // Don't allow target changes during entrance/exit animations
    if (agent.isEntering || agent.isExiting) return;
    
    agent.targetNodeId = nodeId;
    
    if (nodeId) {
      // Start approaching the target node
      agent.isApproaching = true;
      agent.approachProgress = 0;
      agent.isBeaming = false;
      agent.beamProgress = 0;
      agent.beamIntensity = 0;
      
      // Reset approach offset for fresh approach
      agent.approachOffset = { x: 0, y: 0 };
    } else {
      // Clear target - reset all beam-related state
      agent.isApproaching = false;
      agent.isBeaming = false;
      agent.beamProgress = 0;
      agent.beamIntensity = 0;
      agent.approachProgress = 0;
      agent.approachOffset = { x: 0, y: 0 };
    }
  }

  setRandomTargets(nodes: NodeData[]) {
    // Filter for available nodes (not just tasks)
    const availableNodes = nodes.filter(n => n.type === 'task' || n.type === 'project');
    if (availableNodes.length === 0) return;
    
    this.agents.forEach(agent => {
      // Skip agents that are entering or exiting
      if (agent.isEntering || agent.isExiting) return;
      
      if (Math.random() > 0.3) {
        const randomNode = availableNodes[Math.floor(Math.random() * availableNodes.length)];
        this.setAgentTarget(agent.id, randomNode.id);
      } else {
        this.setAgentTarget(agent.id, null);
      }
    });
  }

  clearAllTargets() {
    this.agents.forEach(agent => {
      // Clear all beam and target state for each agent
      agent.targetNodeId = null;
      agent.isApproaching = false;
      agent.isBeaming = false;
      agent.beamProgress = 0;
      agent.beamIntensity = 0;
      agent.approachProgress = 0;
      agent.approachOffset = { x: 0, y: 0 };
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
    
    // Clear any active beam and approach
    agent.isApproaching = false;
    agent.isBeaming = false;
    agent.targetNodeId = null;
    agent.beamProgress = 0;
    agent.beamIntensity = 0;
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

## File: src/utils/constants.ts
```typescript
export const COLORS = {
  bg: 0x0a0c0f,
  bgLight: 0x1e293b,
  
  // Node type colors
  project: 0x38bdba,    // Teal
  task: 0xf59e42,       // Amber
  person: 0xa78bfa,     // Purple
  milestone: 0x34d399,  // Green
  blocker: 0xef4444,    // Red
  
  // UI colors
  edge: 0x2a3441,
  edgeActive: 0x38bdba,
  guide: 0xffffff,
  text: 0xe8f4f3,
  textMuted: 0x6b7280,
  
  // Heat map gradient
  heatLow: 0x1e3a5f,
  heatMid: 0x38bdba,
  heatHigh: 0xf59e42
};

export const NEBULA_COLORS = {
  void: 0x050505,       // Deepest background
  dust: 0x1e293b,       // Subtle particulate
  nebulaPrimary: 0x312e81, // Deep Indigo
  nebulaSecondary: 0x115e59 // Deep Teal
};

export const CARD_DIMENSIONS = {
  MINI: { w: 140, h: 48, r: 8 },
  FULL: { w: 200, h: 100, r: 8 }
};

export const NODE_HIT_RADII = {
  HEAT: 15,
  DOTS: 25,
  BADGES: 28,
  PADDING: 15
};

export const ZOOM_LEVELS: Record<string, import('../types').ZoomLevelDef> = {
  // Adjusted zoom thresholds to allow seeing stable clusters before details pop in
  HEAT: { min: 0.05, max: 0.2, name: 'HEAT MAP', detail: 1 },
  DOTS: { min: 0.2, max: 0.4, name: 'CLUSTERS', detail: 2 },
  BADGES: { min: 0.4, max: 0.8, name: 'BADGES', detail: 3 },
  CARDS_MINI: { min: 0.8, max: 1.5, name: 'MINI CARDS', detail: 4 },
  CARDS_FULL: { min: 1.5, max: 5.0, name: 'FULL DETAILS', detail: 5 }
};

export const DEFAULT_CAMERA_CONFIG: import('../types').CameraConfig = {
  zoomSensitivity: 0.15,
  panMomentum: true,
  panFriction: 0.88,
  panning: {
    enabled: true,
    mode: 'cursor',       // Defaulting to the requested "Cursor/Touchpad" feel
    activeMode: 'always',
    activationKey: 'Control',
    speed: 12,
    zoneSize: 100,
    deadzone: 0.15,       // 15% center deadzone
    smoothing: 0.08       // Low value = high momentum/smoothness
  }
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

export interface AgentConfig {
  enabled: boolean;
  count: number;
  speed: number;
  size: number;
  orbitRadius: number;
  avoidanceRadius: number;
  avoidanceStrength: number;
}
```

## File: src/components/controls/GraphInspector.tsx
```typescript
import React from 'react';
import { Sliders, X, RotateCcw, ChevronRight, Zap, Cpu, Move, Bot, Target, ZapOff, LogOut, LogOut as LogOutAll } from 'lucide-react';
import { PhysicsConfig, GroupingField, RenderMode } from '../../types';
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
        cameraConfig, setCameraConfig,
        agentConfig, setAgentConfig,
        assignRandomTargets,
        clearAllTargets,
        exitRandomAgents,
        exitAllAgents
    } = useGraphStore(state => ({
        cardScale: state.cardScale,
        setCardScale: state.setCardScale,
        backgroundConfig: state.backgroundConfig,
        setBackgroundConfig: state.setBackgroundConfig,
        cameraConfig: state.cameraConfig,
        setCameraConfig: state.setCameraConfig,
        agentConfig: state.agentConfig,
        setAgentConfig: state.setAgentConfig,
        assignRandomTargets: state.assignRandomTargets,
        clearAllTargets: state.clearAllTargets,
        exitRandomAgents: state.exitRandomAgents,
        exitAllAgents: state.exitAllAgents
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

                    {/* Agent Fleet Controls */}
                    <div className="bg-black/20 p-3 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium text-white flex items-center gap-2">
                                <Bot size={12} className="text-purple-400" />
                                Agent Fleet
                            </span>
                            <div
                                className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${agentConfig.enabled ? 'bg-purple-600' : 'bg-gray-700'}`}
                                onClick={() => setAgentConfig({ enabled: !agentConfig.enabled })}
                            >
                                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${agentConfig.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </div>

                        {agentConfig.enabled && (
                            <>
                                <PhysicsSlider
                                    label="Count"
                                    value={agentConfig.count}
                                    min={0} max={50} step={1}
                                    onChange={(v) => setAgentConfig({ count: v })}
                                />
                                <PhysicsSlider
                                    label="Speed"
                                    value={agentConfig.speed}
                                    min={0.1} max={5.0} step={0.1}
                                    onChange={(v) => setAgentConfig({ speed: v })}
                                />
                                <PhysicsSlider
                                    label="Size"
                                    value={agentConfig.size}
                                    min={0.5} max={3.0} step={0.1}
                                    onChange={(v) => setAgentConfig({ size: v })}
                                />
                                <PhysicsSlider
                                    label="Avoidance"
                                    value={agentConfig.avoidanceStrength}
                                    min={0} max={2.0} step={0.1}
                                    onChange={(v) => setAgentConfig({ avoidanceStrength: v })}
                                />
                                
                                {/* Demo Controls */}
                                <div className="pt-2 border-t border-white/10 space-y-2">
                                    <div className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-2">Demo Controls</div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={assignRandomTargets}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 hover:border-purple-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <Target size={11} />
                                            Assign Targets
                                        </button>
                                        <button
                                            onClick={clearAllTargets}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30 hover:border-red-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <ZapOff size={11} />
                                            Clear Beams
                                        </button>
                                        <button
                                            onClick={() => exitRandomAgents(3)}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 hover:border-amber-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <LogOut size={11} />
                                            Exit 3
                                        </button>
                                        <button
                                            onClick={exitAllAgents}
                                            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-orange-600/20 border border-orange-500/30 text-orange-300 hover:bg-orange-600/30 hover:border-orange-500/50 transition-all text-[10px] font-medium"
                                        >
                                            <LogOutAll size={11} />
                                            Exit All
                                        </button>
                                    </div>
                                </div>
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

## File: src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, RenderMode, CardScaleConfig } from '../../types';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII } from '../../utils/constants';
import { lerpColor, getTypeIcon } from '../../utils/helpers';
import { GroupSystem } from './GroupSystem';
import { CameraSystem } from './CameraSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';

export class RenderSystem {
    // Containers & Graphics
    app: PIXI.Application;
    worldContainer: PIXI.Container;
    overlayContainer: PIXI.Container;
    groupsContainer: PIXI.Container;
    nodesContainer: PIXI.Container;
    focusedNodesContainer: PIXI.Container;
    guidesContainer: PIXI.Container;
    edgesContainer: PIXI.Container;
    focusedEdgesContainer: PIXI.Container;
    edgesGraphics: PIXI.Graphics;
    focusedEdgesGraphics: PIXI.Graphics;
    groupsGraphics: PIXI.Graphics;
    groupLabels: PIXI.Container;

    // Visual State
    nodeSprites: PIXI.Container[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';
    cardScale: CardScaleConfig = { mini: 1.0, full: 1.0 };

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: PIXI.Container | null = null;
    private hoveredNodeSprite: PIXI.Container | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, { 
        x: number, 
        y: number, 
        radius: number,
        scale: number, // 0 to 1 multiplier for entrance/exit
        isExiting: boolean
    }> = new Map();

    // Guide/Navigation State
    private activeGuides: PIXI.Container[] = [];
    private guidePool: PIXI.Container[] = [];
    private onNavigate: ((targetId: string | number) => void) | null = null;

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;

    // Filters
    private blurFilter: PIXI.BlurFilter;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container) {
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;

        this.groupsContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.guidesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.focusedNodesContainer = new PIXI.Container();
        this.focusedEdgesContainer = new PIXI.Container();
        this.groupLabels = new PIXI.Container();

        this.edgesGraphics = new PIXI.Graphics();
        this.focusedEdgesGraphics = new PIXI.Graphics();
        this.groupsGraphics = new PIXI.Graphics();

        this.worldContainer.addChild(this.groupsContainer);
        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.guidesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.worldContainer.addChild(this.focusedEdgesContainer);
        this.worldContainer.addChild(this.focusedNodesContainer);
        this.worldContainer.addChild(this.groupLabels);

        this.groupsContainer.addChild(this.groupsGraphics);
        this.edgesContainer.addChild(this.edgesGraphics);
        this.focusedEdgesContainer.addChild(this.focusedEdgesGraphics);

        this.blurFilter = new PIXI.BlurFilter();
        this.blurFilter.strength = 5;
    }

    setNavigationHandler(handler: (targetId: string | number) => void) {
        this.onNavigate = handler;
    }

    private getGuideFromPool(): PIXI.Container {
        let guide = this.guidePool.pop();
        if (!guide) {
            guide = new PIXI.Container();
            guide.eventMode = 'static';
            guide.cursor = 'pointer';

            // Hit Area / Background
            const bg = new PIXI.Graphics();
            bg.circle(0, 0, 11);
            bg.fill({ color: COLORS.bgLight, alpha: 1 });
            bg.stroke({ color: COLORS.edgeActive, width: 2 });
            guide.addChild(bg);

            // Arrow Icon
            const arrow = new PIXI.Graphics();
            arrow.moveTo(-3, -4);
            arrow.lineTo(5, 0);
            arrow.lineTo(-3, 4);
            arrow.stroke({ color: COLORS.guide, width: 2, cap: 'round', join: 'round' });
            guide.addChild(arrow);

            // Use pointertap for reliable click detection
            guide.on('pointertap', (e) => {
                e.stopPropagation();
                const targetId = (guide as any).targetId;
                if (this.onNavigate && targetId !== undefined) {
                    this.onNavigate(targetId);
                }
            });
        }
        guide.visible = true;
        guide.alpha = 0; // Fade in
        return guide;
    }

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.focusedNodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupVisuals.clear();
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        data.nodes.forEach((node, index) => {
            const sprite = this.createNodeSprite(node, index, onHover);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });
    }

    createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void) {
        const container = new PIXI.Container();
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Start invisible/small for entrance animation
        container.scale.set(0);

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
        const badgeGfx = new PIXI.Graphics();
        const badgeRadius = 24;
        const badgeColor = (COLORS as any)[node.type];

        // Background Circle
        badgeGfx.circle(0, 0, badgeRadius);
        badgeGfx.fill({ color: COLORS.bgLight });

        // Progress Track (Dimmed) & Value (Active)
        badgeGfx.stroke({ color: badgeColor, width: 3, alpha: 0.2 }); // Track

        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + ((Math.PI * 2) * (node.progress / 100));

        if (node.progress > 0) {
            badgeGfx.beginPath();
            badgeGfx.arc(0, 0, badgeRadius, startAngle, endAngle);
            badgeGfx.stroke({ color: badgeColor, width: 3, cap: 'round' });
        }

        badge.addChild(badgeGfx);

        const badgeIcon = new PIXI.Text({
            text: getTypeIcon(node.type),
            style: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 22,
                fill: badgeColor,
            },
            resolution: window.devicePixelRatio * 2
        });
        badgeIcon.anchor.set(0.5);
        badge.addChild(badgeIcon); // Add text on top of graphics

        badge.label = 'badge';
        badge.visible = false;
        container.addChild(badge);

        // Selection ring (Moved before cards so it renders behind them)
        const selectionRing = new PIXI.Graphics();
        selectionRing.label = 'selectionRing';
        selectionRing.visible = false;
        container.addChild(selectionRing);

        // Level 4: Pixi Mini Card (Hidden by default)
        const miniCard = createPixiMiniCard(node);
        miniCard.label = 'miniCard';
        miniCard.scale.set(this.cardScale.mini);
        miniCard.visible = false;
        container.addChild(miniCard);

        // Level 5: Pixi Full Card (Hidden by default)
        const fullCard = createPixiFullCard(node);
        fullCard.label = 'fullCard';
        fullCard.scale.set(this.cardScale.full);
        fullCard.visible = false;
        container.addChild(fullCard);

        container.on('pointerover', () => {
            onHover(node.id);
            this.animateHover(container, true);
        });
        container.on('pointerout', () => {
            onHover(null);
            this.animateHover(container, false);
        });

        // Entrance Animation
        gsap.to(container.scale, {
            x: 1, y: 1,
            duration: 0.6,
            ease: "back.out(1.7)",
            delay: Math.random() * 0.3 // Stagger slightly
        });

        return container;
    }

    animateHover(container: PIXI.Container, isHovered: boolean) {
        // Don't animate hidden/hiding nodes
        if ((container as any).isHiding) return;
        if (container.scale.x < 0.01) return;

        gsap.to(container.scale, {
            x: isHovered ? 1.2 : 1.0,
            y: isHovered ? 1.2 : 1.0,
            duration: 0.3,
            ease: "back.out(2)"
        });
    }

    setRenderMode(mode: RenderMode, cameraSystem?: CameraSystem) {
        this.renderMode = mode;
        // Force refresh if we have a camera (either passed or cached)
        const cam = cameraSystem || this.lastCameraSystem;
        if (cam) {
            // Reset cache to force update
            this.lastDetailLevel = -1;
            this.updateDetailLevel(cam, true);
        }
    }

    syncSprites(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];
                sprite.x = node.x;
                sprite.y = node.y;
            }
        });
    }

    updateVisibility(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            const sprite = this.nodeSprites[i];
            if (!sprite) return;

            const shouldBeVisible = !(node as any)._isHidden;
            
            if (shouldBeVisible) {
                if (!sprite.visible || (sprite as any).isHiding) {
                    sprite.visible = true;
                    (sprite as any).isHiding = false;
                    sprite.eventMode = 'static';
                    gsap.to(sprite.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(1.7)", overwrite: 'auto' });
                }
            } else {
                if (sprite.visible && !(sprite as any).isHiding) {
                    (sprite as any).isHiding = true;
                    sprite.eventMode = 'none'; // Disable interactions immediately
                    gsap.to(sprite.scale, { 
                        x: 0, y: 0, 
                        duration: 0.3, 
                        ease: "power2.in", 
                        overwrite: 'auto',
                        onComplete: () => { if ((sprite as any).isHiding) sprite.visible = false; } 
                    });
                }
            }
        });
    }

    updateCardScale(scale: CardScaleConfig) {
        this.cardScale = scale;
        // Update existing sprites
        this.nodeSprites.forEach(sprite => {
            const mini = sprite.getChildByLabel('miniCard');
            const full = sprite.getChildByLabel('fullCard');
            if (mini) mini.scale.set(scale.mini);
            if (full) full.scale.set(scale.full);
        });
        // Re-calculate hit areas immediately
        if (this.lastCameraSystem) this.updateDetailLevel(this.lastCameraSystem, true);
    }

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: any[]) {
        this.connectedNodes.clear();

        // Return old guides to pool
        this.activeGuides.forEach(g => {
            g.visible = false;
            g.removeAllListeners('pointerover');
            this.guidePool.push(g);
        });
        this.activeGuides = [];
        this.guidesContainer.removeChildren();

        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        const isFocusMode = selectedId !== null;
        const blurFilters = isFocusMode ? [this.blurFilter] : null;

        // Apply Blur to Background Layers
        this.groupsContainer.filters = blurFilters;
        this.edgesContainer.filters = blurFilters;
        this.nodesContainer.filters = blurFilters;
        this.groupLabels.filters = blurFilters;

        if (selectedId !== null) {
            const index = nodes.findIndex(n => n.id === selectedId);
            if (index !== -1) {
                this.selectedNodeSprite = this.nodeSprites[index];
                this.connectedNodes.add(index);
                edges.forEach(edge => {
                    if (edge.source === index) this.connectedNodes.add(edge.target);
                    else if (edge.target === index) this.connectedNodes.add(edge.source);
                });

                // Create guides for connected nodes
                edges.forEach(edge => {
                    let targetIndex = -1;
                    if (edge.source === index) targetIndex = edge.target;
                    else if (edge.target === index) targetIndex = edge.source;

                    if (targetIndex !== -1) {
                        const targetNode = nodes[targetIndex];
                        // Don't show guides to hidden nodes
                        if ((targetNode as any)._isHidden) return;

                        const guide = this.getGuideFromPool();
                        (guide as any).targetIndex = targetIndex;
                        (guide as any).targetId = targetNode.id;
                        (guide as any).sourceIndex = index;

                        this.guidesContainer.addChild(guide);
                        this.activeGuides.push(guide);

                        // Fade in animation
                        gsap.to(guide, { alpha: 1, duration: 0.3, delay: 0.1 });
                    }
                });
            }
        }

        if (hoveredId !== null) {
            const index = nodes.findIndex(n => n.id === hoveredId);
            if (index !== -1) {
                this.hoveredNodeSprite = this.nodeSprites[index];
            }
        }

        // Sort nodes into focused/unfocused containers
        if (isFocusMode) {
            this.nodeSprites.forEach((sprite, index) => {
                // Keep connected nodes and hovered node sharp
                const isFocused = this.connectedNodes.has(index) || sprite === this.hoveredNodeSprite;
                
                if (isFocused) {
                    if (sprite.parent !== this.focusedNodesContainer) {
                        this.focusedNodesContainer.addChild(sprite);
                    }
                } else {
                    if (sprite.parent !== this.nodesContainer) {
                        this.nodesContainer.addChild(sprite);
                    }
                }
            });
        } else {
            // Reset: Move everything back to nodesContainer
            while (this.focusedNodesContainer.children.length > 0) {
                this.nodesContainer.addChild(this.focusedNodesContainer.children[0]);
            }
        }

        // Force update detail to refresh dimming state
        if (this.lastCameraSystem) {
            this.updateDetailLevel(this.lastCameraSystem, true);
        }
    }

    render(data: GraphData, groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        this.drawGroups(groupSystem, cameraSystem, isGroupingEnabled);
        this.drawEdges(data, cameraSystem);
        this.syncGuides(data.nodes);
        this.updateDetailLevel(cameraSystem);
    }

    resetNodeVisuals() {
        this.nodeSprites.forEach(sprite => {
            if (!sprite.visible || (sprite as any).isHiding) return;
            
            // Pop effect: Scale to 0 then back to 1
            gsap.killTweensOf(sprite.scale);
            sprite.scale.set(0);
            
            gsap.to(sprite.scale, {
                x: 1, y: 1,
                duration: 0.5,
                delay: Math.random() * 0.15,
                ease: "back.out(1.5)"
            });
        });
    }

    private drawGroups(groupSystem: GroupSystem, cameraSystem: CameraSystem, isGroupingEnabled: boolean) {
        if (!isGroupingEnabled) {
            this.groupsGraphics.clear();
            this.groupLabels.visible = false;
            this.groupVisuals.clear();
            this.groupTextMap.forEach(l => l.visible = false);
            return;
        }
        this.groupLabels.visible = true;
        this.groupsGraphics.clear();
        const zoomLevel = cameraSystem.getCurrentZoomLevelDef();

        const currentIds = new Set<string>();

        // 1. Sync Computed Groups -> Visuals (Enter & Update)
        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;
            currentIds.add(group.id);

            let visual = this.groupVisuals.get(group.id);
            if (!visual) {
                // ENTER: "Blackhole" open
                visual = { 
                    x: group.x, 
                    y: group.y, 
                    radius: group.radius, 
                    scale: 0, 
                    isExiting: false 
                };
                this.groupVisuals.set(group.id, visual);
            }

            if (visual.isExiting) {
                visual.isExiting = false;
                gsap.killTweensOf(visual);
            }

            // Persist color/label data on visual for exit phase
            (visual as any)._color = group.color;
            (visual as any)._label = group.label;
            (visual as any)._count = group.nodes.length;

            gsap.to(visual, {
                x: group.x,
                y: group.y,
                radius: group.radius,
                scale: 1,
                duration: 0.6,
                overwrite: 'auto',
                ease: "back.out(0.6)"
            });
        });

        // 2. Handle Exits
        this.groupVisuals.forEach((visual, id) => {
            if (!currentIds.has(id) && !visual.isExiting) {
                visual.isExiting = true;
                // EXIT: "Blackhole" close
                gsap.to(visual, {
                    scale: 0,
                    duration: 0.4,
                    ease: "back.in(0.6)",
                    onComplete: () => {
                        this.groupVisuals.delete(id);
                        const label = this.groupTextMap.get(id);
                        if (label) label.visible = false;
                    }
                });
            }
        });

        // 3. Draw Active Visuals
        this.groupVisuals.forEach((visual, id) => {
            if (visual.scale < 0.01) return;

            const color = (visual as any)._color || COLORS.project;
            const labelText = (visual as any)._label || id;
            const count = (visual as any)._count || 0;

            const r = visual.radius * visual.scale;
            const alphaScale = visual.scale;

            const alpha = (zoomLevel.detail >= 4 ? 0.03 : 0.08) * alphaScale;
            const borderAlpha = (zoomLevel.detail >= 4 ? 0.08 : 0.2) * alphaScale;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(visual.x, visual.y, r);
            this.groupsGraphics.fill({ color, alpha });
            this.groupsGraphics.stroke({ color, width: 2, alpha: borderAlpha });
            this.groupsGraphics.stroke({ color, width: r * 0.1, alpha: 0.03 * alphaScale });
            this.groupsGraphics.closePath();

            let label = this.groupTextMap.get(id);
            if (!label) {
                label = new PIXI.Text({
                    text: '',
                    style: {
                        fontFamily: 'SF Mono, monospace',
                        fontSize: 14,
                        fill: color,
                        fontWeight: 'bold',
                        letterSpacing: 1,
                        align: 'center'
                    },
                    resolution: window.devicePixelRatio * 2
                });
                label.anchor.set(0.5);
                this.groupLabels.addChild(label);
                this.groupTextMap.set(id, label);
            }

            label.visible = true;
            label.style.fill = color;
            label.x = visual.x;
            label.y = visual.y - r - 20;
            label.text = `${labelText.toUpperCase()}\n${count}`;
            label.alpha = (zoomLevel.detail === 5 ? 0.15 : 0.9) * alphaScale;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem) {
        this.edgesGraphics.clear();
        this.focusedEdgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();
        const isFocusMode = this.selectedNodeSprite !== null;

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if ((source as any)._isHidden || (target as any)._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && ((this.selectedNodeSprite as any).nodeIndex === edge.source || (this.selectedNodeSprite as any).nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && ((this.hoveredNodeSprite as any).nodeIndex === edge.source || (this.hoveredNodeSprite as any).nodeIndex === edge.target));

            const targetGraphics = (isHighlighted && isFocusMode) ? this.focusedEdgesGraphics : this.edgesGraphics;

            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;

            targetGraphics.moveTo(source.x, source.y);
            targetGraphics.lineTo(target.x, target.y);
            targetGraphics.stroke({ color, width, alpha });
        });
    }

    private syncGuides(nodes: NodeData[]) {
        if (this.activeGuides.length === 0) return;

        const offsetDist = 90; // Increased distance from center

        this.activeGuides.forEach(guide => {
            const source = nodes[(guide as any).sourceIndex];
            const target = nodes[(guide as any).targetIndex];

            if (!source || !target) return;

            const angle = Math.atan2(target.y - source.y, target.x - source.x);

            guide.x = source.x + Math.cos(angle) * offsetDist;
            guide.y = source.y + Math.sin(angle) * offsetDist;
            guide.rotation = angle;
        });
    }

    private updateDetailLevel(cameraSystem: CameraSystem, forceUpdate = false) {
        this.lastCameraSystem = cameraSystem;
        const level = cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const currentZoom = cameraSystem.currentZoom;
        const usePixiCards = this.renderMode === 'pixi';

        // Check if anything significant changed to warrant a GSAP dispatch
        // We check detail level, render mode, and per-node focus changes
        const detailChanged = detail !== this.lastDetailLevel;
        const modeChanged = this.renderMode !== this.lastRenderMode;

        if (!detailChanged && !modeChanged && !forceUpdate) {
            // Light update: Just selection rings and hit areas if needed (usually cheap)
            this.updateSelectionRings(currentZoom);
            return;
        }

        this.lastDetailLevel = detail;
        this.lastRenderMode = this.renderMode;

        // Determine Hit Area once per level
        let currentHitArea: PIXI.Circle | PIXI.Rectangle;
        if (detail <= 3) {
            const radius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
            currentHitArea = new PIXI.Circle(0, 0, radius);
        } else if (detail === 4) {
            const { w, h } = { w: CARD_DIMENSIONS.MINI.w * this.cardScale.mini, h: CARD_DIMENSIONS.MINI.h * this.cardScale.mini };
            currentHitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
        } else {
            const { w, h } = { w: CARD_DIMENSIONS.FULL.w * this.cardScale.full, h: CARD_DIMENSIONS.FULL.h * this.cardScale.full };
            currentHitArea = new PIXI.Rectangle(-w / 2, -h / 2, w, h);
        }

        this.nodeSprites.forEach((sprite, index) => {
            sprite.hitArea = currentHitArea;

            // Check focus state change
            const isFocused = this.isNodeFocused(index);
            const focusAlpha = isFocused ? 1.0 : 0.15;

            // Only update if focus changed or global level changed
            // For now, since we have GSAP, we can just fire "to" tweens, GSAP handles overwrites efficiently.

            const heatDot = sprite.getChildByLabel('heatDot')!;
            const glowDot = sprite.getChildByLabel('glowDot')!;
            const badge = sprite.getChildByLabel('badge')!;
            const miniCard = sprite.getChildByLabel('miniCard')!;
            const fullCard = sprite.getChildByLabel('fullCard')!;

            // Standard levels
            const targetHeat = detail === 1 ? focusAlpha : 0;
            const targetGlow = detail === 2 ? focusAlpha : 0;
            const targetBadge = detail === 3 ? focusAlpha : 0;

            // Card levels (Only if using Pixi mode)
            const targetMini = (detail === 4 && usePixiCards) ? focusAlpha : 0;
            const targetFull = (detail === 5 && usePixiCards) ? focusAlpha : 0;

            const animateChild = (child: PIXI.Container, target: number) => {
                const isVisible = target > 0.01;

                // If aiming for invisible and already invisible, skip
                if (!isVisible && child.alpha < 0.01) {
                    child.visible = false;
                    return;
                }

                // If appearing, make visible immediately
                if (isVisible) child.visible = true;

                gsap.to(child, {
                    alpha: target,
                    duration: 0.4,
                    overwrite: 'auto',
                    onComplete: () => {
                        if (target < 0.01) child.visible = false;
                    }
                });
            };

            animateChild(heatDot, targetHeat);
            animateChild(glowDot, targetGlow);
            animateChild(badge, targetBadge);
            animateChild(miniCard, targetMini);
            animateChild(fullCard, targetFull);
        });

        this.updateSelectionRings(currentZoom);
    }

    private updateSelectionRings(currentZoom: number) {
        this.nodeSprites.forEach((sprite) => {
            const selectionRing = sprite.getChildByLabel('selectionRing') as PIXI.Graphics;
            if (sprite === this.selectedNodeSprite || sprite === this.hoveredNodeSprite) {
                selectionRing.visible = true;
                const ringSize = this.getInterpolatedRingSize(currentZoom);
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

    public isNodeFocused(nodeIndex: number): boolean {
        if (!this.selectedNodeSprite) return true;
        return this.connectedNodes.has(nodeIndex);
    }

    private getInterpolatedRingSize(zoom: number): number {
        const zoomPoints = [
            { zoom: 0.1, size: 15 },
            { zoom: 0.25, size: 25 },
            { zoom: 0.5, size: 35 },
            { zoom: 1.0, size: 60 },
            { zoom: 2.0, size: 90 },
            { zoom: 5.0, size: 120 },
        ];

        for (let i = 0; i < zoomPoints.length - 1; i++) {
            if (zoom >= zoomPoints[i].zoom && zoom < zoomPoints[i + 1].zoom) {
                const t = (zoom - zoomPoints[i].zoom) / (zoomPoints[i + 1].zoom - zoomPoints[i].zoom);
                return zoomPoints[i].size + (zoomPoints[i + 1].size - zoomPoints[i].size) * t;
            }
        }
        return zoom < zoomPoints[0].zoom ? zoomPoints[0].size : zoomPoints[zoomPoints.length - 1].size;
    }
}
```

## File: src/store/graphStore.ts
```typescript
import { create } from 'zustand';
import { GraphData, ZoomLevelDef, PhysicsConfig, GroupingField, CardScaleConfig, BackgroundConfig, CameraConfig, AgentConfig } from '../types';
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

  // Agent Settings
  agentConfig: AgentConfig;
  setAgentConfig: (config: Partial<AgentConfig>) => void;

  // Agent Demo Actions
  assignRandomTargets: () => void;
  clearAllTargets: () => void;
  exitRandomAgents: (count?: number) => void;
  exitAllAgents: () => void;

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

  agentConfig: {
    enabled: true,
    count: 12,
    speed: 1.5,
    size: 1.0,
    orbitRadius: 1.0,
    avoidanceRadius: 150,
    avoidanceStrength: 1.0
  },

  setAgentConfig: (config) => {
    set((state) => ({ agentConfig: { ...state.agentConfig, ...config } }));
    withEngine(get, (e) => e.updateAgentConfig(get().agentConfig));
  },

  // Agent Demo Actions
  assignRandomTargets: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.setRandomTargets(e.graphData.nodes);
      }
    });
  },

  clearAllTargets: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.clearAllTargets();
      }
    });
  },

  exitRandomAgents: (count = 3) => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.exitRandomAgents(count);
      }
    });
  },

  exitAllAgents: () => {
    withEngine(get, (e) => {
      if (e.agentSystem) {
        e.agentSystem.exitAllAgents();
      }
    });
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
import { GraphData, PhysicsConfig, GroupingField, ZoomLevelDef, CardScaleConfig, CameraConfig, AgentConfig } from '../types';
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
        this.agentSystem.updateConfig(state.agentConfig);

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

        // Agent System Setup
        // We want agents to be part of the world (move with camera) but ALWAYS on top of nodes.
        // We enable sorting on worldContainer and give agents a high z-index.
        this.worldContainer.sortableChildren = true;
        this.agentSystem.container.zIndex = 9999; // Very high z-index
        this.worldContainer.addChild(this.agentSystem.container);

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

    updateAgentConfig(config: AgentConfig) {
        // Handle enabled state change
        if (config.enabled !== undefined) {
            this.agentSystem.container.visible = config.enabled;
        }
        this.agentSystem.updateConfig(config);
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
