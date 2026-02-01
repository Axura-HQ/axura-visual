import { COLORS } from './constants';
import { NodeData } from '../types';

export function getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
        project: '◆',
        task: '▣',
        person: '●',
        milestone: '★',
        blocker: '⚠'
    };
    return icons[type] || '●';
}

export function truncate(str: string, len: number): string {
    return str.length > len ? str.slice(0, len) + '…' : str;
}

export function lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}

export function getHashColor(str: string, colors: number[] = [COLORS.project, COLORS.task, COLORS.person, COLORS.milestone, COLORS.blocker]): number {
    let hash = 0;
    for (let j = 0; j < str.length; j++) hash = str.charCodeAt(j) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

// Monotone Chain Convex Hull Algorithm
export function getConvexHull(points: {x: number, y: number}[]): {x: number, y: number}[] {
    points.sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);

    const cross = (o: {x: number, y: number}, a: {x: number, y: number}, b: {x: number, y: number}) => {
        return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    };

    const lower: {x: number, y: number}[] = [];
    for (const p of points) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper: {x: number, y: number}[] = [];
    for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }

    upper.pop();
    lower.pop();
    return lower.concat(upper);
}

export function getColorHex(type: string): number {
    return (COLORS as Record<string, number>)[type] || COLORS.task;
}

export function getColorString(type: string): string {
    const hex = getColorHex(type);
    return `#${hex.toString(16).padStart(6, '0')}`;
}

export function searchNodes(nodes: NodeData[], query: string): NodeData[] {
    if (!query || query.length < 2) return [];
    
    const lowerQuery = query.toLowerCase();
    
    return nodes
        .filter(n => {
            const nameMatch = n.name.toLowerCase().includes(lowerQuery);
            const typeMatch = n.type.toLowerCase().includes(lowerQuery);
            return nameMatch || typeMatch;
        })
        .sort((a, b) => {
            // Prioritize Exact Matches or "Starts With"
            const aName = a.name.toLowerCase();
            const bName = b.name.toLowerCase();
            const aStarts = aName.startsWith(lowerQuery);
            const bStarts = bName.startsWith(lowerQuery);
            
            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return 0;
        })
        .slice(0, 8); // Max 8 results
}