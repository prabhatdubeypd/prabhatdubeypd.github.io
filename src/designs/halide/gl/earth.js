/**
 * Coarse Earth landmask.
 *
 * Coastlines are stored as lon/lat rings rather than as a bitmap, so the
 * data stays small and legible in source and the mask can be rasterised
 * at whatever resolution the particle count justifies. The outlines are
 * simplified on purpose: this has to read as Earth on a globe of glowing
 * dots at roughly forty pixels per continent, not survive a cartographer.
 *
 * No ring crosses the antimeridian, so a plain planar point-in-polygon
 * test is correct. Antarctica closes across the pole instead of wrapping.
 */


/* ------------------------------------------------------------------ *
 * Land
 * ------------------------------------------------------------------ */

const NORTH_AMERICA = [
  -168, 65.5, -166, 60, -162, 58, -158, 56, -152, 58, -148, 60, -140, 60,
  -136, 58, -131, 53, -125, 49, -124, 43, -122, 37, -118, 34, -114, 31,
  -112, 24, -109, 23, -105, 20, -100, 17, -96, 15.5, -92, 14, -87, 13,
  -83, 9, -79, 9, -82, 15, -86, 16, -88, 21, -91, 19, -94, 18, -97, 21,
  -97, 26, -94, 29, -89, 29, -85, 30, -82, 25, -81, 31, -79, 33, -76, 37,
  -70, 42, -66, 45, -60, 47, -53, 47, -56, 52, -64, 58, -78, 62, -85, 66,
  -95, 68, -105, 68, -115, 69, -125, 70, -135, 69, -145, 70, -156, 71,
  -165, 68,
];

const GREENLAND = [
  -73, 78, -60, 82, -45, 83, -30, 82, -22, 73, -38, 65, -45, 60, -50, 64,
  -55, 68, -62, 74,
];

const SOUTH_AMERICA = [
  -81, 8, -77, 8, -72, 12, -64, 11, -60, 8, -52, 5, -50, 0, -44, -2,
  -38, -4, -35, -6, -38, -13, -39, -18, -42, -23, -48, -26, -53, -34,
  -57, -38, -62, -40, -65, -45, -68, -50, -69, -55, -75, -53, -74, -45,
  -73, -40, -71, -33, -70, -25, -70, -18, -76, -14, -81, -6, -80, -2,
  -78, 1, -77, 4,
];

const AFRICA = [
  -17, 21, -16, 15, -17, 12, -13, 8, -8, 4, 0, 5, 6, 4, 9, 4, 9, 0,
  11, -2, 13, -6, 12, -9, 14, -13, 12, -17, 15, -22, 17, -29, 19, -34,
  25, -34, 30, -31, 33, -26, 35, -22, 40, -16, 41, -11, 40, -4, 42, 0,
  45, 3, 51, 11, 45, 12, 43, 12, 39, 15, 37, 20, 34, 28, 32, 31, 25, 32,
  18, 31, 11, 34, 3, 37, -2, 36, -6, 36, -10, 30, -14, 26,
];

/* Eurasia: north coast west to east, down the Pacific rim, then back
   along the southern shores to Iberia. The Mediterranean and the
   Persian Gulf are traced rather than subtracted; the Baltic, Black Sea
   and Caspian fall inside the envelope and are cut back out below. */
const EURASIA = [
  -9, 43, -2, 44, -1, 46, -4, 48, 2, 51, 8, 54, 8, 57, 5, 58, 5, 62,
  11, 64, 15, 68, 20, 70, 25, 71, 31, 70, 40, 68, 50, 69, 60, 71,
  70, 73, 75, 73, 80, 74, 90, 76, 100, 76, 110, 74, 120, 73, 130, 72,
  140, 73, 150, 72, 160, 70, 170, 69, 179, 68, 179, 65, 170, 61,
  163, 60, 163, 56, 158, 52, 156, 51, 160, 58, 155, 59, 150, 59,
  143, 55, 140, 53, 135, 55, 130, 52, 127, 45, 131, 43, 130, 39,
  126, 38, 122, 40, 118, 39, 122, 37, 120, 34, 122, 31, 121, 28,
  117, 24, 110, 21, 108, 16, 109, 11, 105, 9, 100, 13, 98, 16, 97, 17,
  94, 18, 90, 22, 87, 21, 81, 16, 77, 8, 73, 15, 73, 20, 69, 22,
  65, 25, 60, 25, 57, 25, 56, 27, 52, 29, 48, 30, 48, 29, 51, 27,
  56, 25, 57, 22, 54, 17, 52, 13, 45, 12, 43, 13, 39, 21, 35, 28,
  34, 29, 35, 32, 36, 36, 30, 36, 26, 38, 23, 40, 19, 40, 16, 41,
  13, 44, 10, 44, 7, 44, 3, 42, 0, 40, -1, 37, -6, 36, -9, 37,
];

// Chukotka, the sliver of Asia sitting east of the antimeridian.
const CHUKOTKA = [-180, 65.5, -172, 66, -170, 65, -175, 64, -180, 64];

const AUSTRALIA = [
  114, -22, 113, -26, 115, -34, 118, -35, 123, -34, 129, -32, 134, -33,
  138, -35, 141, -38, 147, -38, 150, -37, 153, -30, 153, -25, 149, -20,
  146, -19, 143, -14, 142, -11, 137, -12, 136, -15, 130, -12, 129, -15,
  125, -14, 122, -18,
];

const ANTARCTICA = [
  -180, -78, -160, -77, -140, -74, -120, -73, -100, -73, -80, -72,
  -70, -70, -64, -65, -60, -63, -58, -64, -60, -70, -50, -74, -40, -77,
  -30, -76, -20, -73, -10, -71, 0, -70, 20, -70, 40, -68, 60, -67,
  80, -66, 100, -66, 120, -66, 140, -67, 160, -71, 180, -78,
  180, -90, -180, -90,
];

const ISLANDS = [
  [-24, 65, -14, 66, -13, 64, -22, 63], // Iceland
  [-5, 50, 1, 51, 2, 53, -1, 55, -3, 58, -5, 58, -6, 55, -10, 54, -10, 52], // British Isles
  [130, 31, 132, 34, 137, 35, 141, 40, 142, 45, 145, 44, 141, 42, 140, 38, 137, 37, 133, 35], // Japan
  [142, 46, 144, 52, 143, 54, 141, 51, 141, 47], // Sakhalin
  [43, -16, 49, -13, 50, -19, 47, -25, 44, -21], // Madagascar
  [173, -34, 178, -38, 177, -41, 172, -41, 170, -45, 168, -47, 166, -45, 171, -42, 172, -38], // New Zealand
  [95, 5, 100, 3, 104, -2, 106, -6, 102, -5, 98, 1], // Sumatra
  [105, -6, 114, -7, 114, -9, 105, -8], // Java
  [109, 2, 117, 4, 119, 1, 117, -4, 110, -3, 109, 0], // Borneo
  [120, 1, 125, 1, 125, -5, 120, -5, 119, -2], // Sulawesi
  [131, -1, 141, -3, 147, -6, 150, -10, 144, -9, 138, -8, 132, -5], // New Guinea
  [120, 18, 122, 14, 126, 10, 126, 6, 122, 6, 120, 13], // Philippines
  [80, 9, 82, 7, 81, 6, 80, 7], // Sri Lanka
  [-85, 22, -77, 21, -74, 20, -79, 22, -84, 23], // Cuba
  [-74, 20, -68, 19, -69, 18, -74, 18], // Hispaniola
  [120, 25, 122, 25, 121, 22, 120, 23], // Taiwan
  [10, 77, 28, 80, 20, 80, 11, 79], // Svalbard
  [52, 71, 68, 73, 69, 76, 58, 74, 52, 72], // Novaya Zemlya
  [145, -41, 148, -41, 148, -43, 145, -43], // Tasmania
];

const LAND = [
  NORTH_AMERICA,
  GREENLAND,
  SOUTH_AMERICA,
  AFRICA,
  EURASIA,
  CHUKOTKA,
  AUSTRALIA,
  ANTARCTICA,
  ...ISLANDS,
];

/* Inland seas that fall inside a land envelope and have to be cut back
   out. At globe scale these are the ones whose absence you notice. */
const SEA = [
  [-95, 57, -88, 55, -80, 52, -77, 55, -76, 62, -82, 65, -90, 64, -95, 61], // Hudson Bay
  [-92, 46, -76, 44, -76, 46, -84, 49, -90, 49], // Great Lakes
  [12, 54, 22, 55, 30, 60, 26, 66, 20, 64, 17, 59, 13, 56], // Baltic
  [28, 41, 41, 42, 41, 46, 31, 47, 28, 45], // Black Sea
  [47, 37, 54, 38, 54, 47, 47, 47], // Caspian
];

/* ------------------------------------------------------------------ *
 * Rasterisation
 * ------------------------------------------------------------------ */

/** Axis-aligned bounds, so most rings are rejected without any work. */
function bounds(r) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < r.length; i += 2) {
    if (r[i] < x0) x0 = r[i];
    if (r[i] > x1) x1 = r[i];
    if (r[i + 1] < y0) y0 = r[i + 1];
    if (r[i + 1] > y1) y1 = r[i + 1];
  }
  return { x0, y0, x1, y1 };
}

const LAND_BOUNDS = LAND.map(bounds);
const SEA_BOUNDS = SEA.map(bounds);

/** Ray casting. Correct for the concave rings above, unlike a convex test. */
function inRing(r, x, y) {
  let inside = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i];
    const yi = r[i + 1];
    const xj = r[j];
    const yj = r[j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function isLandAt(lon, lat) {
  for (let i = 0; i < LAND.length; i++) {
    const b = LAND_BOUNDS[i];
    if (lon < b.x0 || lon > b.x1 || lat < b.y0 || lat > b.y1) continue;
    if (!inRing(LAND[i], lon, lat)) continue;
    for (let s = 0; s < SEA.length; s++) {
      const sb = SEA_BOUNDS[s];
      if (lon < sb.x0 || lon > sb.x1 || lat < sb.y0 || lat > sb.y1) continue;
      if (inRing(SEA[s], lon, lat)) return false;
    }
    return true;
  }
  return false;
}

export const MASK_W = 720;
export const MASK_H = 360;

let mask = null;

/**
 * Equirectangular land mask, built once and cached. Half a degree per
 * cell — finer than the source outlines strictly deserve, but it is what
 * makes the filtered lookup below smooth instead of stepped.
 */
export function landMask() {
  if (mask) return mask;
  const m = new Uint8Array(MASK_W * MASK_H);
  for (let y = 0; y < MASK_H; y++) {
    const lat = 90 - ((y + 0.5) / MASK_H) * 180;
    for (let x = 0; x < MASK_W; x++) {
      const lon = -180 + ((x + 0.5) / MASK_W) * 360;
      m[y * MASK_W + x] = isLandAt(lon, lat) ? 1 : 0;
    }
  }
  mask = m;
  return m;
}

/**
 * Land coverage at a point, 0..1, bilinearly filtered.
 *
 * Coverage rather than a boolean is what lets the caller build a soft
 * coastline: threshold it against a little noise and the shore gains
 * detail the source outlines never had, instead of showing the
 * half-degree staircase.
 */
export function landAt(lat, lon) {
  const m = landMask();
  const fx = ((lon + 180) / 360) * MASK_W - 0.5;
  const fy = ((90 - lat) / 180) * MASK_H - 0.5;

  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;

  const sample = (x, y) => {
    const yy = y < 0 ? 0 : y >= MASK_H ? MASK_H - 1 : y;
    const xx = ((x % MASK_W) + MASK_W) % MASK_W; // longitude wraps
    return m[yy * MASK_W + xx];
  };

  const a = sample(x0, y0);
  const b = sample(x0 + 1, y0);
  const c = sample(x0, y0 + 1);
  const d = sample(x0 + 1, y0 + 1);

  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}
