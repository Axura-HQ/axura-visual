import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { getTypeIcon, truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';

export function createPixiMiniCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    const { w, h, r } = CARD_DIMENSIONS.MINI;
    c.pivot.set(w / 2, h / 2);
    
    const colorHex = getColorHex(node.type);
    
    // Bg
    c.addChild(createCardBg(w, h, r));
    
    // Left Edge
    c.addChild(createMaskedBar(w, h, r, colorHex, true));
    
    // Icon
    const icon = new PIXI.Text({
        text: getTypeIcon(node.type),
        style: { ...TEXT_STYLES.ICON, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    icon.position.set(16, h/2 - 9); // pl-4 (16px) + gap
    c.addChild(icon);
    
    // Name
    const name = new PIXI.Text({
        text: truncate(node.name, 14),
        style: TEXT_STYLES.NAME_MINI,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(38, 8);
    c.addChild(name);
    
    // Type Label
    const type = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TEXT_STYLES.TYPE_MONO, fill: colorHex },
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