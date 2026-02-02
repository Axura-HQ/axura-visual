import * as PIXI from 'pixi.js';
import { NEBULA_COLORS } from '../../utils/constants';
import { BackgroundConfig } from '../../types';

interface Layer {
    sprite: PIXI.TilingSprite;
    speed: number;
    scaleBase: number;
    alphaBase: number;
    mode: 'nebula' | 'stars' | 'dust';
}

export class BackgroundSystem {
    container: PIXI.Container;
    app: PIXI.Application;

    private layers: Layer[] = [];
    private generatedTextures: PIXI.Texture[] = [];

    // Config State
    private config: BackgroundConfig = {
        enabled: true,
        speed: 1.0,
        opacity: 1.0,
        nebulaDensity: 0.5
    };

    constructor(app: PIXI.Application) {
        this.app = app;
        this.container = new PIXI.Container();
        this.container.eventMode = 'none';
    }

    init(width: number, height: number) {
        this.createLayers(width, height);
    }

    resize(width: number, height: number) {
        this.layers.forEach(l => {
            l.sprite.width = width;
            l.sprite.height = height;
        });
    }

    updateConfig(config: BackgroundConfig) {
        this.config = config;
        this.container.visible = config.enabled;

        // Immediate visual updates
        this.layers.forEach(layer => {
            if (layer.mode === 'nebula') {
                // Density affects alpha of nebula layers mainly
                // We map density 0-1 to a multiplier for the base alpha
                const densityMult = 0.5 + (config.nebulaDensity * 1.0);
                layer.sprite.alpha = layer.alphaBase * config.opacity * densityMult;
            } else {
                layer.sprite.alpha = layer.alphaBase * config.opacity;
            }
        });
    }

    /**
     * Creates a soft radial gradient texture (a "puff") to be used as a stamp.
     */
    private createBrushTexture(radius: number, color: number): PIXI.Texture {
        const canvas = document.createElement('canvas');
        const size = radius * 2;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return PIXI.Texture.EMPTY;

        const cx = radius;
        const cy = radius;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);

        // Convert hex color to string
        const r = (color >> 16) & 0xFF;
        const g = (color >> 8) & 0xFF;
        const b = color & 0xFF;

        grad.addColorStop(0, `rgba(${r},${g},${b}, 1)`);
        grad.addColorStop(0.4, `rgba(${r},${g},${b}, 0.5)`);
        grad.addColorStop(1, `rgba(${r},${g},${b}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        return PIXI.Texture.from(canvas);
    }

    /**
     * Generates a seamless cloud texture by stamping soft brushes randomly.
     */
    private createCloudTexture(color: number, count: number, scaleRange: [number, number]): PIXI.Texture {
        const renderSize = 1024;
        // Create a brush for this cloud set
        const brushTex = this.createBrushTexture(128, color); // Base radius 128

        const tempContainer = new PIXI.Container();

        // We need to draw multiple times to handle wrapping manually for seamless tiling
        const wrapDraw = (x: number, y: number, scale: number, alpha: number) => {
            const sprite = new PIXI.Sprite(brushTex);
            sprite.anchor.set(0.5);
            sprite.x = x;
            sprite.y = y;
            sprite.scale.set(scale);
            sprite.alpha = alpha;
            sprite.blendMode = 'add'; // Additive blending for gas effect
            tempContainer.addChild(sprite);
        };

        for (let i = 0; i < count; i++) {
            const x = Math.random() * renderSize;
            const y = Math.random() * renderSize;
            const scale = scaleRange[0] + Math.random() * (scaleRange[1] - scaleRange[0]);
            const alpha = 0.05 + Math.random() * 0.1;

            // Draw center
            wrapDraw(x, y, scale, alpha);

            // Check wrapping
            const r = 128 * scale; // Approx visual radius
            if (x < r) wrapDraw(x + renderSize, y, scale, alpha);
            if (x > renderSize - r) wrapDraw(x - renderSize, y, scale, alpha);
            if (y < r) wrapDraw(x, y + renderSize, scale, alpha);
            if (y > renderSize - r) wrapDraw(x, y - renderSize, scale, alpha);

            // Corners
            if (x < r && y < r) wrapDraw(x + renderSize, y + renderSize, scale, alpha);
            if (x > renderSize - r && y > renderSize - r) wrapDraw(x - renderSize, y - renderSize, scale, alpha);
            if (x < r && y > renderSize - r) wrapDraw(x + renderSize, y - renderSize, scale, alpha);
            if (x > renderSize - r && y < r) wrapDraw(x - renderSize, y + renderSize, scale, alpha);
        }

        const texture = this.app.renderer.generateTexture({
            target: tempContainer,
            resolution: 0.5, // Lower resolution for soft blurry clouds is fine and performs better
            frame: new PIXI.Rectangle(0, 0, renderSize, renderSize)
        });

        // Cleanup
        brushTex.destroy(true);
        tempContainer.destroy({ children: true });

        this.generatedTextures.push(texture);
        return texture;
    }

    private createLayers(w: number, h: number) {
        // Background Fill
        const bg = new PIXI.Graphics();
        bg.rect(0, 0, w, h);
        bg.fill(NEBULA_COLORS.void);
        this.container.addChild(bg);

        this.app.renderer.on('resize', () => {
            bg.clear();
            bg.rect(0, 0, this.app.screen.width, this.app.screen.height);
            bg.fill(NEBULA_COLORS.void);
        });

        // 1. Deep Primary Nebula (Indigo/Blue)
        // Large, slow moving, forms the "body"
        this.addLayer(this.createCloudTexture(NEBULA_COLORS.nebulaPrimary, 40, [1.5, 3.0]), {
            speed: 0.05, scaleBase: 2.0, alphaBase: 0.5, mode: 'nebula'
        }, w, h);

        // 2. Secondary Highlights (Teal/Green)
        // Smaller details, slightly faster
        this.addLayer(this.createCloudTexture(NEBULA_COLORS.nebulaSecondary, 60, [1.0, 2.0]), {
            speed: 0.08, scaleBase: 1.5, alphaBase: 0.4, mode: 'nebula'
        }, w, h);

        // 3. Dust / Noise (Subtle grit)
        // Uses simple noise for texture
        const dustGfx = new PIXI.Graphics();
        dustGfx.rect(0, 0, 512, 512).fill({ alpha: 0 });
        for (let i = 0; i < 300; i++) {
            dustGfx.circle(Math.random() * 512, Math.random() * 512, Math.random()).fill({ color: 0xffffff, alpha: 0.1 });
        }
        const dustTex = this.app.renderer.generateTexture({ target: dustGfx });
        this.generatedTextures.push(dustTex);

        this.addLayer(dustTex, {
            speed: 0.15, scaleBase: 1.0, alphaBase: 0.3, mode: 'dust'
        }, w, h);

        // 4. Stars
        const starGfx = new PIXI.Graphics();
        starGfx.rect(0, 0, 1024, 1024).fill({ alpha: 0 });
        for (let i = 0; i < 150; i++) {
            const r = Math.random();
            const alpha = Math.random() * 0.8 + 0.2;
            starGfx.circle(Math.random() * 1024, Math.random() * 1024, r * 1.5).fill({ color: 0xffffff, alpha });
        }
        const starTex = this.app.renderer.generateTexture({ target: starGfx });
        this.generatedTextures.push(starTex);

        this.addLayer(starTex, {
            speed: 0.02, scaleBase: 1.0, alphaBase: 0.9, mode: 'stars'
        }, w, h);
    }

    private addLayer(texture: PIXI.Texture, config: Omit<Layer, 'sprite'>, w: number, h: number) {
        const sprite = new PIXI.TilingSprite({ texture, width: w, height: h });
        sprite.tileScale.set(config.scaleBase);

        if (config.mode === 'nebula') {
            sprite.blendMode = 'add'; // Additive blending for that glowing look
        }

        sprite.alpha = config.alphaBase; // Initial alpha
        this.container.addChild(sprite);
        this.layers.push({ ...config, sprite });
    }

    update(worldX: number, worldY: number, zoom: number) {
        if (!this.config.enabled) return;

        const globalSpeed = this.config.speed;

        this.layers.forEach(layer => {
            // Parallax movement
            const speed = layer.speed * globalSpeed;
            layer.sprite.tilePosition.x = -(worldX * speed);
            layer.sprite.tilePosition.y = -(worldY * speed);

            // Depth Zoom effect:
            // As we zoom in, the layers should scale up slightly to feel like we are moving "into" them.
            // But we limit it so it doesn't get too blurry.
            // Pivot around 0.5 zoom
            const depthFactor = (zoom - 0.5) * (layer.speed * 0.8);
            layer.sprite.tileScale.set(layer.scaleBase * (1 + depthFactor));

            // Dynamic Alpha based on zoom (fade out stars when zoomed in too much to focus on data)
            let targetAlpha = layer.alphaBase * this.config.opacity;

            if (layer.mode === 'nebula') {
                targetAlpha *= (0.5 + this.config.nebulaDensity);
            }

            // Fade out background layers when very deep to avoid visual noise behind cards
            if (zoom > 2.0) {
                targetAlpha *= Math.max(0.2, 1 - (zoom - 2.0) * 0.5);
            }

            layer.sprite.alpha = targetAlpha;
        });
    }

    destroy() {
        this.generatedTextures.forEach(t => t.destroy(true));
        this.container.destroy({ children: true });
    }
}
