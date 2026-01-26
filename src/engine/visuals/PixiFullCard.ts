import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { COLORS } from '../../utils/constants';
import { truncate } from '../../utils/helpers';

const BASE_STYLE = { fontFamily: 'Inter, system-ui, sans-serif' };
const TAG_STYLE = { ...BASE_STYLE, fontSize: 9, fontWeight: 'bold' as const, letterSpacing: 1 };
const STATUS_STYLE = { ...BASE_STYLE, fontSize: 8, fill: 0x6b7280 };
const NAME_STYLE = { ...BASE_STYLE, fontSize: 12, fontWeight: '600' as const, fill: 0xffffff };
const LABEL_STYLE = { ...BASE_STYLE, fontSize: 9, fill: 0x6b7280 };
const VALUE_STYLE = { ...BASE_STYLE, fontSize: 9, fill: 0xffffff, fontWeight: '500' as const };

export function createPixiFullCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    // Match GraphCard.tsx: w-[200px] -ml-[100px] -mt-[50px]
    const w = 200;
    const h = 100;
    c.pivot.set(w/2, h/2);
    
    const colorHex = (COLORS as any)[node.type];
    
    // Bg
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 8);
    bg.fill({ color: 0x0f1217, alpha: 0.95 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    c.addChild(bg);
    
    // Top Bar
    const topBar = new PIXI.Graphics();
    topBar.rect(0, 0, w, 4);
    topBar.fill({ color: colorHex });
    // mask for top corners
    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, 8);
    mask.fill(0xffffff);
    topBar.mask = mask;
    c.addChild(mask);
    c.addChild(topBar);
    
    // Tag (Type)
    const tagBg = new PIXI.Graphics();
    tagBg.roundRect(12, 14, 50, 16, 4);
    tagBg.fill({ color: colorHex, alpha: 0.2 });
    c.addChild(tagBg);
    
    const tagText = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TAG_STYLE, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    tagText.anchor.set(0.5);
    tagText.position.set(12 + 25, 14 + 8);
    c.addChild(tagText);
    
    // Status
    const statusText = new PIXI.Text({
        text: node.status.toUpperCase(),
        style: STATUS_STYLE,
        resolution: window.devicePixelRatio * 2
    });
    statusText.anchor.set(1, 0.5);
    statusText.position.set(w - 24, 22);
    c.addChild(statusText);
    
    const statusDot = new PIXI.Graphics();
    statusDot.circle(w - 16, 22, 4);
    statusDot.fill({ color: colorHex });
    c.addChild(statusDot);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 25),
        style: NAME_STYLE,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(12, 40);
    c.addChild(name);
    
    // Stats Row
    // Assignees
    const l1 = new PIXI.Text({ text: 'Assignees:', style: LABEL_STYLE, resolution: window.devicePixelRatio * 2 });
    l1.position.set(12, 65);
    const v1 = new PIXI.Text({ text: String(node.assignees), style: VALUE_STYLE, resolution: window.devicePixelRatio * 2 });
    v1.position.set(l1.x + l1.width + 4, 65);
    c.addChild(l1); c.addChild(v1);
    
    // Priority
    const l2 = new PIXI.Text({ text: 'P', style: LABEL_STYLE, resolution: window.devicePixelRatio * 2 });
    l2.position.set(v1.x + v1.width + 12, 65);
    const v2 = new PIXI.Text({ text: String(node.priority), style: VALUE_STYLE, resolution: window.devicePixelRatio * 2 });
    v2.position.set(l2.x + l2.width + 2, 65);
    c.addChild(l2); c.addChild(v2);

    // Progress Text
    const v3 = new PIXI.Text({ text: `${node.progress}%`, style: VALUE_STYLE, resolution: window.devicePixelRatio * 2 });
    v3.anchor.set(1, 0);
    v3.position.set(w - 12, 65);
    c.addChild(v3);
    
    // Progress Bar
    const barBg = new PIXI.Graphics();
    barBg.roundRect(12, 85, w - 24, 4, 2);
    barBg.fill({ color: 0x374151, alpha: 0.5 });
    c.addChild(barBg);
    
    const barFill = new PIXI.Graphics();
    barFill.roundRect(12, 85, (w - 24) * (node.progress / 100), 4, 2);
    barFill.fill({ color: colorHex });
    c.addChild(barFill);

    return c;
}