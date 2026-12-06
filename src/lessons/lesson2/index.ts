import * as THREE from 'three';
import type { CircuitCalloutConfig } from '../types';

export interface Lesson2Anchors {
  gnd: THREE.Object3D;
  pin13: THREE.Object3D;
  led: THREE.Object3D;
  builtin: THREE.Object3D;
  resistor: THREE.Object3D;
}

export function buildLesson2CalloutCards(anchors: Lesson2Anchors): CircuitCalloutConfig[] {
  return [
    {
      anchor: 'l2-gnd',
      anchorObj: anchors.gnd,
      badgeId: 'card-l2-gnd',
      x: -495,
      y: -275,
      w: 228,
      side: 'right',
      at: 40,
      leg: 48,
      ring: true
    },
    {
      anchor: 'l2-pin13',
      anchorObj: anchors.pin13,
      badgeId: 'card-l2-pin13',
      x: -175,
      y: -295,
      w: 230,
      side: 'bottom',
      at: 86,
      leg: 36,
      ring: true
    },
    {
      anchor: 'l2-led',
      anchorObj: anchors.led,
      badgeId: 'card-l2-led',
      x: 205,
      y: -290,
      w: 225,
      side: 'bottom',
      at: 68,
      leg: 54,
      ring: true
    },
    {
      anchor: 'l2-builtin',
      anchorObj: anchors.builtin,
      badgeId: 'card-l2-builtin',
      x: -480,
      y: 175,
      w: 232,
      side: 'top',
      at: 132,
      leg: 40,
      ring: true
    },
    {
      anchor: 'l2-resistor',
      anchorObj: anchors.resistor,
      badgeId: 'card-l2-resistor',
      x: 205,
      y: 185,
      w: 225,
      side: 'left',
      at: 40,
      leg: 46,
      ring: true
    }
  ];
}
