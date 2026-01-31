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
      
      // Calculate starting position at edge - store it to avoid recalculation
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

      // Store the entrance edge position to avoid recalculation during animation
      (agent as any).entranceEdgePosition = edgePos;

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
    // Handle entrance animation - simple smooth movement
    if (agent.isEntering) {
      agent.entranceProgress += delta * 16.67; // Convert to ms
      const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
      
      // Calculate target orbital position
      const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
      const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;
      
      // Get stored edge starting position (to avoid recalculation with random offset)
      const edgePos = (agent as any).entranceEdgePosition || { x: agent.x, y: agent.y };
      
      // Calculate direction vector
      const dx = targetX - edgePos.x;
      const dy = targetY - edgePos.y;
      
      // Linear easing for smooth, constant speed movement
      const easedProgress = progress;
      
      // Position with linear easing
      agent.x = edgePos.x + dx * easedProgress;
      agent.y = edgePos.y + dy * easedProgress;
      
      if (progress >= 1) {
        agent.isEntering = false;
        (agent as any).entranceEdgePosition = null;
      }
      return; // Skip normal movement during entrance
    }
    
    // Handle exit animation - simple smooth movement
    if (agent.isExiting) {
      agent.exitProgress += delta * 16.67;
      const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
      
      // Get stored exit edge position (to avoid recalculation with random offset)
      const edgePos = (agent as any).exitEdgePosition || this.getEdgePosition(agent.exitEdge);
      
      // Get the stored starting position (actual current position when exit started)
      const startPos = (agent as any).exitStartPosition || { x: agent.x, y: agent.y };
      
      // Calculate direction vector from start to edge
      const dx = edgePos.x - startPos.x;
      const dy = edgePos.y - startPos.y;
      
      // Linear easing for smooth, constant speed movement
      const easedProgress = progress;
      
      // Position with linear easing
      agent.x = startPos.x + dx * easedProgress;
      agent.y = startPos.y + dy * easedProgress;
      
      if (progress >= 1) {
        // Reset agent for re-entry
        agent.isExiting = false;
        agent.exitProgress = 0;
        agent.isEntering = true;
        agent.entranceProgress = 0;
        agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
        (agent as any).exitStartPosition = null;
        (agent as any).exitEdgePosition = null;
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

      // Simple fade in/out during entrance/exit - no warp distortion
      if (agent.isEntering) {
        const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
        sprite.alpha = Math.min(1, progress * 3);
        sprite.scale.set(currentScale * Math.min(1, progress * 2));
        // Don't interpolate rotation during entrance - keep it stable
      } else if (agent.isExiting) {
        const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
        sprite.alpha = Math.max(0, 1 - progress * 1.5);
        sprite.scale.set(currentScale * (1 - progress * 0.5));
        // Don't interpolate rotation during exit - keep it stable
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

      // Update halo pulse - no warp expansion
      const halo = sprite.getChildByName('halo') as PIXI.Graphics;
      if (halo) {
        const pulseScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
        halo.scale.set(pulseScale);
        halo.alpha = agent.energy * 0.5;
      }

      // Update ring rotation - normal speed only
      const ring = sprite.getChildByName('ring') as PIXI.Graphics;
      if (ring) {
        ring.rotation = -this.time * 0.001;
        ring.scale.set(1);
      }

      // Update core glow - normal brightness only
      const core = sprite.getChildByName('core') as PIXI.Graphics;
      if (core) {
        const baseAlpha = 0.7 + agent.energy * 0.3;
        core.alpha = baseAlpha;
        core.scale.set(1);
      }

      // Update body glow
      const body = sprite.getChildByName('body') as PIXI.Graphics;
      if (body) {
        body.alpha = 0.8;
      }
    });
  }

  private renderTrails() {
    this.trailGraphics.clear();
    
    this.agents.forEach(agent => {
      // Skip warp trail rendering - no more warp effects
      // Only render normal trails when not entering/exiting
      if (!agent.isEntering && !agent.isExiting && agent.trail.length >= 2) {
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
    
    // Store the actual current position as starting point for exit
    (agent as any).exitStartPosition = { x: agent.x, y: agent.y };
    
    // Store the exit edge position to avoid recalculation during animation
    (agent as any).exitEdgePosition = this.getEdgePosition(agent.exitEdge);
    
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
