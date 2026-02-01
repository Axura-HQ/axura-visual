export type NodeType = 'project' | 'task' | 'person' | 'milestone' | 'blocker';
export type NodeStatus = 'active' | 'pending' | 'completed' | 'blocked';

export interface NodeData {
  id: number | string;
  x: number;
  y: number;
  zDepth?: number; // 3D depth for parallax effect (0-1, higher = closer to camera)
  vx?: number;
  vy?: number;
  type: NodeType;
  status: NodeStatus;
  name: string;
  priority: number;
  progress: number;
  assignees: number;
  heat: number;
  groupId?: string;
  _isHidden?: boolean;
  isSleeping?: boolean;
  [key: string]: string | number | boolean | object | null | undefined;
}

export interface EdgeData {
  source: number; // Index in nodes array
  target: number; // Index in nodes array
  strength: number;
}

export interface GroupStats {
  totalNodes: number;
  avgProgress: number;
  avgHeat: number;
}

export interface GroupData {
  id: string;
  name: string;
  color: number; // Hex color
  stats?: GroupStats;
  [key: string]: string | number | boolean | object | null | undefined;
}

export interface GraphData {
  nodes: NodeData[];
  edges: EdgeData[];
  groups: GroupData[];
}

export interface PhysicsConfig {
  gravity: number;
  friction: number;
  repulsion: number;
  stiffness: number;
  collisionRadius: number;
  groupingForce: number;
  groupDistance: number;
  orbitSpeed: number;
}

export type GroupingField = 'type' | 'status' | 'priority' | 'groupId';

export type RenderMode = 'react' | 'pixi';

export interface CardScaleConfig {
  mini: number;
  full: number;
}

export interface ZoomLevelDef {
  min: number;
  max: number;
  name: string;
  detail: number;
}

export interface BackgroundConfig {
  enabled: boolean;
  speed: number;
  opacity: number;
  nebulaDensity: number;
}

export interface ParallaxConfig {
  enabled: boolean;
  strength: number; // How much z-depth affects visual position (0-10)
  scaleStrength: number; // How much z-depth affects scale (0-10)
  nodeDepthEnabled: boolean; // Enable parallax for nodes
  agentDepthEnabled: boolean; // Enable parallax for agents
  groupDepthEnabled: boolean; // Enable parallax for groups
  edgeDepthEnabled: boolean; // Enable parallax for edges
}

export type LayerType = 'agents' | 'nodes' | 'edges' | 'groups';

export interface GraphLayer {
  type: LayerType;
  label: string;
  visible: boolean;
}

export interface CameraConfig {
  zoomSensitivity: number;
  panMomentum: boolean;
  panFriction: number;     // 0.0 to 1.0 (For drag flinging)
  panning: {
    enabled: boolean;
    mode: 'edge' | 'cursor'; // 'edge' = Classic RTS, 'cursor' = Joystick/Touchpad feel
    activeMode: 'always' | 'keyhold' | 'keytoggle'; // 'always' = always on, 'keyhold' = hold key to pan, 'keytoggle' = press to toggle
    activationKey: 'Control' | 'Shift' | 'Alt' | 'Space' | 'Meta';
    speed: number;        // Max speed
    zoneSize: number;     // Pixel distance for Edge mode
    deadzone: number;     // 0.0-1.0% radius for Cursor mode
    smoothing: number;    // 0.0-1.0, Lower = more momentum/slide
    // Granular speed control
    minSpeed: number;     // Minimum speed (for fine control at edge of deadzone)
    speedCurve: number;   // 1.0 = linear, 2.0+ = exponential curve for precision
    // Edge mode specific
    edgePower: number;    // Easing power for edge panning (1.0 = linear, 2.0+ = ease-in)
    // Cursor mode specific
    cursorResponse: 'linear' | 'exponential' | 'sigmoid'; // Response curve type
    // Invert directions
    invertX: boolean;
    invertY: boolean;
  };
}

export interface AgentConfig {
  enabled: boolean;
  count: number;

  // === MOVEMENT ===
  speed: number;
  acceleration: number;      // How quickly agents reach max speed
  deceleration: number;      // How quickly agents slow down
  turnSpeed: number;         // How quickly agents can change direction
  orbitSpeed: number;
  orbitRadius: number;
  orbitTilt: number;         // Orbit plane tilt (0-1)
  orbitVariation: number;    // Random variation in orbit radius

  // === VISUAL ===
  size: number;
  sizeVariation: number;     // Random size variation
  glowIntensity: number;     // Halo glow strength
  glowSize: number;          // Halo size multiplier
  trailLength: number;
  trailWidth: number;        // Trail thickness
  trailFade: number;         // How quickly trail fades (0-1)
  pulseSpeed: number;        // Pulsing animation speed

  // === COLLISION AVOIDANCE ===
  avoidanceRadius: number;
  avoidanceStrength: number;
  avoidanceSmoothing: number; // Smoothing factor for avoidance vectors
  separationWeight: number;   // How much agents avoid each other
  alignmentWeight: number;    // How much agents align with neighbors
  cohesionWeight: number;     // How much agents group together

  // === LASER BEAMING ===
  beamEnabled: boolean;
  beamIntensity: number;
  beamWidth: number;
  beamRange: number;
  beamPulseSpeed: number;     // Beam pulsing animation speed
  beamColorShift: number;     // Color variation in beam (0-1)
  approachSpeed: number;      // Speed when approaching target
  approachCurve: number;      // Curvature of approach path (0-1)
  hoverSpeed: number;         // Speed when hovering around target
  hoverRadius: number;        // Hover orbit radius
  hoverJitter: number;        // Random movement when hovering

  // === ENTRANCE/EXIT (WARP) ===
  warpSpeed: number;
  warpCurve: number;          // Curvature of warp path
  entranceSpread: number;     // How spread out entrance positions are
  exitSpread: number;         // How spread out exit positions are
  cometTrailLength: number;   // Trail length during warp
  cometGlowIntensity: number; // Glow intensity during warp

  // === IDLE BEHAVIOR ===
  idleTimeout: number;        // Seconds before auto-exit (0 = disabled)
  idleOrbitSpeed: number;     // Orbit speed when idle
  idleOrbitRadius: number;    // Orbit radius when idle
  idleWander: number;         // Random wandering when idle

  // === AGENT TYPES ===
  humanRatio: number;
  humanSpeedBonus: number;    // Speed multiplier for human agents
  aiSpeedBonus: number;       // Speed multiplier for AI agents
  humanColor: string;         // Human agent color (hex)
  aiColor: string;            // AI agent color (hex)

  // === FORMATION ===
  formationType: 'swarm' | 'v' | 'line' | 'circle' | 'random';
  formationTightness: number;  // How tight the formation is
  formationSpeed: number;     // Speed when in formation

  // === INTERACTION ===
  hoverScale: number;         // Scale multiplier on hover
  selectedScale: number;      // Scale multiplier when selected
  hitRadius: number;          // Hit test radius for interaction
}