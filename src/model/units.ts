/** NUBASE's year: 365.2422 days, as the evaluators use it. */
export const YEAR = 31_556_926;

/** The half-life units NUBASE uses, in seconds. */
export const SECONDS: Record<string, number> = {
  ys: 1e-24, zs: 1e-21, as: 1e-18, fs: 1e-15, ps: 1e-12, ns: 1e-9, us: 1e-6, ms: 1e-3,
  s: 1, m: 60, h: 3600, d: 86_400,
  y: YEAR, ky: YEAR * 1e3, My: YEAR * 1e6, Gy: YEAR * 1e9, Ty: YEAR * 1e12, Py: YEAR * 1e15,
  Ey: YEAR * 1e18, Zy: YEAR * 1e21, Yy: YEAR * 1e24,
};
