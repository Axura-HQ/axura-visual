import { useEffect, useRef, useState } from 'react';
import { COLORS } from '../utils/constants';
import { useGraphStore } from '../store/graphStore';

export const useMinimap = (expanded: boolean) => {
    const data = useGraphStore(state => state.data);
    const engine = useGraphStore(state => state.engine);
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();
    
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const minimapDragStart = useRef({ x: 0, y: 0 });
    const positionStart = useRef({ x: 0, y: 0 });
    
    const transformRef = useRef<{
        scale: number;
        offsetX: number;
        offsetY: number;
        bounds: { minX: number; minY: number; maxX: number; maxY: number };
    }>({ scale: 1, offsetX: 0, offsetY: 0, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } });
    
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const width = expanded ? 300 : 200;
        const height = expanded ? 200 : 150;
        
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        if (data.nodes.length > 0) {
            data.nodes.forEach(node => {
                minX = Math.min(minX, node.x);
                minY = Math.min(minY, node.y);
                maxX = Math.max(maxX, node.x);
                maxY = Math.max(maxY, node.y);
            });
        } else {
            minX = -100; minY = -100; maxX = 100; maxY = 100;
        }
        
        const padding = 50;
        const contentWidth = maxX - minX + padding * 2;
        const contentHeight = maxY - minY + padding * 2;
        const margin = 20;
        const scale = Math.min((width - margin * 2) / contentWidth, (height - margin * 2) / contentHeight);
        
        const offsetX = (width - contentWidth * scale) / 2 - minX * scale + padding * scale;
        const offsetY = (height - contentHeight * scale) / 2 - minY * scale + padding * scale;
        
        transformRef.current = { scale, offsetX, offsetY, bounds: { minX, minY, maxX, maxY } };
        
        const render = () => {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = 'rgba(10, 12, 15, 0.5)';
            ctx.fillRect(0, 0, width, height);
            
            data.nodes.forEach(node => {
                const cx = node.x * scale + offsetX;
                const cy = node.y * scale + offsetY;
                if (cx < -5 || cx > width + 5 || cy < -5 || cy > height + 5) return;
                
                const colorHex = COLORS[node.type as keyof typeof COLORS] as number;
                const colorString = `#${colorHex.toString(16).padStart(6, '0')}`;
                ctx.beginPath();
                ctx.arc(cx, cy, expanded ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = colorString;
                ctx.fill();
            });
            
            if (engine && engine.app.renderer) {
                const wt = engine.getWorldTransform();
                const vpX = (-wt.x / wt.scale) * scale + offsetX;
                const vpY = (-wt.y / wt.scale) * scale + offsetY;
                const vpW = (engine.app.screen.width / wt.scale) * scale;
                const vpH = (engine.app.screen.height / wt.scale) * scale;
                
                ctx.strokeStyle = '#38bdba';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(vpX, vpY, vpW, vpH);
                ctx.fillStyle = 'rgba(56, 189, 186, 0.1)';
                ctx.fillRect(vpX, vpY, vpW, vpH);
            }
            animationRef.current = requestAnimationFrame(render);
        };
        render();
        return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
    }, [data, engine, expanded]);

    // Handlers... (drag, pan) - condensed for brevity but functional
    const handleMinimapMouseDown = (e: React.MouseEvent) => {
        minimapDragStart.current = { x: e.clientX, y: e.clientY };
        positionStart.current = { ...position };
        const mm = (ev: MouseEvent) => {
            setPosition({
                x: positionStart.current.x + (ev.clientX - minimapDragStart.current.x),
                y: positionStart.current.y + (ev.clientY - minimapDragStart.current.y)
            });
        };
        const mu = () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
        window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };

    const handleCanvasMouseDown = (e: React.MouseEvent) => {
        if (!engine) return;
        const start = { x: e.clientX, y: e.clientY };
        const wStart = engine.getWorldTransform();
        const mm = (ev: MouseEvent) => {
            const dx = (ev.clientX - start.x) / transformRef.current.scale;
            const dy = (ev.clientY - start.y) / transformRef.current.scale;
            engine.worldContainer.x = wStart.x - dx * engine.currentZoom;
            engine.worldContainer.y = wStart.y - dy * engine.currentZoom;
        };
        const mu = (ev: MouseEvent) => {
            window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
            if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) {
                const rect = canvasRef.current!.getBoundingClientRect();
                const wx = (ev.clientX - rect.left - transformRef.current.offsetX) / transformRef.current.scale;
                const wy = (ev.clientY - rect.top - transformRef.current.offsetY) / transformRef.current.scale;
                engine.panTo(wx, wy);
            }
        };
        window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    };

    return { canvasRef, position, handleMinimapMouseDown, handleCanvasMouseDown };
};