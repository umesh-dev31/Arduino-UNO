import * as THREE from 'three';

export type LessonId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface LessonSidebarContent {
  title: string;
  overviewHtml: string;
  pinoutHtml: string;
  exampleHtml: string;
  specsHtml?: string;
  editorHtml: string;
}

export interface BoardCallout {
  anchor: string;
  via?: string;
  badgeId: string;
  x: number;
  y: number;
  w: number;
  side: 'top' | 'bottom' | 'left' | 'right';
  at: number;
  leg?: number;
  approach?: 'above' | 'below';
  ring?: boolean;
}

export interface CircuitCalloutConfig {
  anchor: string;
  anchorObj: THREE.Object3D;
  badgeId: string;
  x: number;
  y: number;
  w: number;
  side: 'top' | 'bottom' | 'left' | 'right';
  at: number;
  leg: number;
  ring?: boolean;
}
