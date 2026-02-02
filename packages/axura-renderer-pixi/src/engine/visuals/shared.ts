import * as PIXI from 'pixi.js';

export const TEXT_STYLES = {
    BASE: { fontFamily: 'Inter, system-ui, sans-serif' },
    TAG: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fontWeight: 'bold' as const, letterSpacing: 1 },
    STATUS: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 8, fill: 0x6b7280 },
    NAME_FULL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '600' as const, fill: 0xffffff },
    NAME_MINI: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, fontWeight: '500' as const, fill: 0xffffff },
    LABEL: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0x6b7280 },
    VALUE: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 9, fill: 0xffffff, fontWeight: '500' as const },
    ICON: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 18 },
    TYPE_MONO: { fontFamily: 'SF Mono, monospace', fontSize: 9, letterSpacing: 1 }
};

export function createCardBg(w: number, h: number, r: number): PIXI.Graphics {
    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, r);
    bg.fill({ color: 0x0f1217, alpha: 1 });
    bg.stroke({ color: 0xffffff, alpha: 0.1, width: 1 });
    return bg;
}

export function createMaskedBar(w: number, h: number, r: number, color: number, isVertical: boolean): PIXI.Container {
    const container = new PIXI.Container();
    const bar = new PIXI.Graphics();
    
    if (isVertical) {
        bar.rect(0, 0, 4, h);
    } else {
        bar.rect(0, 0, w, 4);
    }
    bar.fill({ color });

    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, r);
    mask.fill(0xffffff);
    
    bar.mask = mask;
    container.addChild(mask);
    container.addChild(bar);
    
    return container;
}