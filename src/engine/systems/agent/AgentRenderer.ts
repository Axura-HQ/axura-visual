import * as PIXI from 'pixi.js';
import { AgentData } from '../../../types/agent';
import { NodeData, ParallaxConfig } from '../../../types';

export interface AgentRendererConfig {
    colors: {
        human: number;
        ai: number;
        beamHuman: number;
        beamAI: number;
        beamCore: number;
        impactGlow: number;
    };
    sizeMultiplier: number;
    entranceDuration: number;
    exitDuration: number;
    beamEnabled: boolean;
    beamWidthBase: number;
    beamCoreWidth: number;
    impactRippleCount: number;
    impactRippleSpeed: number;
}

export class AgentRenderer {
    // Pools
    private haloPool: PIXI.Graphics[] = [];
    private bodyPool: PIXI.Graphics[] = [];
    private corePool: PIXI.Graphics[] = [];
    private ringPool: PIXI.Graphics[] = [];
    private labelPool: PIXI.Text[] = [];

    // 3D Parallax Configuration
    private parallaxConfig: ParallaxConfig = {
        enabled: true,
        strength: 3.5, // How much z-depth affects visual position (dramatically increased for strong parallax effect)
        scaleStrength: 2.5, // How much z-depth affects scale (dramatically increased for strong depth perception)
        nodeDepthEnabled: true,
        agentDepthEnabled: true,
        groupDepthEnabled: true,
        edgeDepthEnabled: true
    };

    constructor(private config: AgentRendererConfig) {}

    updateConfig(config: AgentRendererConfig) {
        this.config = config;
    }

    /**
     * Calculate z-depth for an agent based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
    private calculateAgentZDepth(agent: AgentData): number {
        // Base depth from energy (higher energy = closer)
        let depth = agent.energy * 0.5;

        // Type-based depth adjustment (AI agents appear closer)
        const typeDepthBonus = agent.type === 'ai' ? 0.2 : 0.1;
        depth += typeDepthBonus;

        // Size-based depth (larger agents appear closer)
        depth += (agent.size / 15) * 0.2;

        // Interaction state bonus (hovered/selected agents appear closer)
        if (agent.isSelected) depth += 0.15;
        if (agent.isHovered) depth += 0.1;

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, depth));
    }

    /**
     * Calculate parallax offset for an agent based on its z-depth and screen position
     * Returns {x, y} offset in world coordinates
     */
    public calculateParallaxOffset(agent: AgentData, screenCenter: { x: number; y: number }, worldScale: number): { x: number; y: number } {
        if (!this.parallaxConfig.enabled || !this.parallaxConfig.agentDepthEnabled) return { x: 0, y: 0 };

        const zDepth = agent.zDepth ?? this.calculateAgentZDepth(agent);

        // Calculate agent's screen position
        const screenX = agent.x * worldScale + screenCenter.x;
        const screenY = agent.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        // Parallax offset: agents closer to camera (higher zDepth) move more
        const parallaxX = distX * zDepth * this.parallaxConfig.strength * 80;
        const parallaxY = distY * zDepth * this.parallaxConfig.strength * 80;

        return { x: parallaxX, y: parallaxY };
    }

    /**
     * Set parallax configuration
     */
    setParallaxConfig(config: Partial<ParallaxConfig>) {
        this.parallaxConfig = { ...this.parallaxConfig, ...config };
    }

    /**
     * Get current parallax configuration
     */
    getParallaxConfig(): ParallaxConfig {
        return { ...this.parallaxConfig };
    }

    // Note: calculateParallaxScale method removed - calculations are now inlined in updateVisual for performance

    createVisual(agent: AgentData): PIXI.Container {
        const container = new PIXI.Container();
        container.x = agent.x;
        container.y = agent.y;
        container.zIndex = 1000;

        const halo = this.getFromPool(this.haloPool, () => new PIXI.Graphics());
        this.drawHalo(halo, agent);
        halo.name = 'halo';
        container.addChild(halo);

        const body = this.getFromPool(this.bodyPool, () => new PIXI.Graphics());
        this.drawBody(body, agent);
        body.name = 'body';
        container.addChild(body);

        const core = this.getFromPool(this.corePool, () => new PIXI.Graphics());
        this.drawCore(core, agent);
        core.name = 'core';
        container.addChild(core);

        const ring = this.getFromPool(this.ringPool, () => new PIXI.Graphics());
        this.drawRing(ring, agent);
        ring.name = 'ring';
        container.addChild(ring);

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

        container.scale.set(0);
        container.alpha = 0;
        return container;
    }

    updateVisual(agent: AgentData, sprite: PIXI.Container, time: number, screenCenter?: { x: number; y: number }, worldScale?: number) {
        // Calculate and store z-depth if not already set
        if (agent.zDepth === undefined) {
            agent.zDepth = this.calculateAgentZDepth(agent);
        }

        // Optimized parallax offset calculation (inline for performance)
        let parallaxOffset = { x: 0, y: 0 };
        if (this.parallaxConfig.enabled && this.parallaxConfig.agentDepthEnabled && screenCenter && worldScale) {
            const zDepth = agent.zDepth;
            const screenX = agent.x * worldScale;
            const screenY = agent.y * worldScale;
            const distX = (screenX - screenCenter.x) / screenCenter.x;
            const distY = (screenY - screenCenter.y) / screenCenter.y;
            parallaxOffset = {
                x: distX * zDepth * this.parallaxConfig.strength * 100,
                y: distY * zDepth * this.parallaxConfig.strength * 100
            };
        }

        // Optimized parallax scale calculation (inline for performance)
        const zDepth = agent.zDepth;
        // Increased scale strength for much stronger depth perception
        // Clamp to minimum 0.3 to prevent negative scale (mirroring effect)
        let parallaxScale = 1;
        if (this.parallaxConfig.enabled && this.parallaxConfig.agentDepthEnabled) {
            parallaxScale = Math.max(0.3, 1 + (zDepth - 0.5) * this.parallaxConfig.scaleStrength * 4);
        }

        // Calculate base scale with hover/selection effects
        let targetScale = (agent.isBeaming ? 1.2 : 1) * this.config.sizeMultiplier * parallaxScale;
        if (agent.isHovered) targetScale *= 1.3;
        if (agent.isSelected) targetScale *= 1.5;

        if (agent.isEntering) {
            const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);
            sprite.alpha = Math.min(1, progress * 3);
            sprite.scale.set(targetScale * Math.min(1, progress * 2));
        } else if (agent.isExiting) {
            const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);
            sprite.alpha = Math.max(0, 1 - progress * 1.5);
            sprite.scale.set(targetScale * (1 - progress * 0.5));
        } else {
            sprite.scale.x += (targetScale - sprite.scale.x) * 0.1;
            sprite.scale.y += (targetScale - sprite.scale.y) * 0.1;
            sprite.alpha += (1 - sprite.alpha) * 0.1;
            sprite.rotation += (agent.rotation - sprite.rotation) * 0.1;
        }

        // Apply parallax offset to position
        sprite.x = agent.x + parallaxOffset.x;
        sprite.y = agent.y + parallaxOffset.y;

        const halo = sprite.getChildByName('halo') as PIXI.Graphics;
        if (halo) {
            // Enhanced halo for hover/selection
            const baseHaloScale = 1 + Math.sin(agent.pulsePhase) * 0.1;
            const hoverMultiplier = agent.isHovered ? 1.5 : 1;
            const selectMultiplier = agent.isSelected ? 2 : 1;
            halo.scale.set(baseHaloScale * hoverMultiplier * selectMultiplier);
            halo.alpha = agent.energy * (agent.isHovered || agent.isSelected ? 0.8 : 0.5);
            
            // Change halo color for selection
            if (agent.isSelected) {
                halo.clear();
                halo.circle(0, 0, agent.size * 3);
                halo.fill({ color: 0xffd700, alpha: 0.3 }); // Gold glow for selected
                const blur = new PIXI.BlurFilter();
                blur.strength = 12;
                halo.filters = [blur];
            } else if (agent.isHovered) {
                halo.clear();
                halo.circle(0, 0, agent.size * 3);
                halo.fill({ color: agent.color, alpha: 0.4 });
                const blur = new PIXI.BlurFilter();
                blur.strength = 10;
                halo.filters = [blur];
            }
        }

        const ring = sprite.getChildByName('ring') as PIXI.Graphics;
        if (ring) {
            ring.rotation = -time * 0.001;
            // Make ring more visible on hover/selection
            ring.alpha = agent.isHovered ? 0.8 : (agent.isSelected ? 1 : 0.4);
        }

        const core = sprite.getChildByName('core') as PIXI.Graphics;
        if (core) {
            core.alpha = 0.7 + agent.energy * 0.3;
            // Brighten core on hover/selection
            if (agent.isHovered || agent.isSelected) {
                core.alpha = 1;
            }
        }

        const label = sprite.getChildByName('label') as PIXI.Text;
        if (label) {
            // Show label on hover or selection
            const targetLabelAlpha = (agent.isHovered || agent.isSelected) ? 1 : 0;
            label.alpha += (targetLabelAlpha - label.alpha) * 0.2;
        }
    }

    renderTrails(graphics: PIXI.Graphics, agents: AgentData[], screenCenter?: { x: number; y: number }, worldScale?: number) {
        graphics.clear();
        agents.forEach(agent => {
            // Render trails for all states including entrance/exit for comet effect
            // Skip only during approach phase to prevent artifacts
            if (!agent.isApproaching && agent.trail.length >= 2) {
                const isWarping = agent.isEntering || agent.isExiting;
                const trailLength = agent.trail.length;

                // Calculate parallax offset for the agent (same as in updateVisual)
                let parallaxOffset = { x: 0, y: 0 };
                if (this.parallaxConfig.enabled && this.parallaxConfig.agentDepthEnabled && screenCenter && worldScale) {
                    const zDepth = agent.zDepth ?? this.calculateAgentZDepth(agent);
                    const screenX = agent.x * worldScale;
                    const screenY = agent.y * worldScale;
                    const distX = (screenX - screenCenter.x) / screenCenter.x;
                    const distY = (screenY - screenCenter.y) / screenCenter.y;
                    parallaxOffset = {
                        x: distX * zDepth * this.parallaxConfig.strength * 100,
                        y: distY * zDepth * this.parallaxConfig.strength * 100
                    };
                }

                for (let i = 0; i < trailLength - 1; i++) {
                    const t1 = agent.trail[i];
                    const t2 = agent.trail[i + 1];
                    // Apply parallax offset to trail positions
                    graphics.moveTo(t1.x + parallaxOffset.x, t1.y + parallaxOffset.y);
                    graphics.lineTo(t2.x + parallaxOffset.x, t2.y + parallaxOffset.y);

                    // Comet effect: longer, more visible trails during warp
                    const progress = i / trailLength;
                    const baseWidth = isWarping ? 6 : 2;
                    const baseAlpha = isWarping ? 0.6 : 0.3;
                    const width = baseWidth * (1 - progress * 0.8);
                    const alpha = baseAlpha * t1.alpha * (1 - progress * 0.5);

                    graphics.stroke({
                        color: agent.color,
                        width: width,
                        alpha: alpha
                    });
                }

                // Add glow effect for comet tail during warp
                if (isWarping && trailLength >= 3) {
                    for (let i = 2; i < trailLength; i += 2) {
                        const t = agent.trail[i];
                        const progress = i / trailLength;
                        const size = 4 * (1 - progress);
                        // Apply parallax offset to glow positions
                        graphics.circle(t.x + parallaxOffset.x, t.y + parallaxOffset.y, size);
                        graphics.fill({ color: agent.color, alpha: 0.2 * (1 - progress) });
                    }
                }
            }
        });
    }

    renderBeams(graphics: PIXI.Graphics, agents: AgentData[], nodes: NodeData[], time: number, screenCenter?: { x: number; y: number }, worldScale?: number) {
        graphics.clear();
        if (!this.config.beamEnabled) return;

        agents.forEach(agent => {
            if (!agent.isBeaming || !agent.targetNodeId || agent.beamProgress <= 0) return;
            const target = nodes.find(n => n.id === agent.targetNodeId);
            if (!target) return;

            const color = agent.type === 'human' ? this.config.colors.beamHuman : this.config.colors.beamAI;
            const progress = agent.beamProgress;
            const intensity = agent.beamIntensity;
            const pulse = Math.sin(agent.beamPulsePhase) * 0.3 + 0.7;

            // Calculate parallax offset for agent
            const agentParallaxOffset = screenCenter && worldScale
                ? this.calculateParallaxOffset(agent, screenCenter, worldScale)
                : { x: 0, y: 0 };

            // Calculate parallax offset for target node (using node's z-depth)
            const targetZDepth = target.zDepth ?? 0.5;
            const targetParallaxOffset = screenCenter && worldScale
                ? this.calculateNodeParallaxOffset(target, screenCenter, worldScale, targetZDepth)
                : { x: 0, y: 0 };

            const agentX = agent.x + agentParallaxOffset.x;
            const agentY = agent.y + agentParallaxOffset.y;
            const targetX = target.x + targetParallaxOffset.x;
            const targetY = target.y + targetParallaxOffset.y;

            const endX = agentX + (targetX - agentX) * progress;
            const endY = agentY + (targetY - agentY) * progress;
            const dx = targetX - agentX;
            const dy = targetY - agentY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Glow
            graphics.moveTo(agentX, agentY);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color, width: this.config.beamWidthBase * 4 * intensity * pulse, alpha: 0.15 * intensity });

            // Core
            graphics.moveTo(agentX, agentY);
            graphics.lineTo(endX, endY);
            graphics.stroke({ color: this.config.colors.beamCore, width: this.config.beamCoreWidth * intensity * pulse, alpha: intensity });

            // Particles
            const count = Math.floor(dist / 50);
            for (let i = 0; i < count; i++) {
                const t = (i / count + time * 0.002) % 1;
                graphics.circle(agentX + dx * t, agentY + dy * t, (2 + Math.sin(time * 0.01 + i)) * intensity);
                graphics.fill({ color: this.config.colors.beamCore, alpha: 0.6 * intensity });
            }

            // Impact
            if (progress > 0.5) {
                const ip = (progress - 0.5) * 2;
                const size = 25 * ip * intensity * pulse;
                graphics.circle(targetX, targetY, size * 1.5);
                graphics.fill({ color, alpha: 0.2 * ip * intensity });

                // Ripples
                for (let i = 0; i < this.config.impactRippleCount; i++) {
                    const rp = (time * this.config.impactRippleSpeed + i / this.config.impactRippleCount) % 1;
                    graphics.circle(targetX, targetY, size * (0.5 + rp * 1.5));
                    graphics.stroke({ color, width: 2, alpha: (1 - rp) * 0.5 * ip * intensity });
                }
            }
        });
    }

    /**
     * Calculate parallax offset for a node (used by beam rendering)
     */
    private calculateNodeParallaxOffset(node: NodeData, screenCenter: { x: number; y: number }, worldScale: number, zDepth: number): { x: number; y: number } {
        if (!this.parallaxConfig.enabled || !this.parallaxConfig.nodeDepthEnabled) return { x: 0, y: 0 };

        // Calculate node's screen position
        const screenX = node.x * worldScale + screenCenter.x;
        const screenY = node.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        // Parallax offset: nodes closer to camera (higher zDepth) move more
        const parallaxX = distX * zDepth * this.parallaxConfig.strength * 80;
        const parallaxY = distY * zDepth * this.parallaxConfig.strength * 80;

        return { x: parallaxX, y: parallaxY };
    }

    private getFromPool<T>(pool: T[], factory: () => T): T {
        return pool.length > 0 ? pool.pop()! : factory();
    }

    private drawHalo(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        g.circle(0, 0, agent.size * 3);
        g.fill({ color: agent.color, alpha: 0.15 });
        const blur = new PIXI.BlurFilter();
        blur.strength = 8;
        g.filters = [blur];
    }

    private drawBody(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        if (agent.type === 'human') {
            g.moveTo(0, -agent.size);
            g.lineTo(agent.size * 0.7, 0);
            g.lineTo(0, agent.size);
            g.lineTo(-agent.size * 0.7, 0);
        } else {
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
                const x = Math.cos(angle) * agent.size;
                const y = Math.sin(angle) * agent.size;
                i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
            }
        }
        g.closePath();
        g.fill({ color: agent.color, alpha: 0.3 });
        g.stroke({ color: agent.color, width: 2, alpha: 0.8 });
    }

    private drawCore(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        g.circle(0, 0, agent.size * 0.4);
        g.fill({ color: 0xffffff, alpha: 0.9 });
        g.circle(0, 0, agent.size * 0.25);
        g.fill({ color: agent.color, alpha: 1 });
    }

    private drawRing(g: PIXI.Graphics, agent: AgentData) {
        g.clear();
        const r = agent.size * 1.5;
        for (let i = 0; i < 8; i += 2) {
            g.arc(0, 0, r, (i/8)*Math.PI*2, ((i+1)/8)*Math.PI*2);
        }
        g.stroke({ color: agent.color, width: 1, alpha: 0.4 });
    }
}