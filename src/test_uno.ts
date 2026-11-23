import * as THREE from 'three';
import { ut as buildUno } from './kit.js';

const canvas = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const { root, anchors, leds } = buildUno(renderer);
console.log("Successfully built Uno root with children:", root.children.length);
console.log("Anchors keys:", Object.keys(anchors));
console.log("LEDs keys:", Object.keys(leds));
