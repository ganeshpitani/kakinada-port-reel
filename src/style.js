// STYLE BIBLE in code — single source of truth for every scene (see ../style_bible.md)
export const UI = {
  safeTop: 0.12, safeBottom: 0.20, safeSide: 0.06, rightRail: 0.14, // fractions of frame
  ink: '#0B0F18', text: '#FFFFFF', key: '#FFC93C', card: 'rgba(11,15,24,0.72)',
};

export const ERA = {
  1805: { // warm sepia morning
    skyTop: '#B98F5E', skyHorizon: '#EED7A8', fog: '#E3C89B', fogDensity: 0.0042,
    sea: '#6F9A98', seaDeep: '#46696A', foam: '#F1E3C4',
    sand: '#D8B98A', land: '#9C8A5A', scrub: '#6F6A3E',
    wood: '#6B4A2E', woodLight: '#9A6E43', sail: '#EBDDB8', rope: '#3B2A1C',
    accent: '#C8642B',
    sun: { color: '#FFD9A0', intensity: 2.6, az: 100, el: 22 },   // az: deg from north, clockwise (east = 90)
    hemi: { sky: '#F3DDB0', ground: '#6B5A3C', intensity: 0.9 },
    shadowRadius: 4, exposure: 1.15,
  },
  1866: { // dusk blue + lamp glow
    skyTop: '#1C2A4D', skyHorizon: '#E58F66', fog: '#38476A', fogDensity: 0.0060,
    sea: '#34557F', seaDeep: '#1E3352', foam: '#C9D3E6',
    sand: '#A89A86', land: '#4F5A52', scrub: '#36423C',
    wood: '#4A3A33', woodLight: '#6E5A4C', sail: '#C9C3B6', rope: '#2A2220',
    accent: '#FFC35A', // lamp / beacon
    sun: { color: '#FF9A5C', intensity: 1.2, az: 255, el: 6 },
    hemi: { sky: '#6A7CAC', ground: '#2A3040', intensity: 1.5 },
    shadowRadius: 6, exposure: 1.05,
  },
  1997: { // bright modern daylight
    skyTop: '#3F8FE0', skyHorizon: '#D3EAF8', fog: '#CFE3F0', fogDensity: 0.0028,
    sea: '#1E7FA6', seaDeep: '#0F4F72', foam: '#FFFFFF',
    sand: '#EAD6A8', land: '#7FA55A', scrub: '#4E7F3A',
    wood: '#8A5A34', woodLight: '#B07B4C', sail: '#F4F1EA', rope: '#3A3A3A',
    steel: '#9AA6B2', concrete: '#B8B4AC', building: '#E8E2D6', hull: '#2A3550', container: ['#D2452F', '#2F6FD2', '#2FA36B', '#E8B22F'],
    accent: '#F2A31B', // crane yellow
    sun: { color: '#FFFFFF', intensity: 3.0, az: 160, el: 55 },
    hemi: { sky: '#CFE8FF', ground: '#5C6E4A', intensity: 1.0 },
    shadowRadius: 2, exposure: 1.0,
  },
};

export const CAMERA = { fovWide: 50, fovMid: 40, fovClose: 32, near: 0.5, far: 4000 };
export const WATER = { ampBay: 0.18, ampSea: 0.55, speed: 0.6 };
