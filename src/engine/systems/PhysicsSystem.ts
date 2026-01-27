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

                const g1 = String(n1[groupingField] || 'Unassigned');
                const g2 = String(n2[groupingField] || 'Unassigned');

                // Only apply edge forces within the same group
                if (g1 === g2) {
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

            if (isGroupingEnabled) {
                const groupKey = String(node[groupingField] || 'Unassigned');
                const group = groupSystem.computedGroups.get(groupKey);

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
                }
            } else {
                // Loose center drift if grouping off
                fx += -node.x * 0.001;
                fy += -node.y * 0.001;
            }

            const appliedFriction = isGroupingEnabled ? friction * 0.9 : friction;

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
            if (isGroupingEnabled) {
                const groupKey = String(node[groupingField] || 'Unassigned');
                const group = groupSystem.computedGroups.get(groupKey);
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
                        const vRadial = node.vx * nx + node.vy * ny;

                        if (vRadial > 0) {
                            node.vx -= vRadial * nx;
                            node.vy -= vRadial * ny;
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