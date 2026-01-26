import * as PIXI from 'pixi.js';
import { COLORS, ZOOM_LEVELS } from './constants';
import { GraphData, GraphOptions } from './types';
import { lerpColor, getTypeIcon, truncate } from './utils';

export class GraphEngine {
    private app: PIXI.Application;
    private container: HTMLElement;
    private worldContainer: PIXI.Container;
    private edgesContainer: PIXI.Container;
    private nodesContainer: PIXI.Container;
    private edgesGraphics: PIXI.Graphics;
    
    private data: GraphData = { nodes: [], edges: [] };
    private nodeSprites: PIXI.Container[] = [];
    private options: GraphOptions;
    
    public currentZoom = 0.5;
    private targetZoom = 0.5;
    private isDragging = false;
    private dragStart = { x: 0, y: 0 };
    private worldStart = { x: 0, y: 0 };
    
    private hoveredNode: PIXI.Container | null = null;
    private selectedNode: PIXI.Container | null = null;

    constructor(container: HTMLElement, options: GraphOptions = {}) {
        this.container = container;
        this.options = options;
        
        this.app = new PIXI.Application();
        this.worldContainer = new PIXI.Container();
        this.edgesContainer = new PIXI.Container();
        this.nodesContainer = new PIXI.Container();
        this.edgesGraphics = new PIXI.Graphics();
    }

    async init() {
        await this.app.init({
            background: COLORS.bg,
            resizeTo: this.container,
            antialias: true,
            resolution: window.devicePixelRatio || 1,
            autoDensity: true
        });

        this.container.appendChild(this.app.canvas);

        this.worldContainer.addChild(this.edgesContainer);
        this.worldContainer.addChild(this.nodesContainer);
        this.app.stage.addChild(this.worldContainer);
        
        this.edgesContainer.addChild(this.edgesGraphics);

        // Center the world
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
        
        this.setupInteractions();
        this.startLoop();
        
        // Initial zoom set
        this.setZoom(0.5);
    }

    setData(data: GraphData) {
        this.data = data;
        this.renderNodes();
        this.drawEdges(); // Initial draw
    }

    private renderNodes() {
        // Clear existing nodes
        this.nodesContainer.removeChildren();
        this.nodeSprites = [];

        this.data.nodes.forEach((node, index) => {
            const container = new PIXI.Container();
            container.x = node.x;
            container.y = node.y;
            container.eventMode = 'static';
            container.cursor = 'pointer';
            
            // Store reference
            (container as any).nodeData = node;
            (container as any).nodeIndex = index;

            // --- Construct Visual Levels ---

            // Level 1: Heat dot
            const heatDot = new PIXI.Graphics();
            const heatColor = lerpColor(COLORS.heatLow, COLORS.heatHigh, node.heat);
            heatDot.circle(0, 0, 8);
            heatDot.fill({ color: heatColor, alpha: 0.8 });
            heatDot.label = 'heatDot';
            heatDot.name = 'heatDot';
            container.addChild(heatDot);

            // Level 2: Glow dot
            const glowDot = new PIXI.Graphics();
            glowDot.circle(0, 0, 16);
            glowDot.fill({ color: COLORS[node.type as keyof typeof COLORS], alpha: 0.6 });
            glowDot.circle(0, 0, 12);
            glowDot.fill({ color: COLORS[node.type as keyof typeof COLORS], alpha: 0.9 });
            glowDot.label = 'glowDot';
            glowDot.name = 'glowDot';
            glowDot.visible = false;
            container.addChild(glowDot);

            // Level 3: Badge
            const badge = new PIXI.Container();
            const badgeBg = new PIXI.Graphics();
            badgeBg.roundRect(-20, -20, 40, 40, 8);
            badgeBg.fill({ color: COLORS.bgLight });
            badgeBg.stroke({ color: COLORS[node.type as keyof typeof COLORS], width: 2 });
            badge.addChild(badgeBg);
            
            const badgeIcon = new PIXI.Text({
                text: getTypeIcon(node.type),
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 18,
                    fill: COLORS[node.type as keyof typeof COLORS]
                }
            });
            badgeIcon.anchor.set(0.5);
            badge.addChild(badgeIcon);
            badge.label = 'badge';
            badge.name = 'badge';
            badge.visible = false;
            container.addChild(badge);

            // Level 4: Mini Card
            const miniCard = new PIXI.Container();
            const miniCardBg = new PIXI.Graphics();
            miniCardBg.roundRect(-60, -30, 120, 60, 8);
            miniCardBg.fill({ color: COLORS.bgLight });
            miniCardBg.stroke({ color: COLORS[node.type as keyof typeof COLORS], width: 2 });
            miniCard.addChild(miniCardBg);

            const miniTitle = new PIXI.Text({
                text: truncate(node.name, 12),
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 11,
                    fill: COLORS.text,
                    fontWeight: '600'
                }
            });
            miniTitle.anchor.set(0.5, 0.5);
            miniTitle.y = -8;
            miniCard.addChild(miniTitle);

            const miniType = new PIXI.Text({
                text: node.type.toUpperCase(),
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 8,
                    fill: COLORS[node.type as keyof typeof COLORS],
                    letterSpacing: 1
                }
            });
            miniType.anchor.set(0.5, 0.5);
            miniType.y = 8;
            miniCard.addChild(miniType);
            
            miniCard.label = 'miniCard';
            miniCard.name = 'miniCard';
            miniCard.visible = false;
            container.addChild(miniCard);

            // Level 5: Full Card
            const fullCard = new PIXI.Container();
            const fullCardBg = new PIXI.Graphics();
            fullCardBg.roundRect(-90, -55, 180, 110, 10);
            fullCardBg.fill({ color: COLORS.bgLight });
            fullCardBg.stroke({ color: COLORS[node.type as keyof typeof COLORS], width: 2 });
            
            // Status indicator bar
            fullCardBg.roundRect(-90, -55, 180, 6, 3);
            fullCardBg.fill({ color: COLORS[node.type as keyof typeof COLORS] });
            fullCard.addChild(fullCardBg);

            const fullTitle = new PIXI.Text({
                text: node.name,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 13,
                    fill: COLORS.text,
                    fontWeight: '600'
                }
            });
            fullTitle.anchor.set(0.5, 0);
            fullTitle.y = -40;
            fullCard.addChild(fullTitle);

            const fullType = new PIXI.Text({
                text: `${node.type.toUpperCase()} • ${node.status.toUpperCase()}`,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 9,
                    fill: COLORS[node.type as keyof typeof COLORS],
                    letterSpacing: 1
                }
            });
            fullType.anchor.set(0.5, 0);
            fullType.y = -20;
            fullCard.addChild(fullType);

            // Progress bar
            const progressBg = new PIXI.Graphics();
            progressBg.roundRect(-70, 5, 140, 8, 4);
            progressBg.fill({ color: 0x1a1f26 });
            progressBg.roundRect(-70, 5, 140 * (node.progress / 100), 8, 4);
            progressBg.fill({ color: COLORS[node.type as keyof typeof COLORS], alpha: 0.7 });
            fullCard.addChild(progressBg);

            const progressText = new PIXI.Text({
                text: `${node.progress}% complete`,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 9,
                    fill: COLORS.textMuted
                }
            });
            progressText.anchor.set(0.5, 0);
            progressText.y = 20;
            fullCard.addChild(progressText);

            const metaText = new PIXI.Text({
                text: `P${node.priority} • ${node.assignees} assignee${node.assignees > 1 ? 's' : ''}`,
                style: {
                    fontFamily: 'SF Mono, monospace',
                    fontSize: 9,
                    fill: COLORS.textMuted
                }
            });
            metaText.anchor.set(0.5, 0);
            metaText.y = 35;
            fullCard.addChild(metaText);

            fullCard.label = 'fullCard';
            fullCard.name = 'fullCard';
            fullCard.visible = false;
            container.addChild(fullCard);

            // Selection ring
            const selectionRing = new PIXI.Graphics();
            selectionRing.circle(0, 0, 100);
            selectionRing.stroke({ color: COLORS.project, width: 3, alpha: 0.5 });
            selectionRing.label = 'selectionRing';
            selectionRing.name = 'selectionRing';
            selectionRing.visible = false;
            container.addChildAt(selectionRing, 0);

            // Interactions
            container.on('pointerover', () => {
                this.hoveredNode = container;
                this.options.onNodeHover?.(node);
            });
            
            container.on('pointerout', () => {
                if (this.hoveredNode === container) {
                    this.hoveredNode = null;
                    this.options.onNodeHover?.(null);
                }
            });
            
            container.on('pointertap', () => {
                if (this.selectedNode === container) {
                    this.selectedNode = null;
                    this.options.onNodeSelect?.(null);
                } else {
                    this.selectedNode = container;
                    this.options.onNodeSelect?.(node);
                    this.panTo(node.x, node.y);
                }
            });

            this.nodesContainer.addChild(container);
            this.nodeSprites.push(container);
        });
        
        this.updateDetailLevel();
    }

    private setupInteractions() {
        const canvas = this.app.canvas;
        
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.setZoom(this.currentZoom * delta, e.clientX, e.clientY);
        }, { passive: false });
        
        canvas.addEventListener('pointerdown', (e) => {
            this.isDragging = true;
            this.dragStart = { x: e.clientX, y: e.clientY };
            this.worldStart = { x: this.worldContainer.x, y: this.worldContainer.y };
            canvas.style.cursor = 'grabbing';
        });
        
        const onMove = (e: PointerEvent) => {
            if (this.isDragging) {
                this.worldContainer.x = this.worldStart.x + (e.clientX - this.dragStart.x);
                this.worldContainer.y = this.worldStart.y + (e.clientY - this.dragStart.y);
            }
        };
        
        const onUp = () => {
            this.isDragging = false;
            canvas.style.cursor = 'grab';
        };

        canvas.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);

        canvas.style.cursor = 'grab';
    }

    private getCurrentZoomLevel() {
        for (const [, level] of Object.entries(ZOOM_LEVELS)) {
            if (this.currentZoom >= level.min && this.currentZoom < level.max) {
                return level;
            }
        }
        return ZOOM_LEVELS.CARDS_FULL;
    }

    setZoom(zoom: number, centerX = this.app.screen.width / 2, centerY = this.app.screen.height / 2) {
        const oldZoom = this.currentZoom;
        this.targetZoom = Math.max(0.1, Math.min(5, zoom));
        
        const worldX = (centerX - this.worldContainer.x) / oldZoom;
        const worldY = (centerY - this.worldContainer.y) / oldZoom;
        
        this.currentZoom = this.targetZoom;
        this.worldContainer.scale.set(this.currentZoom);
        
        this.worldContainer.x = centerX - worldX * this.currentZoom;
        this.worldContainer.y = centerY - worldY * this.currentZoom;
        
        const level = this.getCurrentZoomLevel();
        this.options.onZoomChange?.(this.currentZoom, level.name);
        this.updateDetailLevel();
    }

    panTo(x: number, y: number) {
        const targetX = this.app.screen.width / 2 - x * this.currentZoom;
        const targetY = this.app.screen.height / 2 - y * this.currentZoom;
        
        const animate = () => {
            if (!this.app || !this.app.renderer) return;
            
            this.worldContainer.x += (targetX - this.worldContainer.x) * 0.1;
            this.worldContainer.y += (targetY - this.worldContainer.y) * 0.1;
            
            if (Math.abs(targetX - this.worldContainer.x) > 1 || Math.abs(targetY - this.worldContainer.y) > 1) {
                requestAnimationFrame(animate);
            }
        };
        animate();
    }

    resetZoom() {
        this.setZoom(0.5);
        this.worldContainer.x = this.app.screen.width / 2;
        this.worldContainer.y = this.app.screen.height / 2;
    }

    private updateDetailLevel() {
        const level = this.getCurrentZoomLevel();
        const detail = level.detail;
        
        this.nodeSprites.forEach(sprite => {
            const heatDot = sprite.getChildByName('heatDot')!;
            const glowDot = sprite.getChildByName('glowDot')!;
            const badge = sprite.getChildByName('badge')!;
            const miniCard = sprite.getChildByName('miniCard')!;
            const fullCard = sprite.getChildByName('fullCard')!;
            const selectionRing = sprite.getChildByName('selectionRing') as PIXI.Graphics;
            
            // Toggle visibility
            heatDot.visible = detail === 1;
            glowDot.visible = detail === 2;
            badge.visible = detail === 3;
            miniCard.visible = detail === 4;
            fullCard.visible = detail === 5;
            
            // Selection ring logic
            if (sprite === this.selectedNode || sprite === this.hoveredNode) {
                selectionRing.visible = true;
                const ringSize = detail <= 2 ? 25 : detail === 3 ? 35 : detail === 4 ? 75 : 110;
                selectionRing.clear();
                selectionRing.circle(0, 0, ringSize);
                selectionRing.stroke({ 
                    color: sprite === this.selectedNode ? COLORS.project : COLORS.textMuted, 
                    width: 2, 
                    alpha: 0.6 
                });
            } else {
                selectionRing.visible = false;
            }
        });
    }

    private drawEdges() {
        this.edgesGraphics.clear();
        const level = this.getCurrentZoomLevel();
        
        this.data.edges.forEach(edge => {
            const source = this.data.nodes[edge.source];
            const target = this.data.nodes[edge.target];
            
            const isHighlighted = 
                (this.selectedNode && ((this.selectedNode as any).nodeIndex === edge.source || (this.selectedNode as any).nodeIndex === edge.target)) ||
                (this.hoveredNode && ((this.hoveredNode as any).nodeIndex === edge.source || (this.hoveredNode as any).nodeIndex === edge.target));
            
            const alpha = isHighlighted ? 0.8 : (level.detail <= 2 ? 0.15 : 0.3);
            const color = isHighlighted ? COLORS.edgeActive : COLORS.edge;
            const width = isHighlighted ? 2 : 1;
            
            this.edgesGraphics.moveTo(source.x, source.y);
            this.edgesGraphics.lineTo(target.x, target.y);
            this.edgesGraphics.stroke({ color, width, alpha });
        });
    }

    private startLoop() {
        this.app.ticker.add(() => {
            this.applyPhysics();
            this.drawEdges();
            this.updateDetailLevel();
        });
    }

    private applyPhysics() {
        const time = Date.now() * 0.001;
        this.data.nodes.forEach((node, i) => {
            // Subtle floating animation
            const offset = i * 0.5;
            node.x += Math.sin(time + offset) * 0.02;
            node.y += Math.cos(time * 0.7 + offset) * 0.02;
            
            if (this.nodeSprites[i]) {
                this.nodeSprites[i].x = node.x;
                this.nodeSprites[i].y = node.y;
            }
        });
    }

    public destroy() {
        this.app.destroy({ removeView: true });
    }
}