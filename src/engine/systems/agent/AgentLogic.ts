import { AgentData } from '../../../types/agent';
import { NodeData } from '../../../types';

export interface AgentLogicConfig {
    humanRatio: number;
    orbitSpeedBase: number;
    floatSpeedBase: number;
    speedMultiplier: number;
    orbitRadiusMultiplier: number;
    worldBounds: { width: number; height: number };
    nodeAvoidanceRadius: number;
    avoidanceStrength: number;
    entranceDuration: number;
    exitDuration: number;
    edgeMargin: number;
    beamApproachDistance: number;
    beamApproachDuration: number;
    hoverDistance: number;
    hoverOrbitSpeed: number;
    trailLength: number;
    warpTrailLength: number; // Longer trails for entrance/exit comet effect
    beamEnabled: boolean;
    beamIntensity: number;
    beamPulseSpeed: number;
}

export class AgentLogic {
    constructor(private config: AgentLogicConfig) {}

    updateConfig(config: AgentLogicConfig) {
        this.config = config;
    }

    getEdgePosition(edge: 'top' | 'bottom' | 'left' | 'right'): { x: number; y: number } {
        const margin = this.config.edgeMargin;
        const spread = this.config.worldBounds.width * 0.8;
        const offset = (Math.random() - 0.5) * spread;
        
        switch (edge) {
            case 'top': return { x: offset, y: -this.config.worldBounds.height / 2 - margin };
            case 'bottom': return { x: offset, y: this.config.worldBounds.height / 2 + margin };
            case 'left': return { x: -this.config.worldBounds.width / 2 - margin, y: offset };
            case 'right': return { x: this.config.worldBounds.width / 2 + margin, y: offset };
        }
    }

    update(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        // Entrance
        if (agent.isEntering) {
            this.handleEntrance(agent, delta);
            return;
        }

        // Exit
        if (agent.isExiting) {
            this.handleExit(agent, delta);
            return;
        }

        // Approach
        if (agent.isApproaching && agent.targetNodeId) {
            this.handleApproach(agent, delta, nodes);
            return;
        }

        // Hover & Beam
        if (agent.isBeaming && agent.targetNodeId && !agent.isApproaching) {
            this.handleHover(agent, delta, time, nodes);
            return;
        }

        // Idle near last target (after beaming ends but no new target assigned)
        if (agent.lastTargetNodeId && !agent.targetNodeId) {
            this.handleIdle(agent, delta, time, nodes);
            return;
        }

        // Standard Orbit
        this.handleOrbit(agent, delta, time, nodes);
    }

    private handleEntrance(agent: AgentData, delta: number) {
        agent.entranceProgress += delta * 16.67;
        const progress = Math.min(1, agent.entranceProgress / this.config.entranceDuration);

        // Easing for more fluid movement - ease out cubic
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * agent.orbitRadius;
        const targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * agent.orbitRadius * 0.6;

        const edgePos = (agent as any).entranceEdgePosition || { x: agent.x, y: agent.y };

        // Add some curve to the entrance path for more fleet-like movement
        const midOffsetX = Math.sin(progress * Math.PI) * 50 * Math.cos(agent.orbitAngle);
        const midOffsetY = Math.sin(progress * Math.PI) * 30 * Math.sin(agent.orbitAngle);

        const dx = targetX - edgePos.x;
        const dy = targetY - edgePos.y;

        agent.x = edgePos.x + dx * easedProgress + midOffsetX;
        agent.y = edgePos.y + dy * easedProgress + midOffsetY;

        // Fleet formation rotation - face movement direction
        const moveAngle = Math.atan2(dy, dx);
        agent.rotation = moveAngle + Math.PI / 2;

        // Add velocity for trail effect
        agent.vx = (dx / this.config.entranceDuration) * 16.67;
        agent.vy = (dy / this.config.entranceDuration) * 16.67;

        // Update trail for comet effect during entrance
        this.updateTrail(agent);

        if (progress >= 1) {
            agent.isEntering = false;
            (agent as any).entranceEdgePosition = null;
        }
    }

    private handleExit(agent: AgentData, delta: number) {
        agent.exitProgress += delta * 16.67;
        const progress = Math.min(1, agent.exitProgress / this.config.exitDuration);

        // Easing for more fluid movement - ease in cubic
        const easedProgress = progress * progress * progress;

        const edgePos = (agent as any).exitEdgePosition || this.getEdgePosition(agent.exitEdge);
        const startPos = (agent as any).exitStartPosition || { x: agent.x, y: agent.y };

        // Add some curve to the exit path for more fleet-like movement
        const midOffsetX = Math.sin(progress * Math.PI) * 40 * Math.cos(agent.orbitAngle + Math.PI);
        const midOffsetY = Math.sin(progress * Math.PI) * 25 * Math.sin(agent.orbitAngle + Math.PI);

        const dx = edgePos.x - startPos.x;
        const dy = edgePos.y - startPos.y;

        agent.x = startPos.x + dx * easedProgress + midOffsetX;
        agent.y = startPos.y + dy * easedProgress + midOffsetY;

        // Fleet formation rotation - face movement direction
        const moveAngle = Math.atan2(dy, dx);
        agent.rotation = moveAngle + Math.PI / 2;

        // Add velocity for trail effect
        agent.vx = (dx / this.config.exitDuration) * 16.67;
        agent.vy = (dy / this.config.exitDuration) * 16.67;

        // Update trail for comet effect during exit
        this.updateTrail(agent);

        if (progress >= 1) {
            agent.isExiting = false;
            agent.exitProgress = 0;
            agent.isEntering = true;
            agent.entranceProgress = 0;
            agent.entranceEdge = ['top', 'bottom', 'left', 'right'][Math.floor(Math.random() * 4)] as any;
            (agent as any).exitStartPosition = null;
            (agent as any).exitEdgePosition = null;
        }
    }

    private handleApproach(agent: AgentData, delta: number, nodes: NodeData[]) {
        const targetNode = nodes.find(n => n.id === agent.targetNodeId);
        if (!targetNode) return;

        agent.approachProgress += delta * 16.67;
        const progress = Math.min(1, agent.approachProgress / this.config.beamApproachDuration);
        const easedProgress = 1 - Math.pow(1 - progress, 3);

        const approachAngle = (parseInt(agent.id.split('-')[1]) || 0) * 0.8;
        const approachX = targetNode.x + Math.cos(approachAngle) * this.config.beamApproachDistance;
        const approachY = targetNode.y + Math.sin(approachAngle) * this.config.beamApproachDistance * 0.6;

        (agent as any).approachPosition = { x: approachX, y: approachY };

        // Initialize approach start position on first frame to prevent jump
        if (!(agent as any).approachStartPosition) {
            (agent as any).approachStartPosition = { x: agent.x, y: agent.y };
        }

        const startPos = (agent as any).approachStartPosition;

        agent.x = startPos.x + (approachX - startPos.x) * easedProgress;
        agent.y = startPos.y + (approachY - startPos.y) * easedProgress;

        // Clear trail during approach to prevent line artifacts from position jumps
        agent.trail = [];

        if (progress >= 0.7) agent.isBeaming = true;

        if (progress >= 1) {
            agent.isApproaching = false;
            (agent as any).hasReachedApproach = true;
            (agent as any).approachStartPosition = null;
        }
    }

    private handleHover(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        const targetNode = nodes.find(n => n.id === agent.targetNodeId);
        if (targetNode && this.config.beamEnabled) {
            const hoverAngle = time * this.config.hoverOrbitSpeed + (parseInt(agent.id.split('-')[1]) || 0);
            const hoverX = targetNode.x + Math.cos(hoverAngle) * this.config.hoverDistance;
            const hoverY = targetNode.y + Math.sin(hoverAngle) * this.config.hoverDistance * 0.6;
            
            const dx = hoverX - agent.x;
            const dy = hoverY - agent.y;
            agent.vx = dx * 0.05;
            agent.vy = dy * 0.05;
            
            agent.x += agent.vx * delta;
            agent.y += agent.vy * delta;
            
            const faceAngle = Math.atan2(targetNode.y - agent.y, targetNode.x - agent.x);
            agent.rotation = faceAngle;
            
            this.updateTrail(agent);
            
            agent.beamProgress = Math.min(1, agent.beamProgress + 0.02 * delta);
            agent.beamIntensity = Math.min(this.config.beamIntensity, agent.beamIntensity + 0.03 * delta);
            agent.beamPulsePhase += this.config.beamPulseSpeed * delta;
        }
    }

    private handleOrbit(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        agent.orbitAngle += agent.orbitSpeed * this.config.speedMultiplier * delta;
        
        const floatY = Math.sin(time * agent.floatSpeed * this.config.speedMultiplier + agent.floatOffset) * 15;
        const floatX = Math.cos(time * agent.floatSpeed * 0.7 * this.config.speedMultiplier + agent.floatOffset) * 8;
        
        const currentOrbitRadius = agent.orbitRadius * this.config.orbitRadiusMultiplier;
        let targetX = agent.orbitCenterX + Math.cos(agent.orbitAngle) * currentOrbitRadius + floatX;
        let targetY = agent.orbitCenterY + Math.sin(agent.orbitAngle) * currentOrbitRadius * 0.6 + floatY;
        
        const avoidance = this.calculateNodeAvoidance(agent, nodes);
        targetX += avoidance.x;
        targetY += avoidance.y;
        
        const dx = targetX - agent.x;
        const dy = targetY - agent.y;
        agent.vx = dx * 0.05;
        agent.vy = dy * 0.05;
        
        agent.x += agent.vx * delta;
        agent.y += agent.vy * delta;
        
        agent.rotation += agent.rotationSpeed * delta;
        agent.pulsePhase += 0.05 * delta;
        agent.energy = 0.7 + Math.sin(time * 0.001 + agent.pulsePhase) * 0.2;

        this.updateTrail(agent);
        this.fadeBeam(agent, delta);
    }

    private handleIdle(agent: AgentData, delta: number, time: number, nodes: NodeData[]) {
        const lastTargetNode = nodes.find(n => n.id === agent.lastTargetNodeId);

        if (lastTargetNode) {
            // Orbit around the last target node position
            const idleAngle = time * this.config.hoverOrbitSpeed * 0.5 + (parseInt(agent.id.split('-')[1]) || 0);
            const idleX = lastTargetNode.x + Math.cos(idleAngle) * this.config.hoverDistance * 1.5;
            const idleY = lastTargetNode.y + Math.sin(idleAngle) * this.config.hoverDistance * 0.9;

            const dx = idleX - agent.x;
            const dy = idleY - agent.y;
            agent.vx = dx * 0.03;
            agent.vy = dy * 0.03;

            agent.x += agent.vx * delta;
            agent.y += agent.vy * delta;

            agent.rotation += agent.rotationSpeed * delta;
            agent.pulsePhase += 0.05 * delta;
            agent.energy = 0.5 + Math.sin(time * 0.001 + agent.pulsePhase) * 0.15;

            this.updateTrail(agent);
            this.fadeBeam(agent, delta);
        } else {
            // Fallback to standard orbit if last target no longer exists
            this.handleOrbit(agent, delta, time, nodes);
        }
    }

    private updateTrail(agent: AgentData) {
        agent.trail.unshift({ x: agent.x, y: agent.y, alpha: 1 });

        // Use longer trail length during warp (entrance/exit) for comet effect
        const isWarping = agent.isEntering || agent.isExiting;
        const maxTrailLength = isWarping ? this.config.warpTrailLength : this.config.trailLength;

        while (agent.trail.length > maxTrailLength) {
            agent.trail.pop();
        }

        agent.trail.forEach((t, i) => {
            t.alpha = 1 - (i / agent.trail.length);
        });
    }

    private fadeBeam(agent: AgentData, delta: number) {
         agent.beamProgress = Math.max(0, agent.beamProgress - 0.05 * delta);
         agent.beamIntensity = Math.max(0, agent.beamIntensity - 0.05 * delta);
         if (agent.beamProgress <= 0) {
             agent.isBeaming = false;
         }
    }

    private calculateNodeAvoidance(agent: AgentData, nodes: NodeData[]): { x: number; y: number } {
        let avoidanceX = 0;
        let avoidanceY = 0;
        const radius = this.config.nodeAvoidanceRadius;
        
        for (const node of nodes) {
            const dx = agent.x - node.x;
            const dy = agent.y - node.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < radius && dist > 0) {
                const force = Math.pow(1 - dist / radius, 2) * this.config.avoidanceStrength * 250;
                avoidanceX += (dx / dist) * force;
                avoidanceY += (dy / dist) * force;
            }
        }
        return { x: avoidanceX, y: avoidanceY };
    }
}