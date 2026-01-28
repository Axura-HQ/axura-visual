import { GraphData, PhysicsConfig, GroupingField } from '../../types';
import { GroupSystem } from './GroupSystem';

export class PhysicsSystem {

    applyPhysics(
        data: GraphData,
        groupSystem: GroupSystem,
        config: PhysicsConfig,
        isGroupingEnabled: boolean,
        groupingField: GroupingField
    ) {
        const { gravity, friction, stiffness } = config;

        // 1. Apply Edge Springs (Intra-group only)
        if (isGroupingEnabled) {
            const springLength = 100;
            const springStrength = 0.005 * (stiffness || 1);

            for (const edge of data.edges) {
                const n1 = data.nodes[edge.source];
                const n2 = data.nodes[edge.target];
                if (!n1 || !n2) continue;
                if ((n1 as any)._isHidden || (n2 as any)._isHidden) continue;

                const v1 = n1[groupingField];
                const v2 = n2[groupingField];
                
                const isValid1 = v1 !== undefined && v1 !== null && v1 !== '' && String(v1) !== 'undefined';
                const isValid2 = v2 !== undefined && v2 !== null && v2 !== '' && String(v2) !== 'undefined';

                // Only apply edge forces within the same valid group
                if (isValid1 && isValid2 && String(v1) === String(v2)) {
                    const dx = n1.x - n2.x;
                    const dy = n1.y - n2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist === 0) continue;

                    const displacement = dist - springLength;
                    const force = displacement * springStrength;

                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;

                    n1.vx = (n1.vx || 0) - fx;
                    n1.vy = (n1.vy || 0) - fy;
                    n2.vx = (n2.vx || 0) + fx;
                    n2.vy = (n2.vy || 0) + fy;
                }
            }
        }

        // 2. Node Forces
        data.nodes.forEach(node => {
            const speedSq = (node.vx || 0) ** 2 + (node.vy || 0) ** 2;

            // Sleep check or Filter check
            if ((node as any).isSleeping || (node as any)._isHidden) return;

            // Aggressive sleep threshold
            if (speedSq < 0.002 && speedSq > 0) {
                (node as any).isSleeping = true;
                node.vx = 0;
                node.vy = 0;
                return;
            }

            let fx = 0;
            let fy = 0;

            let group = null;
            if (isGroupingEnabled) {
                const val = node[groupingField];
                if (val !== undefined && val !== null && val !== '' && String(val) !== 'undefined') {
                    group = groupSystem.computedGroups.get(String(val));
                }
            }

            if (group) {
                const dx = group.x - node.x;
                const dy = group.y - node.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Centripetal: Pull to group center
                const gForce = gravity * (config.groupingForce ?? 0.2);
                fx += dx * gForce;
                fy += dy * gForce;

                // Tangential: Orbital Rotation
                if (dist > 10) {
                    const orbitSpeed = 0.003 * (config.orbitSpeed ?? 1);
                    fx += -dy * orbitSpeed;
                    fy += dx * orbitSpeed;
                }
            } else {
                // Loose center drift if grouping off OR node is ungrouped
                fx += -node.x * 0.001;
                fy += -node.y * 0.001;

                // Repel from all groups if grouping is enabled to keep space clear
                if (isGroupingEnabled) {
                    for (const g of groupSystem.computedGroups.values()) {
                        if (!g.visible) continue;
                        const dx = node.x - g.x;
                        const dy = node.y - g.y;
                        const distSq = dx * dx + dy * dy;
                        const avoidR = g.radius + 150; // Soft buffer (Increased to prevent visual crowding)

                        if (distSq < avoidR * avoidR) {
                             const dist = Math.sqrt(distSq);
                             const force = (avoidR - dist) * 0.05; // Stronger repulsion force
                             const nx = dist > 0 ? dx / dist : 1;
                             const ny = dist > 0 ? dy / dist : 0;
                             fx += nx * force;
                             fy += ny * force;
                        }
                    }
                }
            }

            const appliedFriction = isGroupingEnabled ? friction * 0.96 : friction;

            node.vx = (node.vx || 0) * appliedFriction + fx;
            node.vy = (node.vy || 0) * appliedFriction + fy;

            // Speed Limit
            const speed = Math.hypot(node.vx, node.vy);
            const maxSpeed = 15;
            if (speed > maxSpeed) {
                node.vx = (node.vx / speed) * maxSpeed;
                node.vy = (node.vy / speed) * maxSpeed;
            }

            node.x += node.vx;
            node.y += node.vy;

            // Hard Group Boundary Constraint
            if (group) {
                const dx = node.x - group.x;
                const dy = node.y - group.y;
                const distSq = dx * dx + dy * dy;
                const limitRadius = group.radius;

                if (distSq > limitRadius * limitRadius) {
                    const angle = Math.atan2(dy, dx);
                    node.x = group.x + Math.cos(angle) * limitRadius;
                    node.y = group.y + Math.sin(angle) * limitRadius;

                    const nx = Math.cos(angle);
                    const ny = Math.sin(angle);
                    const nodeVX: number = node.vx || 0;
                    const nodeVY: number = node.vy || 0;
                    const vRadial: number = nodeVX * nx + nodeVY * ny;

                    if (vRadial > 0) {
                        node.vx = nodeVX - vRadial * nx;
                        node.vy = nodeVY - vRadial * ny;
                    }
                }
            } else if (isGroupingEnabled) {
                // Hard keep-out for ungrouped nodes
                 for (const g of groupSystem.computedGroups.values()) {
                    if (!g.visible) continue;
                    const dx = node.x - g.x;
                    const dy = node.y - g.y;
                    const distSq = dx * dx + dy * dy;
                    const limitR = g.radius + 60; // Hard buffer (Strict visual separation)

                    if (distSq < limitR * limitR) {
                        const dist = Math.sqrt(distSq);
                        const penetration = limitR - dist;
                        const nx = dist > 0 ? dx / dist : 1;
                        const ny = dist > 0 ? dy / dist : 0;
                        
                        node.x += nx * penetration;
                        node.y += ny * penetration;
                        
                        const nodeVX: number = node.vx || 0;
                        const nodeVY: number = node.vy || 0;
                        const vRadial: number = nodeVX * nx + nodeVY * ny;
                        if (vRadial < 0) {
                            node.vx = nodeVX - vRadial * nx;
                            node.vy = nodeVY - vRadial * ny;
                        }
                    }
                 }
            }
        });
    }

    resolveCollisions(data: GraphData, config: PhysicsConfig) {
        const r = config.collisionRadius;
        const nodes = data.nodes;
        const gridSize = r * 2;
        const iterations = 3;

        for (let iter = 0; iter < iterations; iter++) {
            const grid = new Map<string, number[]>();

            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if ((node as any).isSleeping || (node as any)._isHidden) continue;

                const key = `${Math.floor(node.x / gridSize)},${Math.floor(node.y / gridSize)}`;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key)!.push(i);
            }

            const repulsionForce = config.repulsion;

            for (let i = 0; i < nodes.length; i++) {
                const n1 = nodes[i];
                if ((n1 as any).isSleeping || (n1 as any)._isHidden) continue;

                const gx = Math.floor(n1.x / gridSize);
                const gy = Math.floor(n1.y / gridSize);

                for (let x = -1; x <= 1; x++) {
                    for (let y = -1; y <= 1; y++) {
                        const key = `${gx + x},${gy + y}`;
                        const cell = grid.get(key);
                        if (!cell) continue;

                        for (const j of cell) {
                            if (i === j) continue;
                            const n2 = nodes[j];

                            const dx = n1.x - n2.x;
                            const dy = n1.y - n2.y;
                            const distSq = dx * dx + dy * dy;
                            const minDist = r * 2;

                            if (distSq > 0 && distSq < minDist * minDist) {
                                const dist = Math.sqrt(distSq);
                                const overlap = minDist - dist;
                                const nx = dx / dist;
                                const ny = dy / dist;

                                const move = overlap * 0.5 * repulsionForce;
                                n1.x += nx * move;
                                n1.y += ny * move;
                                n2.x -= nx * move;
                                n2.y -= ny * move;

                                n1.vx = (n1.vx || 0) + nx * move * 0.1;
                                n1.vy = (n1.vy || 0) + ny * move * 0.1;
                            }
                        }
                    }
                }
            }
        }
    }
}