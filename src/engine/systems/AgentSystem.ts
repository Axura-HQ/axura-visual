import * as PIXI from 'pixi.js';
import { GraphData, Agent, AgentConfig, NodeData } from '../../types';
import { COLORS } from '../../utils/constants';

export class AgentSystem {
    container: PIXI.Container;
    graphics: PIXI.Graphics;
    beamGraphics: PIXI.Graphics;

    agents: Agent[] = [];
    private lastSpawnTime = 0;
    private poolIndex = 0; // Simple ID generator

    // Config
    config: AgentConfig;

    constructor(worldContainer: PIXI.Container, config: AgentConfig) {
        this.config = config;

        this.container = new PIXI.Container();
        this.container.label = 'agents-layer';

        // Separate graphics for beams (glowy) and bodies (crisp)
        this.beamGraphics = new PIXI.Graphics();
        this.beamGraphics.alpha = 0.8;

        this.graphics = new PIXI.Graphics();

        this.container.addChild(this.beamGraphics);
        this.container.addChild(this.graphics);

        worldContainer.addChild(this.container);
    }

    update(delta: number, now: number, data: GraphData) {
        if (!this.config.enabled) {
            this.container.visible = false;
            return;
        }
        this.container.visible = true;

        // 1. Spawning Logic
        if (this.agents.length < this.config.maxAgents && now - this.lastSpawnTime > this.config.spawnRate) {
            this.spawnAgent(data);
            this.lastSpawnTime = now;
        }

        // 2. Update Agents
        // We iterate backwards to allow removal
        for (let i = this.agents.length - 1; i >= 0; i--) {
            const agent = this.agents[i];
            const target = data.nodes.find(n => n.id === agent.targetId);
            const source = data.nodes.find(n => n.id === agent.sourceId);

            // Kill if target/source removed or hidden
            if (!target || !source || (target as any)._isHidden || (source as any)._isHidden) {
                this.agents.splice(i, 1);
                continue;
            }

            // Record history for trails
            if (agent.state === 'moving') {
                agent.history.push({ x: agent.x, y: agent.y });
                if (agent.history.length > 10) agent.history.shift();
            }

            if (agent.state === 'moving') {
                const dx = target.x - agent.x;
                const dy = target.y - agent.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const speed = 8 + (Math.random() * 2); // Fast movement

                if (dist < 60) {
                    // Arrived at engagement distance
                    agent.state = 'beaming';
                    agent.life = this.config.beamDuration;
                } else {
                    agent.x += (dx / dist) * speed;
                    agent.y += (dy / dist) * speed;
                }
            }
            else if (agent.state === 'beaming') {
                // Orbit or hover slightly
                agent.x += (Math.random() - 0.5) * 2;
                agent.y += (Math.random() - 0.5) * 2;

                agent.life--;

                if (agent.life <= 0) {
                    agent.state = 'fading';
                    agent.life = 20; // Frames to fade out
                }
            }
            else if (agent.state === 'fading') {
                agent.life--;
                if (agent.life <= 0) {
                    this.agents.splice(i, 1);
                }
            }
        }
    }

    render(data: GraphData) {
        if (!this.config.enabled) return;

        this.graphics.clear();
        this.beamGraphics.clear();

        this.agents.forEach(agent => {
            const alpha = agent.state === 'fading' ? agent.life / 20 : 1.0;
            const target = data.nodes.find(n => n.id === agent.targetId);

            // 1. Draw Trail
            if (agent.history.length > 1) {
                this.graphics.moveTo(agent.history[0].x, agent.history[0].y);
                for (let i = 1; i < agent.history.length; i++) {
                    const p = agent.history[i];
                    const tailAlpha = (i / agent.history.length) * 0.5 * alpha;
                    this.graphics.lineTo(p.x, p.y);
                    this.graphics.stroke({ width: 2, color: agent.color, alpha: tailAlpha, cap: 'round' });
                    this.graphics.beginPath();
                }
            }

            // 2. Draw Agent Body (Drone)
            this.graphics.beginPath();
            this.graphics.circle(agent.x, agent.y, 4);
            this.graphics.fill({ color: 0x0a0c0f, alpha: 1 * alpha }); // Dark center
            this.graphics.stroke({ color: agent.color, width: 2, alpha: 1 * alpha });

            // 3. Draw Beam (Laser)
            if (agent.state === 'beaming' && target) {
                // Main Beam
                this.beamGraphics.moveTo(agent.x, agent.y);
                this.beamGraphics.lineTo(target.x, target.y);
                this.beamGraphics.stroke({ color: agent.color, width: 2, alpha: 0.8 * alpha });

                // Glow Core
                this.beamGraphics.moveTo(agent.x, agent.y);
                this.beamGraphics.lineTo(target.x, target.y);
                this.beamGraphics.stroke({ color: 0xffffff, width: 1, alpha: 0.9 * alpha });

                // Impact Point (Spark)
                this.beamGraphics.circle(target.x, target.y, Math.random() * 5 + 2);
                this.beamGraphics.fill({ color: 0xffffff, alpha: 0.6 * alpha });
            }
        });
    }

    private spawnAgent(data: GraphData) {
        // Logic: Find a 'person' node to be the source
        let people = data.nodes.filter(n => n.type === 'person' && !(n as any)._isHidden);

        // Fallback if no people: use any visible node
        if (people.length === 0) people = data.nodes.filter(n => !(n as any)._isHidden);

        if (people.length === 0) return;

        const source = people[Math.floor(Math.random() * people.length)];

        // Find a target: Prefer tasks/projects in the same group
        let potentialTargets = data.nodes.filter(n =>
            n.id !== source.id &&
            (n.type === 'task' || n.type === 'project' || n.type === 'blocker') &&
            !(n as any)._isHidden
        );

        // Filter by group if possible to encourage "local" work
        const groupTargets = potentialTargets.filter(t => t.groupId === source.groupId);
        if (groupTargets.length > 0) {
            potentialTargets = groupTargets;
        }

        if (potentialTargets.length === 0) return;
        const target = potentialTargets[Math.floor(Math.random() * potentialTargets.length)];

        this.agents.push({
            id: `agent-${this.poolIndex++}`,
            x: source.x,
            y: source.y,
            sourceId: source.id,
            targetId: target.id,
            color: (COLORS as any)[target.type] || COLORS.text,
            state: 'moving',
            life: 100,
            history: []
        });
    }
}
