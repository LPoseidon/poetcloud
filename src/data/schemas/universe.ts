export interface UniverseNode {
  id: string;
  name: string;
  category: string;
  description: string;
  importance: number;
  parentId?: string;
  relatedIds: string[];
  metadata?: Record<string, unknown>;
}

export interface GalaxyDefinition {
  id: string;
  name: string;
  english: string;
  eyebrow: string;
  description: string;
  color: string;
  accent: string;
  center: [number, number, number];
  radius: number;
  arms: number;
  rotation: number;
  count: number;
}

export interface PositionedNode {
  node: UniverseNode;
  position: [number, number, number];
  galaxyId: string;
  featured: boolean;
  index: number;
}
