import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { COLORS } from '../../utils/constants';
import { getTypeIcon, truncate } from '../../utils/helpers';

// Reuse styles to reduce memory overhead
const BASE_TEXT_STYLE = {
    fontFamily: 'Inter, system-ui, sans-serif',
};

const ICON_STYLE = { ...BASE_TEXT_STYLE, fontSize: 18 };
const NAME_STYLE = { ...BASE_TEXT_STYLE, fontSize: 12, fontWeight: '500' as const, fill: 0xffffff };
const TYPE_STYLE = { fontFamily: 'SF Mono, monospace', fontSize: 9, letterSpacing: 1 };

export function createPixiMiniCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    // Match MiniCard.tsx styling: w-[140px] -ml-[70px] -mt-[24px]
    const w = 140;
    const h = 48;
    c.pivot.set(w / 2, h / 2);
    
    const colorHex = (COLORS as any)[node.type];
    
    // Bg
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 8);
    bg.fill({ color: 0x0f1217, alpha: 0.9 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    c.addChild(bg);
    
    // Left Edge
    const edge = new PIXI.Graphics();
    edge.rect(0, 0, 4, h); // w-1
    edge.fill({ color: colorHex });
    // mask to round corners
    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, 8);
    mask.fill(0xffffff);
    edge.mask = mask;
    c.addChild(mask);
    c.addChild(edge);
    
    // Icon
    const icon = new PIXI.Text({
        text: getTypeIcon(node.type),
        style: { ...ICON_STYLE, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    icon.position.set(16, h/2 - 9); // pl-4 (16px) + gap
    c.addChild(icon);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 15),
        style: NAME_STYLE,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(38, 8);
    c.addChild(name);
    
    // Type Label
    const type = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TYPE_STYLE, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    type.position.set(38, 26);
    c.addChild(type);
    
    // Status Dot
    const dot = new PIXI.Graphics();
    dot.circle(w - 12, h/2, 3);
    dot.fill({ color: colorHex });
    c.addChild(dot);
    
    return c;
}