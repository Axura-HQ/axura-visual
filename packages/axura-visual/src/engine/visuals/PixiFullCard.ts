import * as PIXI from 'pixi.js';
import { NodeData } from '../../types';
import { CARD_DIMENSIONS } from '../../utils/constants';
import { truncate, getColorHex } from '../../utils/helpers';
import { TEXT_STYLES, createCardBg, createMaskedBar } from './shared';

export function createPixiFullCard(node: NodeData): PIXI.Container {
    const c = new PIXI.Container();
    const { w, h, r } = CARD_DIMENSIONS.FULL;
    c.pivot.set(w/2, h/2);
    
    const colorHex = getColorHex(node.type);
    
    // Bg
    c.addChild(createCardBg(w, h, r));
    
    // Top Bar
    c.addChild(createMaskedBar(w, h, r, colorHex, false));
    
    // Tag (Type)
    const tagBg = new PIXI.Graphics();
    tagBg.roundRect(12, 14, 55, 16, 4);
    tagBg.fill({ color: colorHex, alpha: 0.2 });
    c.addChild(tagBg);
    
    const tagText = new PIXI.Text({
        text: node.type.toUpperCase(),
        style: { ...TEXT_STYLES.TAG, fill: colorHex },
        resolution: window.devicePixelRatio * 2
    });
    tagText.anchor.set(0.5);
    tagText.position.set(12 + 27.5, 14 + 8);
    c.addChild(tagText);
    
    // Status
    const statusText = new PIXI.Text({
        text: node.status.toUpperCase(),
        style: TEXT_STYLES.STATUS,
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
        text: truncate(node.name, 22),
        style: TEXT_STYLES.NAME_FULL,
        resolution: window.devicePixelRatio * 2
    });
    name.position.set(12, 40);
    c.addChild(name);
    
    // Stats Row
    // Assignees
    const l1 = new PIXI.Text({ text: 'Assignees:', style: TEXT_STYLES.LABEL, resolution: window.devicePixelRatio * 2 });
    l1.position.set(12, 65);
    const v1 = new PIXI.Text({ text: String(node.assignees), style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v1.position.set(l1.x + l1.width + 4, 65);
    c.addChild(l1); c.addChild(v1);
    
    // Priority
    const l2 = new PIXI.Text({ text: 'P', style: TEXT_STYLES.LABEL, resolution: window.devicePixelRatio * 2 });
    l2.position.set(v1.x + v1.width + 12, 65);
    const v2 = new PIXI.Text({ text: String(node.priority), style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
    v2.position.set(l2.x + l2.width + 2, 65);
    c.addChild(l2); c.addChild(v2);

    // Progress Text
    const v3 = new PIXI.Text({ text: `${node.progress}%`, style: TEXT_STYLES.VALUE, resolution: window.devicePixelRatio * 2 });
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