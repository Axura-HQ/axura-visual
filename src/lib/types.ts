export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface GraphNode {
    id: number | string;
    x: number;
    y: number;
    type: NodeType;
    status: NodeStatus;
    name: string;
    priority: number;
    progress: number;
    assignees: number;
    heat: number;
    // Physics state
    vx?: number;
    vy?: number;
}

export interface GraphEdge {
    source: number; // Index in the nodes array
    target: number; // Index in the nodes array
    strength: number;
}

export interface GraphData {
    nodes: GraphNode[];
    edges: GraphEdge[];
}

export interface GraphOptions {
    onZoomChange?: (zoom: number, levelName: string) => void;
    onNodeSelect?: (node: GraphNode | null) => void;
    onNodeHover?: (node: GraphNode | null) => void;
}