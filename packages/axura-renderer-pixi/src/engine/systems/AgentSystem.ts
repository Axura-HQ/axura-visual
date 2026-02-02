import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { NodeData, AgentConfig } from '../../types';
import { AgentData } from '../../types/agent';
import { AgentLogic } from './agent/AgentLogic';
import { AgentRenderer } from './agent/AgentRenderer';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../core/SignalBus';

export class AgentSystem extends BaseSystem {
  app: PIXI.Application;
  container: PIXI.Container;
  agents: AgentData[] = [];
  agentSprites: Map<string, PIXI.Container> = new Map();
  beamGraphics: PIXI.Graphics;
  trailGraphics: PIXI.Graphics;
  
  private logic: AgentLogic;
  private renderer: AgentRenderer;
  
  public get agentRenderer(): AgentRenderer { return this.renderer; }
  
  private config = {
    // Defaults matching logic config
    humanRatio: 0.5,
    colors: {
      human: 0x38bdf8,
      ai: 0xa855f7,
      beamHuman: 0x7dd3fc,
      beamAI: 0xd8b4fe,
      beamCore: 0xffffff,
      impactGlow: 0xffd700
    },
    // ...other base defaults used for initialization
    orbitSpeedBase: 0.0003,
    floatSpeedBase: 0.002,
    worldBounds: { width: 2000, height: 2000 },
    edgeMargin: 100
  };

  private time = 0;

  constructor(app: PIXI.Application, bus: SignalBus, worldBounds?: { width: number; height: number }) {
    super(bus);
    this.app = app;
    this.container = new PIXI.Container();
    this.container.eventMode = 'none';
    
    if (worldBounds) this.config.worldBounds = worldBounds;

    this.trailGraphics = new PIXI.Graphics();
    this.beamGraphics = new PIXI.Graphics();
    this.container.addChild(this.trailGraphics);
    this.container.addChild(this.beamGraphics);

    // Initialize Logic & Renderer with defaults
    this.logic = new AgentLogic(this.createLogicConfig({}));
    this.renderer = new AgentRenderer(this.createRendererConfig({}));

    this.initializeAgents();
  }

  public updateConfig(newConfig: AgentConfig) {
      // Map store config to internal config objects
      this.logic.updateConfig(this.createLogicConfig(newConfig));
      this.renderer.updateConfig(this.createRendererConfig(newConfig));

      if (newConfig.count !== undefined && newConfig.count !== this.agents.length) {
          this.reinitializeAgents(newConfig.count);
      }
      
      // Force update of sprite visuals immediately
      this.agents.forEach(agent => {
          const sprite = this.agentSprites.get(agent.id);
          if (sprite) this.renderer.updateVisual(agent, sprite, this.time);
      });
  }

  private createLogicConfig(overrides: Partial<AgentConfig>) {
      // Mapping logic... simplified for brevity, assumes defaults are managed
      return {
          humanRatio: overrides.humanRatio ?? 0.5,
          orbitSpeedBase: 0.0003 * (overrides.orbitSpeed ?? 1),
          floatSpeedBase: 0.002,
          speedMultiplier: overrides.speed ?? 1,
          orbitRadiusMultiplier: overrides.orbitRadius ?? 1,
          worldBounds: this.config.worldBounds,
          nodeAvoidanceRadius: overrides.avoidanceRadius ?? 120,
          avoidanceStrength: overrides.avoidanceStrength ?? 0.5,
          entranceDuration: 2000 / (overrides.warpSpeed ?? 1),
          exitDuration: 1500 / (overrides.warpSpeed ?? 1),
          edgeMargin: 100,
          beamApproachDistance: overrides.hoverRadius ?? 80,
          beamApproachDuration: 1500,
          hoverDistance: overrides.hoverRadius ?? 60,
          hoverOrbitSpeed: 0.001,
          trailLength: overrides.trailLength ?? 8,
          warpTrailLength: 20, // Longer trails for comet effect during warp
          beamEnabled: overrides.beamEnabled ?? true,
          beamIntensity: overrides.beamIntensity ?? 1.0,
          beamPulseSpeed: 0.008
      };
  }

  private createRendererConfig(overrides: Partial<AgentConfig>) {
      return {
          colors: this.config.colors,
          sizeMultiplier: overrides.size ?? 1,
          entranceDuration: 2000 / (overrides.warpSpeed ?? 1),
          exitDuration: 1500 / (overrides.warpSpeed ?? 1),
          beamEnabled: overrides.beamEnabled ?? true,
          beamWidthBase: 4 * (overrides.beamWidth ?? 1),
          beamCoreWidth: 1.5,
          impactRippleCount: 3,
          impactRippleSpeed: 0.02
      };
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
    const edges: ('top' | 'bottom' | 'left' | 'right')[] = ['top', 'bottom', 'left', 'right'];
    for (let i = 0; i < count; i++) {
      const isHuman = i < count * this.config.humanRatio;
      const angle = (i / count) * Math.PI * 2;
      const radius = 300 + Math.random() * 400;
      const entranceEdge = edges[i % edges.length];
      const edgePos = this.logic.getEdgePosition(entranceEdge);
      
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
        orbitCenterX: 0,
        orbitCenterY: 0,
        orbitRadius: radius,
        orbitAngle: angle,
        orbitSpeed: 0.0003 * (0.5 + Math.random()),
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: 0.002 * (0.8 + Math.random() * 0.4),
        trail: [],
        isEntering: true,
        isExiting: false,
        entranceProgress: 0,
        exitProgress: 0,
        entranceEdge,
        exitEdge: 'right',
        avoidanceVector: { x: 0, y: 0 },
        avoidanceStrength: 0,
        isApproaching: false,
        approachProgress: 0,
        approachOffset: { x: 0, y: 0 },
        beamIntensity: 0,
        beamPulsePhase: Math.random() * Math.PI * 2,
        isHovered: false,
        isSelected: false
      };

      agent.entranceEdgePosition = edgePos;
      this.agents.push(agent);
      this.agentSprites.set(agent.id, this.renderer.createVisual(agent));
      this.container.addChild(this.agentSprites.get(agent.id)!);
    }
  }

  updateAgents(delta: number, nodes: NodeData[]) {
    this.time += delta;

    // Check for idle timeout (5 minutes = 300000ms) and auto-exit
    const now = Date.now();
    this.agents.forEach(agent => {
        if (agent.idleStartTime && !agent.isEntering && !agent.isExiting) {
            const idleDuration = now - agent.idleStartTime;
            if (idleDuration >= 300000) { // 5 minutes
                this.exitAgent(agent);
            }
        }
    });

    // Get screen center and world scale for parallax calculation
    const screenCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
    const worldScale = this.container.worldTransform.a;

    this.agents.forEach(agent => {
        this.logic.update(agent, delta, this.time, nodes);
        const sprite = this.agentSprites.get(agent.id);
        if (sprite) this.renderer.updateVisual(agent, sprite, this.time, screenCenter, worldScale);
    });
    this.renderer.renderTrails(this.trailGraphics, this.agents, screenCenter, worldScale);
    this.renderer.renderBeams(this.beamGraphics, this.agents, nodes, this.time, screenCenter, worldScale);
  }

  private exitAgent(agent: AgentData) {
      agent.isExiting = true;
      agent.exitProgress = 0;
      agent.exitStartPosition = { x: agent.x, y: agent.y };
      agent.exitEdgePosition = this.logic.getEdgePosition(agent.exitEdge);
      // Clear idle state
      agent.idleStartTime = undefined;
      agent.lastTargetNodeId = undefined;
      this.setAgentTarget(agent.id, null);
  }

  // Public Control API
  setAgentTarget(agentId: string, nodeId: string | number | null) {
      const agent = this.agents.find(a => a.id === agentId);
      if (!agent || agent.isEntering || agent.isExiting) return;

      // If clearing target and agent was beaming, save the last target for idle behavior
      if (!nodeId && agent.targetNodeId && agent.isBeaming) {
          agent.lastTargetNodeId = agent.targetNodeId;
          agent.idleStartTime = Date.now();
      }

      agent.targetNodeId = nodeId;

      if (nodeId) {
          agent.isApproaching = true;
          agent.approachProgress = 0;
          agent.isBeaming = false;
          agent.beamProgress = 0;
          agent.beamIntensity = 0;
          // Clear idle state when getting a new target
          agent.idleStartTime = undefined;
          // Clear trail to prevent artifacts when starting approach
          agent.trail = [];
          agent.approachStartPosition = null;
          agent.hasReachedApproach = false;
      } else {
          agent.isApproaching = false;
          agent.isBeaming = false;
          agent.beamProgress = 0;
          agent.beamIntensity = 0;
          agent.approachStartPosition = null;
      }
  }

  setRandomTargets(nodes: NodeData[]) {
      const available = nodes.filter(n => n.type === 'task' || n.type === 'project');
      if (available.length === 0) return;
      this.agents.forEach(agent => {
          if (!agent.isEntering && !agent.isExiting) {
              this.setAgentTarget(agent.id, Math.random() > 0.3 ? available[Math.floor(Math.random() * available.length)].id : null);
          }
      });
  }

  clearAllTargets() {
      this.agents.forEach(a => this.setAgentTarget(a.id, null));
  }

  exitRandomAgents(count: number = 3) {
      const available = this.agents.filter(a => !a.isEntering && !a.isExiting).sort(() => Math.random() - 0.5);
      available.slice(0, count).forEach(a => this.exitAgent(a));
  }

  exitAllAgents() {
    this.exitRandomAgents(this.agents.length);
  }

  // Agent interaction methods
  hitTestAgent(screenX: number, screenY: number): string | null {
    // Convert screen coordinates to world coordinates using the container's world transform
    const worldTransform = this.container.worldTransform;
    const worldX = (screenX - worldTransform.tx) / worldTransform.a;
    const worldY = (screenY - worldTransform.ty) / worldTransform.d;

    // Get screen center and world scale for parallax calculation
    const screenCenter = { x: this.app.screen.width / 2, y: this.app.screen.height / 2 };
    const worldScale = worldTransform.a;

    const hitRadius = 30; // Slightly larger than visual size for better UX
    let closestAgent: AgentData | null = null;
    let closestDist = Infinity;
    
    for (const agent of this.agents) {
      // Calculate parallax offset for hit testing
      const parallaxOffset = this.renderer.calculateParallaxOffset(agent, screenCenter, worldScale);
      const agentX = agent.x + parallaxOffset.x;
      const agentY = agent.y + parallaxOffset.y;

      const dx = agentX - worldX;
      const dy = agentY - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < hitRadius && dist < closestDist) {
        closestDist = dist;
        closestAgent = agent;
      }
    }
    
    return closestAgent ? closestAgent.id : null;
  }

  setAgentHovered(agentId: string | null) {
    this.agents.forEach(agent => {
      agent.isHovered = agent.id === agentId;
    });
  }

  setAgentSelected(agentId: string | null) {
    this.agents.forEach(agent => {
      agent.isSelected = agent.id === agentId;
    });
  }

  getHoveredAgent(): AgentData | null {
    return this.agents.find(a => a.isHovered) || null;
  }

  getSelectedAgent(): AgentData | null {
    return this.agents.find(a => a.isSelected) || null;
  }

  destroy() {
      this.agentSprites.forEach(s => { gsap.killTweensOf(s); s.destroy(); });
      this.agentSprites.clear();
      this.container.destroy({ children: true });
  }
}