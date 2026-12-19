// Motion helpers (house rules: never linear for entrances, props or camera moves).
export const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
export const backOut = (t, s = 1.70158) => { t = t - 1; return t * t * ((s + 1) * t + s) + 1; };
export const lerp = (a, b, t) => a + (b - a) * t;

const spring = (t, k = 6.5, w = 13) => t <= 0 ? 0 : t >= 1.6 ? 1 : 1 - Math.exp(-k * t) * Math.cos(w * t);
const easeOutBack = t => backOut(clamp(t));
const softBack = t => { t = clamp(t); const c1 = 1.15, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const popIn = (lt, t0, dur = .7) => lt < t0 ? 0 : spring((lt - t0) / dur);

export { spring, easeOutBack, softBack, popIn };
