export interface ObjectCard {
  id: string;
  label: string;
  description: string;
  emoji: string;
}

export interface Point {
  x: number;
  y: number;
  t: number; // timestamp
  w: number; // width (line width)
}

export interface Stroke {
  points: Point[];
  color: string;
  seed: number;
}

export interface SessionMetrics {
  avgRms: number;
  peakCount: number;
  pauseCount: number;
  energyScore: number;
  assertivenessScore: number;
  durationMs: number;
}

export interface SessionData {
  id: string;
  createdAt: string;
  objectId: string;
  objectLabel: string;
  doodlePngPath?: string;
  doodlePngBase64?: string;
  combinedPngPath?: string;
  combinedPngBase64?: string;
  metricsJson: string;
  strokesJson: string;
  reasoningText?: string;
  transcriptText?: string;
}


