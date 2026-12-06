import type { BoardCallout } from '../types';

export const lesson1CalloutConfigs: BoardCallout[] = [
  {
    anchor: 'usb',
    badgeId: 'card-l1-usb',
    x: -498,
    y: -314,
    w: 275,
    side: 'bottom',
    at: 131,
    leg: 30,
    ring: true
  },
  {
    anchor: 'mcu',
    badgeId: 'card-l1-mcu',
    x: -112,
    y: -355,
    w: 268,
    side: 'bottom',
    at: 84,
    leg: 36
  },
  {
    anchor: 'digital',
    badgeId: 'card-l1-digital',
    x: 278,
    y: -305,
    w: 255,
    side: 'left',
    at: 59,
    leg: 36,
    approach: 'above'
  },
  {
    anchor: 'jack',
    badgeId: 'card-l1-jack',
    x: -512,
    y: 125,
    w: 253,
    side: 'top',
    at: 89,
    leg: 48,
    ring: true
  },
  {
    anchor: 'power',
    badgeId: 'card-l1-power',
    x: -215,
    y: 188,
    w: 220,
    side: 'top',
    at: 82,
    leg: 30,
    ring: true
  },
  {
    anchor: 'analog',
    badgeId: 'card-l1-analog',
    x: 282,
    y: 185,
    w: 223,
    side: 'left',
    at: 54,
    leg: 46,
    ring: true
  }
];
