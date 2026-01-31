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
    worldBounds: { width: 2000, height: 2000 }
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

    for (let i = 0; i < this.config.agentCount; i++) {
      const isHuman = i < this.config.agentCount * this.config.humanRatio;
      const angle = (i / this.config.agentCount) * Math.PI * 2;
      const radius = 300 + Math.random() * 400;
      
      const agent: AgentData = {
        id: `agent-${i}`,
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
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
        trail: []
      };

      this.agents.push(agent);
      this.createAgentVisual(agent);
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

  private updateAgent(agent: AgentData, delta: number, _nodes: NodeData[]) {
    // Orbital movement
    agent.orbitAngle += agent.orbitSpeed * delta;
    
    // Floating motion (vertical bob)
    const floatY = Math.sin(this.time * agent.floatSpeed + agent.floatOffset) * 15;
    const floatX = Math.cos(this.time * agent.floatSpeed * 0.7 + agent.floatOffset) * 8;
    
    // Calculate target position
    const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius + floatX;
    const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6 + floatY;
    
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
