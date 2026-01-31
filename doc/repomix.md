# Directory Structure
```
src/
  engine/
    systems/
      AgentSystem.ts
    GraphEngine.ts
  store/
    graphStore.ts
  types.ts
```

# Files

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
    beamEnabled: true,
    beamIntensity: 1.0,
    beamWidth: 1.0,
    beamRange: 150,
    beamApproachDistance: 80, // Distance from node to stop before beaming
    beamApproachDuration: 1500, // ms
    beamPulseSpeed: 0.008,
    beamWidthBase: 4,
    beamCoreWidth: 1.5,
    impactRippleSpeed: 0.02,
    impactRippleCount: 3,
    // Hover behavior
    hoverDistance: 60, // Distance to maintain while beaming
    hoverOrbitSpeed: 0.001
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
    // Laser beaming controls
    if (newConfig.beamEnabled !== undefined) {
      this.config.beamEnabled = newConfig.beamEnabled;
    }
    if (newConfig.beamIntensity !== undefined) {
      this.config.beamIntensity = newConfig.beamIntensity;
    }
    if (newConfig.beamWidth !== undefined) {
      this.config.beamWidthBase = 4 * newConfig.beamWidth;
    }
    if (newConfig.beamRange !== undefined) {
      this.config.beamRange = newConfig.beamRange;
    }
    // Agent behavior
    if (newConfig.humanRatio !== undefined) {
      this.config.humanRatio = newConfig.humanRatio;
    }
    if (newConfig.orbitSpeed !== undefined) {
      this.config.orbitSpeedBase = 0.0003 * newConfig.orbitSpeed;
    }
    if (newConfig.trailLength !== undefined) {
      this.config.trailLength = newConfig.trailLength;
    }
    // Entrance/Exit
    if (newConfig.warpSpeed !== undefined) {
      this.config.entranceDuration = 2000 / newConfig.warpSpeed;
      this.config.exitDuration = 1500 / newConfig.warpSpeed;
    }
    // Positioning
    if (newConfig.approachDistance !== undefined) {
      this.config.beamApproachDistance = newConfig.approachDistance;
    }
    if (newConfig.hoverDistance !== undefined) {
      this.config.hoverDistance = newConfig.hoverDistance;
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

    // Warp distortion container - holds visual effects during warp
    const warpContainer = new PIXI.Container();
    warpContainer.name = 'warpContainer';
    warpContainer.visible = false;
    container.addChild(warpContainer);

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

    // Warp drive entrance animation - starts invisible, scales up with distortion
    container.scale.set(0);
    container.alpha = 0;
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
    // Handle entrance animation with amazing warp drive distortion effect
    if (agent.isEntering) {
      agent.entranceProgress += delta * 16.67; // Convert to ms
      const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
      
      // Calculate target orbital position
      const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Get edge starting position
      const edgePos = this.getEdgePosition(agent.entranceEdge);
      
      // Calculate direction vector
      const dx = targetX - edgePos.x;
      const dy = targetY - edgePos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const dirX = dx / distance;
      const dirY = dy / distance;
      
      // AMAZING WARP DRIVE EASING - like video game hyperspace jump
      // Phase 1 (0-0.15): Build up energy, barely moving
      // Phase 2 (0.15-0.4): Rapid acceleration - the "jump"
      // Phase 3 (0.4-0.7): High speed cruise
      // Phase 4 (0.7-1.0): Deceleration and materialization
      let easedProgress: number;
      let warpIntensity: number;
      
      if (progress < 0.15) {
        // Charge up phase - minimal movement
        const t = progress / 0.15;
        easedProgress = Math.pow(t, 3) * 0.05;
        warpIntensity = t * 0.2; // Building energy
      } else if (progress < 0.4) {
        // The WARP JUMP - exponential acceleration
        const t = (progress - 0.15) / 0.25;
        easedProgress = 0.05 + (1 - Math.pow(1 - t, 3)) * 0.55;
        warpIntensity = 0.2 + t * 0.8; // Peak warp
      } else if (progress < 0.7) {
        // Cruise at high speed
        const t = (progress - 0.4) / 0.3;
        easedProgress = 0.6 + t * 0.25;
        warpIntensity = 1.0 - t * 0.3; // Slight taper
      } else {
        // Deceleration and materialization
        const t = (progress - 0.7) / 0.3;
        easedProgress = 0.85 + (1 - Math.pow(1 - t, 2)) * 0.15;
        warpIntensity = 0.7 * (1 - t); // Fade out
      }
      
      // Position with warp distortion
      agent.x = edgePos.x + dx * easedProgress;
      agent.y = edgePos.y + dy * easedProgress;
      
      // Store warp effect for visual rendering
      (agent as any).warpProgress = progress;
      (agent as any).warpDirection = { x: dirX, y: dirY };
      (agent as any).warpIntensity = warpIntensity;
      (agent as any).warpSpeed = easedProgress;
      
      if (progress >= 1) {
        agent.isEntering = false;
        (agent as any).warpProgress = 0;
        (agent as any).warpIntensity = 0;
        (agent as any).warpSpeed = 0;
      }
      return; // Skip normal movement during entrance
    }
    
    // Handle exit animation with amazing warp drive distortion effect
    if (agent.isExiting) {
      agent.exitProgress += delta * 16.67;
      const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
      
      // Calculate exit edge position
      const edgePos = this.getEdgePosition(agent.exitEdge);
      
      // Calculate current orbital position (starting point)
      const currentX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const currentY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Calculate direction vector
      const dx = edgePos.x - currentX;
      const dy = edgePos.y - currentY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const dirX = dx / distance;
      const dirY = dy / distance;
      
      // AMAZING WARP EXIT - charge up then hyperspace jump
      // Phase 1 (0-0.3): Charge up - gather energy, slight pullback
      // Phase 2 (0.3-0.5): The JUMP - rapid acceleration
      // Phase 3 (0.5-1.0): Hyperspace cruise - streaking to edge
      let easedProgress: number;
      let warpIntensity: number;
      
      if (progress < 0.3) {
        // Charge up - pull back slightly before jump
        const t = progress / 0.3;
        easedProgress = -0.05 * Math.sin(t * Math.PI); // Slight pullback
        warpIntensity = t * 0.4; // Building energy
      } else if (progress < 0.5) {
        // The JUMP - explosive acceleration
        const t = (progress - 0.3) / 0.2;
        easedProgress = t * t * t * 0.5; // Cubic ease in
        warpIntensity = 0.4 + t * 0.6; // Rapid energy buildup
      } else {
        // Hyperspace cruise - maintain high speed to edge
        const t = (progress - 0.5) / 0.5;
        easedProgress = 0.5 + t * 0.5;
        warpIntensity = 1.0 + t * 0.5; // Intensify as we near edge
      }
      
      // Position with warp distortion
      agent.x = currentX + dx * easedProgress;
      agent.y = currentY + dy * easedProgress;
      
      // Store warp effect for visual rendering
      (agent as any).warpProgress = progress;
      (agent as any).warpDirection = { x: dirX, y: dirY };
      (agent as any).warpIntensity = warpIntensity;
      (agent as any).warpSpeed = easedProgress;
      
      if (progress >= 1) {
        // Reset agent for re-entry
        agent.isExiting = false;
        agent.exitProgress = 0;
        agent.isEntering = true;
        agent.entranceProgress = 0;
        agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
        (agent as any).warpProgress = 0;
        (agent as any).warpIntensity = 0;
        (agent as any).warpSpeed = 0;
      }
      return; // Skip normal movement during exit
    }
    
    // Handle approach to target node - FIXED: agents now stay near nodes
    if (agent.isApproaching && agent.targetNodeId) {
      const targetNode = nodes.find(n => n.id === agent.targetNodeId);
      if (targetNode) {
        agent.approachProgress += delta * 16.67;
        const progress = Math.min(1, agent.approachProgress / this.config.beamApproachDuration);
        
        // Easing function for smooth approach
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        
        // Calculate approach position (at beamApproachDistance from node)
        // Use a consistent angle based on agent ID for deterministic positioning
        const approachAngle = (parseInt(agent.id.split('-')[1]) || 0) * 0.8;
        const approachX = targetNode.x + Math.cos(approachAngle) * this.config.beamApproachDistance;
        const approachY = targetNode.y + Math.sin(approachAngle) * this.config.beamApproachDistance * 0.6;
        
        // Store the approach position for hovering
        (agent as any).approachPosition = { x: approachX, y: approachY };
        
        // Interpolate from current position to approach position
        const startX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
        const startY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
        
        agent.x = startX + (approachX - startX) * easedProgress;
        agent.y = startY + (approachY - startY) * easedProgress;
        
        // Start beaming when close enough
        if (progress >= 0.7) {
          agent.isBeaming = true;
        }
        
        if (progress >= 1) {
          agent.isApproaching = false;
          // Store that we've reached the approach position
          (agent as any).hasReachedApproach = true;
        }
      }
      return; // Skip normal movement during approach
    }
    
    // FIXED: Hover near target node while beaming - agents stay close!
    if (agent.isBeaming && agent.targetNodeId && !agent.isApproaching) {
      const targetNode = nodes.find(n => n.id === agent.targetNodeId);
      if (targetNode && this.config.beamEnabled) {
        // Calculate hover position - orbit around the node at hover distance
        const hoverAngle = this.time * this.config.hoverOrbitSpeed + (parseInt(agent.id.split('-')[1]) || 0);
        const hoverX = targetNode.x + Math.cos(hoverAngle) * this.config.hoverDistance;
        const hoverY = targetNode.y + Math.sin(hoverAngle) * this.config.hoverDistance * 0.6;
        
        // Smoothly move to hover position
        const dx = hoverX - agent.x;
        const dy = hoverY - agent.y;
        agent.vx = dx * 0.05;
        agent.vy = dy * 0.05;
        
        agent.x += agent.vx * delta;
        agent.y += agent.vy * delta;
        
        // Update rotation to face the node
        const faceAngle = Math.atan2(targetNode.y - agent.y, targetNode.x - agent.x);
        agent.rotation = faceAngle;
        
        // Update trail
        agent.trail.unshift({ x: agent.x, y: agent.y, alpha: 1 });
        if (agent.trail.length > this.config.trailLength) {
          agent.trail.pop();
        }
        agent.trail.forEach((t, i) => {
          t.alpha = 1 - (i / agent.trail.length);
        });
        
        // Update beam progress
        agent.beamProgress = Math.min(1, agent.beamProgress + 0.02 * delta);
        agent.beamIntensity = Math.min(this.config.beamIntensity, agent.beamIntensity + 0.03 * delta);
        agent.beamPulsePhase += this.config.beamPulseSpeed * delta;
        
        return; // Skip normal orbital movement while beaming
      }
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

    // Update beam progress if beaming (only for non-hovering agents)
    if (agent.isBeaming && agent.targetNodeId && !agent.isApproaching) {
      // Already handled in the hover section above
    } else if (agent.isBeaming && agent.targetNodeId && agent.isApproaching) {
      // Still approaching - don't update beam yet
      agent.beamProgress = Math.max(0, agent.beamProgress - 0.05 * delta);
      agent.beamIntensity = Math.max(0, agent.beamIntensity - 0.05 * delta);
    } else {
      // Not beaming - fade out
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

      // Handle AMAZING warp drive visual distortion during entrance/exit
      const warpIntensity = (agent as any).warpIntensity || 0;
      const warpDirection = (agent as any).warpDirection || { x: 0, y: 0 };
      const warpProgress = (agent as any).warpProgress || 0;
      
      if (warpIntensity > 0) {
        // EXTREME warp distortion - like video game hyperspace
        const stretchFactor = 1 + warpIntensity * 4; // Stretch up to 5x
        // squashFactor calculated for potential future use
        void (1 / Math.sqrt(stretchFactor * 0.5));
        
        // Apply directional stretch based on movement direction
        const angle = Math.atan2(warpDirection.y, warpDirection.x);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        
        // Create directional stretch matrix effect
        sprite.scale.x = currentScale * (1 + stretchFactor * Math.abs(cos));
        sprite.scale.y = currentScale * (1 + stretchFactor * Math.abs(sin));
        
        // Dynamic alpha based on warp phase - fade in/out
        if (agent.isEntering) {
          // Fade in during entrance
          sprite.alpha = Math.min(1, warpProgress * 3);
        } else if (agent.isExiting) {
          // Fade out during exit
          sprite.alpha = Math.max(0, 1 - warpProgress * 1.5);
        } else {
          sprite.alpha = 0.8 + warpIntensity * 0.2;
        }
        
        // Rotate to face movement direction during warp
        sprite.rotation = angle;
        
        // Add chromatic aberration effect via multiple sprites (simulated via scale wobble)
        const wobble = Math.sin(this.time * 0.02) * warpIntensity * 0.1;
        sprite.scale.x += wobble;
        sprite.scale.y -= wobble;
      } else {
        // Normal state - smooth transition
        const targetScale = currentScale;
        sprite.scale.x += (targetScale - sprite.scale.x) * 0.1;
        sprite.scale.y += (targetScale - sprite.scale.y) * 0.1;
        sprite.alpha += (1 - sprite.alpha) * 0.1;
        sprite.rotation += (agent.rotation - sprite.rotation) * 0.1;
      }

      // Position
      sprite.x = agent.x;
      sprite.y = agent.y;

      // Update halo pulse with warp energy
      const halo = sprite.getChildByName('halo') as PIXI.Graphics;
      if (halo) {
        const pulseScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
        // MASSIVE halo expansion during warp
        const warpHaloScale = warpIntensity > 0 ? 1 + warpIntensity * 3 : 1;
        halo.scale.set(pulseScale * warpHaloScale);
        // Pulsing alpha during warp
        const warpAlpha = warpIntensity > 0 ? 0.3 + Math.sin(this.time * 0.01) * 0.2 * warpIntensity : 0;
        halo.alpha = agent.energy * 0.5 + warpAlpha;
      }

      // Update ring rotation - HYPER SPIN during warp
      const ring = sprite.getChildByName('ring') as PIXI.Graphics;
      if (ring) {
        // Spin MUCH faster during warp
        const rotationSpeed = warpIntensity > 0 ? 0.02 * warpIntensity : 0.001;
        ring.rotation = -this.time * rotationSpeed;
        // Expand ring during warp
        const ringScale = 1 + warpIntensity * 0.5;
        ring.scale.set(ringScale);
      }

      // Update core glow - INTENSE during warp
      const core = sprite.getChildByName('core') as PIXI.Graphics;
      if (core) {
        // Much brighter during warp
        const baseAlpha = 0.7 + agent.energy * 0.3;
        const warpAlpha = warpIntensity > 0 ? warpIntensity * 0.8 : 0;
        core.alpha = baseAlpha + warpAlpha;
        // Pulsing size during warp
        const warpSize = 1 + warpIntensity * Math.sin(this.time * 0.03) * 0.3;
        core.scale.set(warpSize);
      }

      // Update body glow
      const body = sprite.getChildByName('body') as PIXI.Graphics;
      if (body) {
        // Glow brighter during warp
        const warpGlow = warpIntensity > 0 ? warpIntensity * 0.5 : 0;
        body.alpha = 0.8 + warpGlow;
      }
    });
  }

  private renderTrails() {
    this.trailGraphics.clear();
    
    this.agents.forEach(agent => {
      // Render AMAZING warp drive trail during entrance/exit
      const warpIntensity = (agent as any).warpIntensity || 0;
      const warpDirection = (agent as any).warpDirection || { x: 0, y: 0 };
      // warpProgress available for future trail effects
      void ((agent as any).warpProgress || 0);
      
      if (warpIntensity > 0) {
        // EXTREME warp drive energy trail - like video game hyperspace
        const trailLength = 150 * warpIntensity;
        const segments = 20;
        
        // Draw multiple layers of warp trail for depth
        for (let layer = 0; layer < 3; layer++) {
          const layerAlpha = (0.5 - layer * 0.15) * warpIntensity;
          const layerSize = agent.size * (1.5 - layer * 0.3);
          
          for (let i = 0; i < segments; i++) {
            const t = i / segments;
            const offset = layer * 5;
            const trailX = agent.x - warpDirection.x * (trailLength + offset) * t;
            const trailY = agent.y - warpDirection.y * (trailLength + offset) * t;
            const size = layerSize * (1 - t * 0.8) * warpIntensity;
            const alpha = (1 - t) * layerAlpha;
            
            // Draw energy particles along warp trail
            this.trailGraphics.circle(trailX, trailY, size);
            const color = layer === 0 ? agent.color : (layer === 1 ? 0x88ccff : 0xffffff);
            this.trailGraphics.fill({ color, alpha });
          }
        }
        
        // Draw MAIN warp streak - the hyperspace line
        const streakLength = trailLength * 2;
        const streakEndX = agent.x - warpDirection.x * streakLength;
        const streakEndY = agent.y - warpDirection.y * streakLength;
        
        // Outer glow streak
        this.trailGraphics.moveTo(agent.x, agent.y);
        this.trailGraphics.lineTo(streakEndX, streakEndY);
        this.trailGraphics.stroke({
          color: agent.color,
          width: agent.size * 3 * warpIntensity,
          alpha: 0.2 * warpIntensity
        });
        
        // Middle streak
        this.trailGraphics.moveTo(agent.x, agent.y);
        this.trailGraphics.lineTo(streakEndX, streakEndY);
        this.trailGraphics.stroke({
          color: 0x88ccff,
          width: agent.size * 1.5 * warpIntensity,
          alpha: 0.4 * warpIntensity
        });
        
        // Core white streak
        this.trailGraphics.moveTo(agent.x, agent.y);
        this.trailGraphics.lineTo(streakEndX, streakEndY);
        this.trailGraphics.stroke({
          color: 0xffffff,
          width: agent.size * 0.5 * warpIntensity,
          alpha: 0.8 * warpIntensity
        });
        
        // Warp flash at agent position
        const flashSize = agent.size * (2 + warpIntensity * 2);
        const flashAlpha = warpIntensity * 0.5;
        this.trailGraphics.circle(agent.x, agent.y, flashSize);
        this.trailGraphics.fill({ color: 0xffffff, alpha: flashAlpha });
        
        // Add energy burst particles
        const burstCount = 8;
        for (let i = 0; i < burstCount; i++) {
          const angle = (i / burstCount) * Math.PI * 2 + this.time * 0.01;
          const burstDist = agent.size * (2 + warpIntensity * 3);
          const bx = agent.x + Math.cos(angle) * burstDist;
          const by = agent.y + Math.sin(angle) * burstDist;
          const bSize = agent.size * 0.3 * warpIntensity;
          
          this.trailGraphics.circle(bx, by, bSize);
          this.trailGraphics.fill({ color: agent.color, alpha: 0.6 * warpIntensity });
        }
      }
      
      // Normal trail rendering (only when not warping)
      if (warpIntensity <= 0 && agent.trail.length >= 2) {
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
      }
    });
  }

  private renderBeams(nodes: NodeData[]) {
    this.beamGraphics.clear();
    
    // Skip if beaming is disabled
    if (!this.config.beamEnabled) return;
    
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
      
      // Reset approach state
      agent.approachOffset = { x: 0, y: 0 };
      (agent as any).hasReachedApproach = false;
      (agent as any).approachPosition = null;
    } else {
      // Clear target - reset all beam-related state
      agent.isApproaching = false;
      agent.isBeaming = false;
      agent.beamProgress = 0;
      agent.beamIntensity = 0;
      agent.approachProgress = 0;
      agent.approachOffset = { x: 0, y: 0 };
      (agent as any).hasReachedApproach = false;
      (agent as any).approachPosition = null;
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
      (agent as any).hasReachedApproach = false;
      (agent as any).approachPosition = null;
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
    (agent as any).hasReachedApproach = false;
    (agent as any).approachPosition = null;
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
  // Laser beaming controls
  beamEnabled: boolean;
  beamIntensity: number;
  beamWidth: number;
  beamRange: number;
  // Agent behavior
  humanRatio: number;
  orbitSpeed: number;
  trailLength: number;
  // Entrance/Exit
  warpSpeed: number;
  // Positioning
  approachDistance: number;
  hoverDistance: number;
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
    avoidanceStrength: 1.0,
    // Laser beaming controls
    beamEnabled: true,
    beamIntensity: 1.0,
    beamWidth: 1.0,
    beamRange: 150,
    // Agent behavior
    humanRatio: 0.5,
    orbitSpeed: 1.0,
    trailLength: 8,
    // Entrance/Exit
    warpSpeed: 1.0,
    // Positioning
    approachDistance: 80,
    hoverDistance: 60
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
