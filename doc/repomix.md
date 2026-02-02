# Directory Structure
```
packages/
  axura-core/
    src/
      layout/
        GroupSystem.ts
  axura-renderer-pixi/
    src/
      engine/
        systems/
          agent/
            AgentRenderer.ts
          AgentSystem.ts
          RenderSystem.ts
        visuals/
          shared.ts
```

# Files

## File: packages/axura-core/src/layout/GroupSystem.ts
```typescript
import { GraphData, NodeData, PhysicsConfig, GroupingField } from '@axura/schema';
import { COLORS } from '../utils/constants';
import { getHashColor } from '../utils/helpers';

export interface ComputedGroup {
    id: string;
    label: string;
    color: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    visible: boolean;
    nodes: NodeData[];
    zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
}

export class GroupSystem {
    computedGroups: Map<string, ComputedGroup> = new Map();
    visualGroupBounds: Map<string, { x: number, y: number, radius: number }> = new Map();

    recomputeGroups(data: GraphData, groupingField: GroupingField, isGroupingEnabled: boolean, collisionRadius: number) {
        this.computedGroups.clear();
        this.visualGroupBounds.clear();

        if (!isGroupingEnabled) return;

        // 1. Determine all potential groups from the full dataset (ignoring visibility)
        // This ensures the macro-layout (circle slots) remains stable during filtering
        const allKeys = new Set<string>();
        data.nodes.forEach(node => {
            const val = node[groupingField];
            if (val === undefined || val === null || val === '' || String(val) === 'undefined') return;
            allKeys.add(String(val));
        });
        const sortedKeys = Array.from(allKeys).sort();

        // 2. Group *visible* nodes by the selected field
        const tempGroups = new Map<string, NodeData[]>();
        sortedKeys.forEach(k => tempGroups.set(k, []));

        data.nodes.forEach(node => {
            if (node._isHidden) return;

            const val = node[groupingField];
            if (val === undefined || val === null || val === '' || String(val) === 'undefined') return;
            const key = String(val);

            tempGroups.get(key)?.push(node);
        });

        // 3. Calculate Group Centers based on the stable keys
        const groupCount = sortedKeys.length;
        // Increased layout radius to ensure non-overlapping groups with large cards
        const layoutRadius = groupCount > 1 ? Math.max(600, groupCount * 300) : 0;

        sortedKeys.forEach((key, i) => {
            const nodes = tempGroups.get(key)!;

            // Determine Color
            let color = COLORS.project;
            if (groupingField === 'groupId') {
                const def = data.groups.find(g => g.id === key);
                if (def) color = def.color;
            } else if (groupingField === 'type') {
                color = (COLORS as Record<string, number>)[key] || COLORS.task;
            } else {
                color = getHashColor(key);
            }

            // Calculate Group Position (Circular Layout)
            const angle = (i / groupCount) * Math.PI * 2;
            const cx = groupCount === 1 ? 0 : Math.cos(angle) * layoutRadius;
            const cy = groupCount === 1 ? 0 : Math.sin(angle) * layoutRadius;

            // Use current collision radius to determine group size
            const nodeRadius = collisionRadius || 80;
            // Keep a minimal radius for empty groups to maintain the force graph structure
            // This prevents "collapse" of the slot
            const requiredRadius = nodes.length > 0
                ? Math.max(250, Math.sqrt(nodes.length) * nodeRadius * 1.1)
                : 100;

            this.computedGroups.set(key, {
                id: key,
                label: key,
                color,
                x: cx,
                y: cy,
                vx: 0,
                vy: 0,
                radius: requiredRadius,
                visible: nodes.length > 0,
                nodes
            });
        });
    }

    applyGroupForces(physicsConfig: PhysicsConfig) {
        const groups = Array.from(this.computedGroups.values());
        // Stronger center pull (0.005 base), scaled by gravity to allow warmup boost
        const centerStrength = 0.005 * (physicsConfig.gravity || 1);
        const spacingPadding = physicsConfig.groupDistance ?? 100;

        // 1. Apply Forces
        groups.forEach(g1 => {
            let fx = 0;
            let fy = 0;

            // Solar Gravity (Attract to World Center 0,0)
            fx -= g1.x * centerStrength;
            fy -= g1.y * centerStrength;

            // Gentle Orbital Motion
            const distFromCenter = Math.hypot(g1.x, g1.y);
            if (distFromCenter > 50) {
                const orbitSpeed = 0.0005 * (physicsConfig.gravity || 0.5) * (physicsConfig.orbitSpeed ?? 1);
                fx += -g1.y * orbitSpeed;
                fy += g1.x * orbitSpeed;
            }

            const friction = physicsConfig.friction ?? 0.9;
            g1.vx = (g1.vx * friction) + fx;
            g1.vy = (g1.vy * friction) + fy;

            g1.x += g1.vx;
            g1.y += g1.vy;
        });

        // 2. Resolve Hard Collisions (Groups never overlap)
        const iterations = 3;
        for (let k = 0; k < iterations; k++) {
            for (let i = 0; i < groups.length; i++) {
                const g1 = groups[i];
                for (let j = i + 1; j < groups.length; j++) {
                    const g2 = groups[j];

                    const dx = g1.x - g2.x;
                    const dy = g1.y - g2.y;
                    const distSq = dx * dx + dy * dy;
                    const dist = Math.sqrt(distSq);

                    const r1 = this.visualGroupBounds.get(g1.id)?.radius || g1.radius;
                    const r2 = this.visualGroupBounds.get(g2.id)?.radius || g2.radius;

                    const minDist = r1 + r2 + spacingPadding;

                    if (dist < minDist) {
                        const penetration = minDist - dist;
                        const nx = dist > 0 ? dx / dist : 1;
                        const ny = dist > 0 ? dy / dist : 0;

                        const moveFactor = 0.5 * 0.8;
                        const tx = nx * penetration * moveFactor;
                        const ty = ny * penetration * moveFactor;

                        g1.x += tx;
                        g1.y += ty;
                        g2.x -= tx;
                        g2.y -= ty;

                        g1.vx *= 0.9;
                        g1.vy *= 0.9;
                        g2.vx *= 0.9;
                        g2.vy *= 0.9;
                    }
                }
            }
        }
    }

    /**
     * Calculate z-depth for a group based on its properties
     * Groups with more nodes or larger radius appear closer to camera
     */
    calculateGroupZDepth(group: ComputedGroup): number {
        // Base depth on node count (more nodes = closer)
        const nodeCountFactor = Math.min(group.nodes.length / 20, 1) * 0.4;

        // Base depth on radius (larger groups = closer)
        const radiusFactor = Math.min(group.radius / 500, 1) * 0.3;

        // Base depth on distance from center (center groups = closer)
        const distFromCenter = Math.hypot(group.x, group.y);
        const centerFactor = Math.max(0, 1 - distFromCenter / 1000) * 0.3;

        // Combine factors (0-1 range)
        return Math.min(1, Math.max(0, nodeCountFactor + radiusFactor + centerFactor + 0.2));
    }
}
```

## File: packages/axura-renderer-pixi/src/engine/visuals/shared.ts
```typescript
import * as PIXI from 'pixi.js';

export const TEXT_STYLES = {
    BASE: { fontFamily: 'Inter, system-ui, sans-serif' },
    TAG: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fontWeight: 'bold' as const, letterSpacing: 1 },
    STATUS: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 8, fill: 0x6b7280 },
    NAME_FULL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '600' as const, fill: 0xffffff },
    NAME_MINI: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '500' as const, fill: 0xffffff },
    LABEL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0x6b7280 },
    VALUE: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0xffffff, fontWeight: '500' as const },
    ICON: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 18 },
    TYPE_MONO: { fontFamily: 'SF Mono, monospace', fontSize: 9, letterSpacing: 1 }
};

export function createCardBg(w: number, h: number, r: number): PIXI.Graphics {
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, r);
    bg.fill({ color: 0x0f1217, alpha: 1 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    return bg;
}

export function createMaskedBar(w: number, h: number, r: number, color: number, isVertical: boolean): PIXI.Container {
    const container = new PIXI.Container();
    const bar = new PIXI.Graphics();
    
    if (isVertical) {
        bar.rect(0, 0, 4, h);
    } else {
        bar.rect(0, 0, w, 4);
    }
    bar.fill({ color });

    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, r);
    mask.fill(0xffffff);
    
    bar.mask = mask;
    container.addChild(mask);
    container.addChild(bar);
    
    return container;
}
```

## File: packages/axura-renderer-pixi/src/engine/systems/agent/AgentRenderer.ts
```typescript
import * as PIXI from 'pixi.js';
import { AgentData } from '../../../types/agent';
import { NodeData } from '../../../types';
import { ParallaxSystem } from '@axura/core';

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

    private parallaxSystem?: ParallaxSystem;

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
        if (!this.parallaxSystem?.config.enabled || !this.parallaxSystem?.config.agentDepthEnabled) return { x: 0, y: 0 };

        const zDepth = agent.zDepth ?? this.calculateAgentZDepth(agent);

        // Calculate agent's screen position
        const screenX = agent.x * worldScale + screenCenter.x;
        const screenY = agent.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        return this.parallaxSystem.getOffset(distX, distY, zDepth);
    }

    /**
     * Set parallax system
     */
    setParallaxSystem(system: ParallaxSystem) {
        this.parallaxSystem = system;
    }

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

        const { enabled, agentDepthEnabled } = this.parallaxSystem?.config || { enabled: false, agentDepthEnabled: false };

        // Unified parallax offset calculation
        let parallaxOffset = { x: 0, y: 0 };
        if (enabled && agentDepthEnabled && screenCenter && worldScale && this.parallaxSystem) {
            parallaxOffset = this.parallaxSystem.getWorldOffset(
                agent.x, 
                agent.y, 
                agent.zDepth, 
                { x: screenCenter.x, y: screenCenter.y, scale: worldScale }, 
                { width: screenCenter.x * 2, height: screenCenter.y * 2 }
            );
        }

        // Optimized parallax scale calculation (inline for performance)
        const zDepth = agent.zDepth;
        // Increased scale strength for much stronger depth perception
        // Clamp to minimum 0.3 to prevent negative scale (mirroring effect)
        let parallaxScale = 1;
        if (enabled && agentDepthEnabled && this.parallaxSystem) {
            parallaxScale = this.parallaxSystem.getScale(zDepth, 4);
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

                // Unified parallax offset calculation
                let parallaxOffset = { x: 0, y: 0 };
                if (this.parallaxSystem?.config.enabled && this.parallaxSystem?.config.agentDepthEnabled && screenCenter && worldScale) {
                    parallaxOffset = this.parallaxSystem.getWorldOffset(
                        agent.x, 
                        agent.y, 
                        agent.zDepth ?? this.calculateAgentZDepth(agent),
                        { x: screenCenter.x, y: screenCenter.y, scale: worldScale }, 
                        { width: screenCenter.x * 2, height: screenCenter.y * 2 }
                    );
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
        if (!this.parallaxSystem?.config.enabled || !this.parallaxSystem?.config.nodeDepthEnabled) return { x: 0, y: 0 };

        // Calculate node's screen position
        const screenX = node.x * worldScale + screenCenter.x;
        const screenY = node.y * worldScale + screenCenter.y;

        // Distance from center (normalized -1 to 1)
        const distX = (screenX - screenCenter.x) / screenCenter.x;
        const distY = (screenY - screenCenter.y) / screenCenter.y;

        return this.parallaxSystem.getOffset(distX, distY, zDepth);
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
```

## File: packages/axura-renderer-pixi/src/engine/systems/AgentSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { NodeData, AgentConfig, AgentData } from '@axura/schema';
import { AgentLogic, BaseSystem, SignalBus } from '@axura/core';
import { AgentRenderer } from './agent/AgentRenderer';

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
```

## File: packages/axura-renderer-pixi/src/engine/systems/RenderSystem.ts
```typescript
import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { GraphData, NodeData, EdgeData, RenderMode, CardScaleConfig, NodeType } from '@axura/schema';
import { COLORS, CARD_DIMENSIONS, NODE_HIT_RADII, lerpColor, getTypeIcon, GroupSystem, ParallaxSystem, BaseSystem, SignalBus } from '@axura/core';
import { CameraSystem } from './CameraSystem';
import { createPixiMiniCard } from '../visuals/PixiMiniCard';
import { createPixiFullCard } from '../visuals/PixiFullCard';

// Extended type definitions for PIXI.Container with custom properties
interface NodeSprite extends PIXI.Container {
    nodeData: NodeData;
    nodeIndex: number;
    isHiding?: boolean;
    _lastParallaxScale?: number;
}

interface GuideSprite extends PIXI.Container {
    targetId?: string | number;
    targetIndex?: number;
    sourceIndex?: number;
}

interface GroupVisual {
    x: number;
    y: number;
    radius: number;
    scale: number;
    isExiting: boolean;
    _color?: number;
    _label?: string;
    _count?: number;
}

export class RenderSystem extends BaseSystem {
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
    nodeSprites: NodeSprite[] = [];
    groupTextMap: Map<string, PIXI.Text> = new Map();
    renderMode: RenderMode = 'react';
    cardScale: CardScaleConfig = { mini: 1.0, full: 1.0 };

    // Selection State (Synced from Engine/Store)
    private selectedNodeSprite: NodeSprite | null = null;
    private hoveredNodeSprite: NodeSprite | null = null;
    private connectedNodes: Set<number> = new Set();

    // Group Visuals Cache (GSAP managed)
    private groupVisuals: Map<string, GroupVisual> = new Map();

    // Guide/Navigation State
    private activeGuides: GuideSprite[] = [];
    private guidePool: GuideSprite[] = [];
    private onNavigate: ((targetId: string | number) => void) | null = null;

    // Caching for Optimization
    private lastDetailLevel: number = -1;
    private lastRenderMode: RenderMode = 'react';
    private lastCameraSystem: CameraSystem | null = null;

    // 3D Parallax System
    private parallaxSystem: ParallaxSystem;

    // Filters
    private blurFilter: PIXI.BlurFilter;

    constructor(app: PIXI.Application, worldContainer: PIXI.Container, overlayContainer: PIXI.Container, bus: SignalBus, parallaxSystem: ParallaxSystem) {
        super(bus);
        this.app = app;
        this.worldContainer = worldContainer;
        this.overlayContainer = overlayContainer;
        this.parallaxSystem = parallaxSystem;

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

    /**
     * Calculate z-depth for a node based on its properties
     * Returns a value between 0 (farthest) and 1 (closest to camera)
     */
    private calculateNodeZDepth(node: NodeData): number {
        // Base depth from heat (higher heat = closer)
        let depth = node.heat * 0.4;

        // Priority adds depth (higher priority = closer)
        depth += (node.priority / 10) * 0.3;

        // Progress adds depth (more complete = closer)
        depth += (node.progress / 100) * 0.2;

        // Type-based depth adjustment
        const typeDepthBonus: Record<NodeType, number> = {
            project: 0.1,
            task: 0.05,
            person: 0.15,
            milestone: 0.2,
            blocker: 0.25
        };
        depth += typeDepthBonus[node.type] || 0;

        // Clamp to 0-1 range
        return Math.max(0, Math.min(1, depth));
    }

    /**
     * Calculate parallax offset for a node based on its z-depth and camera position
     * Returns {x, y} offset in world coordinates
     */
    public calculateParallaxOffset(node: NodeData, cameraSystem: CameraSystem): { x: number; y: number } {
        if (!this.parallaxSystem.config.enabled || !this.parallaxSystem.config.nodeDepthEnabled) return { x: 0, y: 0 };

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        return this.parallaxSystem.getWorldOffset(
            node.x, 
            node.y, 
            zDepth, 
            cameraSystem.getWorldTransform(), 
            this.app.screen
        );
    }

    /**
     * Calculate scale multiplier based on z-depth
     * Nodes closer to camera appear larger
     */
    public calculateParallaxScale(node: NodeData): number {
        if (!this.parallaxSystem.config.enabled || !this.parallaxSystem.config.nodeDepthEnabled) return 1;

        const zDepth = node.zDepth ?? this.calculateNodeZDepth(node);
        return this.parallaxSystem.getScale(zDepth, 4);
    }

    setNavigationHandler(handler: (targetId: string | number) => void) {
        this.onNavigate = handler;
    }

    private getGuideFromPool(): GuideSprite {
        let guide = this.guidePool.pop();
        if (!guide) {
            guide = new PIXI.Container() as GuideSprite;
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
                const targetId = guide!.targetId;
                if (this.onNavigate && targetId !== undefined) {
                    this.onNavigate(targetId);
                }
            });
        }
        guide.visible = true;
        guide.alpha = 0; // Fade in
        return guide;
    }

    private pendingNodes: { node: NodeData; index: number }[] = [];
    private isBatchProcessing = false;
    private batchSize = 10; // Process 10 nodes per frame

    setData(data: GraphData, onHover: (id: string | number | null) => void) {
        this.nodesContainer.removeChildren();
        this.focusedNodesContainer.removeChildren();
        this.groupLabels.removeChildren();
        this.nodeSprites = [];
        this.groupVisuals.clear();
        this.groupTextMap.clear();
        this.selectedNodeSprite = null;
        this.hoveredNodeSprite = null;

        // Store nodes for batch processing instead of creating all at once
        this.pendingNodes = data.nodes.map((node, index) => ({ node, index }));
        this.isBatchProcessing = true;
        this.onHover = onHover;
    }

    private onHover: ((id: string | number | null) => void) | null = null;

    processBatch(): boolean {
        if (!this.isBatchProcessing || this.pendingNodes.length === 0) {
            this.isBatchProcessing = false;
            return false;
        }

        const batch = this.pendingNodes.splice(0, this.batchSize);
        batch.forEach(({ node, index }) => {
            const sprite = this.createNodeSprite(node, index, this.onHover!);
            this.nodeSprites.push(sprite);
            this.nodesContainer.addChild(sprite);
        });

        return this.pendingNodes.length > 0;
    }

    createNodeSprite(node: NodeData, index: number, onHover: (id: string | number | null) => void): NodeSprite {
        const container = new PIXI.Container() as NodeSprite;
        container.x = node.x;
        container.y = node.y;
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Start invisible/small for entrance animation
        container.scale.set(0);

        container.nodeData = node;
        container.nodeIndex = index;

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
        glowDot.fill({ color: (COLORS as Record<string, number>)[node.type], alpha: 0.6 });
        glowDot.circle(0, 0, 12);
        glowDot.fill({ color: (COLORS as Record<string, number>)[node.type], alpha: 0.9 });
        glowDot.label = 'glowDot';
        glowDot.visible = false;
        container.addChild(glowDot);

        // Level 3: Badge
        const badge = new PIXI.Container();
        const badgeGfx = new PIXI.Graphics();
        const badgeRadius = 24;
        const badgeColor = (COLORS as Record<string, number>)[node.type];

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

    animateHover(container: NodeSprite, isHovered: boolean) {
        // Don't animate hidden/hiding nodes
        if (container.isHiding) return;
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

    syncSprites(nodes: NodeData[], groupSystem?: GroupSystem) {
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const screen = this.app.screen;
        const { enabled, nodeDepthEnabled } = this.parallaxSystem.config;

        nodes.forEach((node, i) => {
            if (this.nodeSprites[i]) {
                const sprite = this.nodeSprites[i];

                if (node.zDepth === undefined) {
                    node.zDepth = this.calculateNodeZDepth(node);
                }

                let parallaxX = 0, parallaxY = 0, parallaxScale = 1;

                if (enabled && nodeDepthEnabled) {
                    let zDepth = node.zDepth;
                    if (node.groupId && groupSystem) {
                        const group = groupSystem.computedGroups.get(node.groupId);
                        if (group && group.zDepth !== undefined) zDepth = group.zDepth;
                    }

                    const offset = this.parallaxSystem.getWorldOffset(node.x, node.y, zDepth, transform, screen);
                    parallaxX = offset.x;
                    parallaxY = offset.y;
                    parallaxScale = this.parallaxSystem.getScale(node.zDepth, 2);
                }

                sprite.x = node.x + parallaxX;
                sprite.y = node.y + parallaxY;
                
                // Apply parallax scale to all child elements for depth effect at all levels
                const heatDot = sprite.getChildByLabel('heatDot');
                const glowDot = sprite.getChildByLabel('glowDot');
                const badge = sprite.getChildByLabel('badge');
                const miniCard = sprite.getChildByLabel('miniCard');
                const fullCard = sprite.getChildByLabel('fullCard');

                // Apply scale to individual elements for depth effect at all levels
                if (heatDot) heatDot.scale.set(parallaxScale);
                if (glowDot) glowDot.scale.set(parallaxScale);
                if (badge) badge.scale.set(parallaxScale);
                if (miniCard) miniCard.scale.set(this.cardScale.mini * parallaxScale);
                if (fullCard) fullCard.scale.set(this.cardScale.full * parallaxScale);
            }
        });
    }

    updateVisibility(nodes: NodeData[]) {
        nodes.forEach((node, i) => {
            const sprite = this.nodeSprites[i];
            if (!sprite) return;

            const shouldBeVisible = !node._isHidden;

            if (shouldBeVisible) {
                if (!sprite.visible || sprite.isHiding) {
                    sprite.visible = true;
                    sprite.isHiding = false;
                    sprite.eventMode = 'static';
                    gsap.to(sprite.scale, { x: 1, y: 1, duration: 0.4, ease: "back.out(1.7)", overwrite: 'auto' });
                }
            } else {
                if (sprite.visible && !sprite.isHiding) {
                    sprite.isHiding = true;
                    sprite.eventMode = 'none'; // Disable interactions immediately
                    gsap.to(sprite.scale, {
                        x: 0, y: 0,
                        duration: 0.3,
                        ease: "power2.in",
                        overwrite: 'auto',
                        onComplete: () => { if (sprite.isHiding) sprite.visible = false; }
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

    updateSelectionState(selectedId: string | number | null, hoveredId: string | number | null, nodes: NodeData[], edges: EdgeData[]) {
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
                        if (targetNode._isHidden) return;

                        const guide = this.getGuideFromPool();
                        guide.targetIndex = targetIndex;
                        guide.targetId = targetNode.id;
                        guide.sourceIndex = index;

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
        this.drawEdges(data, cameraSystem, groupSystem); // Pass group system for parallax consistency
        this.syncGuides(data.nodes, groupSystem); // Pass group system for parallax consistency
        this.syncSprites(data.nodes, groupSystem); // Apply parallax effect with group system
        this.updateDetailLevel(cameraSystem);
    }

    resetNodeVisuals() {
        this.nodeSprites.forEach(sprite => {
            if (!sprite.visible || sprite.isHiding) return;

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

        // Cache camera transform for parallax calculations
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        const currentIds = new Set<string>();

        // 1. Sync Computed Groups -> Visuals (Enter & Update)
        groupSystem.computedGroups.forEach(group => {
            if (group.nodes.length === 0) return;
            currentIds.add(group.id);

            // Calculate and store z-depth if not already set
            if (group.zDepth === undefined) {
                group.zDepth = groupSystem.calculateGroupZDepth(group);
            }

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
            visual._color = group.color;
            visual._label = group.label;
            visual._count = group.nodes.length;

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

        // 3. Draw Active Visuals with Parallax
        this.groupVisuals.forEach((visual, id) => {
            if (visual.scale < 0.01) return;

            const group = groupSystem.computedGroups.get(id);
            if (!group) return;

            const color = visual._color || COLORS.project;
            const labelText = visual._label || id;
            const count = visual._count || 0;

            // Calculate parallax offset for group
            let parallaxX = 0;
            let parallaxY = 0;
            let parallaxScale = 1;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.groupDepthEnabled) {
                const zDepth = group.zDepth || 0.5;
                const screenX = visual.x * scale + transform.x;
                const screenY = visual.y * scale + transform.y;
                const distX = (screenX - centerX) / centerX;
                const distY = (screenY - centerY) / centerY;
                
                // Parallax offset (groups move differently based on depth)
                const offset = this.parallaxSystem.getOffset(distX, distY, zDepth);
                parallaxX = offset.x;
                parallaxY = offset.y;
                
                // Parallax scale (closer groups appear larger) - LIMITED to prevent overlapping
                // Use smaller multiplier (1 instead of 4) to keep groups from overlapping
                // Clamp to minimum 0.5 to prevent negative scale (mirroring effect)
                parallaxScale = this.parallaxSystem.getScale(zDepth, 1);
            }

            const r = visual.radius * visual.scale * parallaxScale;
            const alphaScale = visual.scale;

            const alpha = (zoomLevel.detail >= 4 ? 0.03 : 0.08) * alphaScale;
            const borderAlpha = (zoomLevel.detail >= 4 ? 0.08 : 0.2) * alphaScale;

            // Apply parallax offset to group position
            const groupX = visual.x + parallaxX;
            const groupY = visual.y + parallaxY;

            this.groupsGraphics.beginPath();
            this.groupsGraphics.circle(groupX, groupY, r);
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
            // Apply parallax offset to label position
            label.x = groupX;
            label.y = groupY - r - 20;
            label.text = `${labelText.toUpperCase()}\n${count}`;
            label.alpha = (zoomLevel.detail === 5 ? 0.15 : 0.9) * alphaScale;
        });
    }

    private drawEdges(data: GraphData, cameraSystem: CameraSystem, groupSystem?: GroupSystem) {
        this.edgesGraphics.clear();
        this.focusedEdgesGraphics.clear();
        const level = cameraSystem.getCurrentZoomLevelDef();
        const isFocusMode = this.selectedNodeSprite !== null;

        // Cache camera transform for performance
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        data.edges.forEach(edge => {
            const source = data.nodes[edge.source];
            const target = data.nodes[edge.target];

            if (source._isHidden || target._isHidden) return;

            const isHighlighted =
                (this.selectedNodeSprite && (this.selectedNodeSprite.nodeIndex === edge.source || this.selectedNodeSprite.nodeIndex === edge.target)) ||
                (this.hoveredNodeSprite && (this.hoveredNodeSprite.nodeIndex === edge.source || this.hoveredNodeSprite.nodeIndex === edge.target));

            const targetGraphics = (isHighlighted && isFocusMode) ? this.focusedEdgesGraphics : this.edgesGraphics;

            // Optimized parallax offset calculation (inline for performance)
            let sourceX = source.x;
            let sourceY = source.y;
            let targetX = target.x;
            let targetY = target.y;
            let avgZDepth = 0.5;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.edgeDepthEnabled) {
                // Use group's z-depth for parallax offset if node belongs to a group
                // This ensures edges stay consistent with group parallax
                let sourceZ = source.zDepth ?? this.calculateNodeZDepth(source);
                let targetZ = target.zDepth ?? this.calculateNodeZDepth(target);
                
                if (source.groupId && groupSystem) {
                    const sourceGroup = groupSystem.computedGroups.get(source.groupId);
                    if (sourceGroup && sourceGroup.zDepth !== undefined) {
                        sourceZ = sourceGroup.zDepth;
                    }
                }
                
                if (target.groupId && groupSystem) {
                    const targetGroup = groupSystem.computedGroups.get(target.groupId);
                    if (targetGroup && targetGroup.zDepth !== undefined) {
                        targetZ = targetGroup.zDepth;
                    }
                }
                
                const sourceScreenX = source.x * scale + transform.x;
                const sourceScreenY = source.y * scale + transform.y;
                const targetScreenX = target.x * scale + transform.x;
                const targetScreenY = target.y * scale + transform.y;
                
                const sourceDistX = (sourceScreenX - centerX) / centerX;
                const sourceDistY = (sourceScreenY - centerY) / centerY;
                const targetDistX = (targetScreenX - centerX) / centerX;
                const targetDistY = (targetScreenY - centerY) / centerY;
                
                const sourceOffset = this.parallaxSystem.getOffset(sourceDistX, sourceDistY, sourceZ);
                const targetOffset = this.parallaxSystem.getOffset(targetDistX, targetDistY, targetZ);

                sourceX = source.x + sourceOffset.x;
                sourceY = source.y + sourceOffset.y;
                targetX = target.x + targetOffset.x;
                targetY = target.y + targetOffset.y;

                // Calculate average z-depth for edge styling
                avgZDepth = (sourceZ + targetZ) / 2;
            }

            // Adjust alpha and width based on z-depth (closer = more visible)
            const depthAlpha = 0.5 + avgZDepth * 0.5;
            const depthWidth = 1 + avgZDepth * 0.5;

            const alpha = isHighlighted ? 0.8 * depthAlpha : (level.detail <= 2 ? 0.15 * depthAlpha : 0.3 * depthAlpha);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 * depthWidth : depthWidth;

            targetGraphics.moveTo(sourceX, sourceY);
            targetGraphics.lineTo(targetX, targetY);
            targetGraphics.stroke({ color, width, alpha });
        });
    }

    private syncGuides(nodes: NodeData[], groupSystem?: GroupSystem) {
        if (this.activeGuides.length === 0) return;

        const offsetDist = 90; // Increased distance from center

        // Cache camera transform for performance
        const cameraSystem = this.lastCameraSystem!;
        const transform = cameraSystem.getWorldTransform();
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;
        const scale = transform.scale;

        this.activeGuides.forEach(guide => {
            const source = nodes[guide.sourceIndex!];
            const target = nodes[guide.targetIndex!];

            if (!source || !target) return;

            const angle = Math.atan2(target.y - source.y, target.x - source.x);

            // Calculate parallax offset for source node (guides should stick to the edge line)
            let sourceX = source.x;
            let sourceY = source.y;

            if (this.parallaxSystem.config.enabled && this.parallaxSystem.config.edgeDepthEnabled) {
                // Use group's z-depth for parallax offset if node belongs to a group
                let sourceZ = source.zDepth ?? this.calculateNodeZDepth(source);
                
                if (source.groupId && groupSystem) {
                    const sourceGroup = groupSystem.computedGroups.get(source.groupId);
                    if (sourceGroup && sourceGroup.zDepth !== undefined) {
                        sourceZ = sourceGroup.zDepth;
                    }
                }
                
                const sourceScreenX = source.x * scale + transform.x;
                const sourceScreenY = source.y * scale + transform.y;
                
                const sourceDistX = (sourceScreenX - centerX) / centerX;
                const sourceDistY = (sourceScreenY - centerY) / centerY;
                
                const sourceOffset = this.parallaxSystem.getOffset(sourceDistX, sourceDistY, sourceZ);

                sourceX = source.x + sourceOffset.x;
                sourceY = source.y + sourceOffset.y;
            }

            guide.x = sourceX + Math.cos(angle) * offsetDist;
            guide.y = sourceY + Math.sin(angle) * offsetDist;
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

    /**
     * Perform a hit test against all nodes, accounting for current camera and parallax
     */
    public hitTest(x: number, y: number, nodes: NodeData[], cameraSystem: CameraSystem): string | number | null {
        const t = cameraSystem.getWorldTransform();
        const wx = (x - t.x) / t.scale;
        const wy = (y - t.y) / t.scale;

        const level = cameraSystem.getCurrentZoomLevelDef();
        const detail = level.detail;
        const hitPadding = NODE_HIT_RADII.PADDING;

        for (let i = nodes.length - 1; i >= 0; i--) {
            const node = nodes[i];
            if (node._isHidden) continue;

            // Calculate parallax offset for hit testing
            const parallaxOffset = this.calculateParallaxOffset(node, cameraSystem);
            const nodeX = node.x + parallaxOffset.x;
            const nodeY = node.y + parallaxOffset.y;

            const dx = wx - nodeX;
            const dy = wy - nodeY;

            if (detail <= 3) {
                const baseRadius = detail === 1 ? NODE_HIT_RADII.HEAT : (detail === 2 ? NODE_HIT_RADII.DOTS : NODE_HIT_RADII.BADGES);
                const radius = baseRadius + hitPadding;
                if (dx * dx + dy * dy <= radius * radius) return node.id;
            } else {
                const dim = detail === 4 ? CARD_DIMENSIONS.MINI : CARD_DIMENSIONS.FULL;
                const s = detail === 4 ? this.cardScale.mini : this.cardScale.full;
                const hw = (dim.w * s) / 2 + hitPadding;
                const hh = (dim.h * s) / 2 + hitPadding;
                if (dx >= -hw && dx <= hw && dy >= -hh && dy <= hh) return node.id;
            }
        }
        return null;
    }
}
```
