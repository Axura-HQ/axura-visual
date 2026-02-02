import { ParallaxConfig } from '@axura/schema';
import { BaseSystem } from '../core/System';
import { SignalBus } from '../events/SignalBus';

const DEFAULT_CONFIG: ParallaxConfig = {
    enabled: true,
    strength: 3.5,
    scaleStrength: 2.5,
    nodeDepthEnabled: true,
    agentDepthEnabled: true,
    groupDepthEnabled: true,
    edgeDepthEnabled: true
};

export class ParallaxSystem extends BaseSystem {
    config: ParallaxConfig = { ...DEFAULT_CONFIG };

    constructor(bus: SignalBus) {
        super(bus);
    }

    /**
     * Centralized utility to calculate parallax offset from world coordinates.
     * Handles the World -> Screen -> NDC pipeline.
     */
    getWorldOffset(
        worldX: number,
        worldY: number,
        zDepth: number,
        cameraTransform: { x: number, y: number, scale: number },
        screen: { width: number, height: number }
    ): { x: number, y: number } {
        if (!this.config.enabled) return { x: 0, y: 0 };

        // World to Screen
        const sx = worldX * cameraTransform.scale + cameraTransform.x;
        const sy = worldY * cameraTransform.scale + cameraTransform.y;

        // Screen to NDC (-1 to 1)
        const distX = (sx - screen.width / 2) / (screen.width / 2);
        const distY = (sy - screen.height / 2) / (screen.height / 2);

        return this.getOffset(distX, distY, zDepth);
    }

    updateConfig(config: Partial<ParallaxConfig>) {
        this.config = { ...this.config, ...config };
    }

    /**
     * Standard parallax offset calculation
     * @param distX Normalized distance from center X (-1 to 1)
     * @param distY Normalized distance from center Y (-1 to 1)
     * @param zDepth Z-Depth (0 to 1)
     */
    getOffset(distX: number, distY: number, zDepth: number): { x: number, y: number } {
        if (!this.config.enabled) return { x: 0, y: 0 };
        // Base multiplier 100 matches the previous standard in systems
        const factor = zDepth * this.config.strength * 100;
        return {
            x: distX * factor,
            y: distY * factor
        };
    }

    /**
     * Standard parallax scale calculation
     * @param zDepth Z-Depth (0 to 1)
     * @param strengthMultiplier Optional multiplier for specific elements (default 4)
     */
    getScale(zDepth: number, strengthMultiplier: number = 4): number {
        if (!this.config.enabled) return 1;
        return Math.max(0.3, 1 + (zDepth - 0.5) * this.config.scaleStrength * strengthMultiplier);
    }
}