import { forwardRef } from 'react';
import { NodeData } from '../types';
import { GraphCard } from './GraphCard';
import { MiniCard } from './MiniCard';
import { useGraphStore } from '../store/graphStore';

interface GraphOverlayProps {
    nodes: NodeData[];
    setNodeRef: (id: string | number, type: 'mini' | 'full', el: HTMLDivElement | null) => void;
}

export const GraphOverlay = forwardRef<HTMLDivElement, GraphOverlayProps>(({ nodes, setNodeRef }, ref) => {
    const { mini, full } = useGraphStore(state => state.cardScale);
    return (
        <div
            ref={ref}
            className="absolute top-0 left-0 w-full h-full pointer-events-none origin-top-left will-change-transform opacity-0 transition-opacity duration-200"
        >
            <div id="mini-overlay" style={{ display: 'none' }}>
                {nodes.map(node => (
                    <MiniCard
                        key={`mini-${node.id}`}
                        node={node}
                        ref={(el) => setNodeRef(node.id, 'mini', el)}
                        style={{ transform: `translate(${node.x}px, ${node.y}px) scale(${mini})` }}
                    />
                ))}
            </div>
            
            <div id="full-overlay" style={{ display: 'none' }}>
                {nodes.map(node => (
                    <GraphCard
                        key={`full-${node.id}`}
                        node={node}
                        ref={(el) => setNodeRef(node.id, 'full', el)}
                        style={{ transform: `translate(${node.x}px, ${node.y}px) scale(${full})` }}
                    />
                ))}
            </div>
        </div>
    );
});
GraphOverlay.displayName = 'GraphOverlay';