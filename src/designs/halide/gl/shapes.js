/* The five subjects of Halide, written into flat arrays of grains. Runs in grains.worker.js, away from the page. */
import { landAt } from "./earth.js";
import { createNoise3D, gaussian, makeFbm, makeRidged, mulberry32 } from "./noise.js";
import { BASE_HUE, CROWN_HUE } from "./theme.js";

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ *
 * Colour
 *
 * The entire palette is one ramp: spring green at the crown, indigo at
 * the base. Keeping every shape on the same two lights is what makes
 * five unrelated forms read as one material.
 * ------------------------------------------------------------------ */

/** Smoothstep on an already-normalised input. */
function smoothstep01(x) {
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * (3 - 2 * t);
}

/** `t` = 0 at the base of the frame, 1 at the crown. */
function hueAt(t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return BASE_HUE + (CROWN_HUE - BASE_HUE) * c;
}

function hue2rgb(p, q, t) {
  let x = t;
  if (x < 0) x += 1;
  if (x > 1) x -= 1;
  if (x < 1 / 6) return p + (q - p) * 6 * x;
  if (x < 1 / 2) return q;
  if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
  return p;
}

/** Writes an HSL colour, scaled by a linear brightness, into a packed buffer. */
function writeHSL(
  col,
  i3,
  h,
  s,
  l,
  brightness = 1
) {
  const hh = ((h % 1) + 1) % 1;
  let r;
  let g;
  let b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, hh + 1 / 3);
    g = hue2rgb(p, q, hh);
    b = hue2rgb(p, q, hh - 1 / 3);
  }
  col[i3] = r * brightness;
  col[i3 + 1] = g * brightness;
  col[i3 + 2] = b * brightness;
}

/* ------------------------------------------------------------------ *
 * Every shape is drawn from one (u, v) grid. That shared topology is
 * what produces the visible dot rows and moire in the cloud — a
 * purely random cloud can never do it. Shapes that want a diffuse look
 * jitter *around* their grid position rather than abandoning it.
 * ------------------------------------------------------------------ */



/* ================================================================== *
 * 01 — ANEMONE
 *
 * A ruffled torus seen almost face-on. The dark hole is real geometry,
 * not a colour trick, and the two bright rims are a limb effect: at the
 * outer and inner equators of the tube you look edge-on through the
 * shell, so density and brightness spike there.
 * ================================================================== */

const anemone = {
  id: "anemone",
  label: "Anemone",
  spinY: 0,
  spinZ: 0.055,
  tiltFrom: -0.3,
  tiltTo: -0.44,
  driftY: 0,
  originY: 0,
  rim: 0,
  camZ: 12.6,
  mouseForce: 0.34,
  mouseGlow: 1,
  build({ n, gu, gv, pos, col, siz, rnd, fbm, ridged }) {
    /* Built in the XY plane, so it is already face-on and the small
       tilt uniform only has to add foreshortening. */
    const R = 2.62; // major radius
    const r0 = 1.02; // tube radius
    const LOBES = 9;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const u = (i % gu) / gu; // around the tube
      const v = ((i / gu) | 0) / gv; // around the ring

      const theta = v * TAU;
      const phi = u * TAU;

      const ct = Math.cos(theta);
      const st = Math.sin(theta);
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);

      /* Two ruffles at once: a clean petal count that reads as structure,
         and a slow fbm that stops the petals looking machined. */
      const petal = Math.cos(theta * LOBES + Math.sin(theta * 3) * 0.6);
      const drape = fbm(ct * 1.35, st * 1.35, 2.2);
      const R_ = R * (1 + petal * 0.075 + drape * 0.11);
      const r_ = r0 * (1 + petal * 0.16 + ridged(ct * 2.6, st * 2.6, 4.1) * 0.1);

      const ring = R_ + r_ * cp;

      pos[i3] = ring * ct;
      pos[i3 + 1] = ring * st;
      /* Depth of the bowl. The petal term rides here too, which is what
         gives the rim its scalloped, curling edge. */
      pos[i3 + 2] = r_ * sp * 1.25 + petal * 0.16;

      /* Limb: the tube normal is (cosφ·cosθ, cosφ·sinθ, sinφ), so the
         silhouette is wherever sinφ goes to zero — the outer equator and
         the lip of the hole. Both rims light up, exactly as they should. */
      const limb = Math.pow(1 - Math.abs(sp), 2.1);

      // Crown green at the top of the ring, indigo at the bottom.
      const t = (st * 0.5 + 0.5) * 0.86 + (cp * 0.5 + 0.5) * 0.14;
      const lum = 0.5 + Math.pow(rnd(), 3) * 0.24;

      /* The ambient floor carries the body of the ruffle. Set too low
         and only the two rims survive, leaving a dark ring on a dark
         page; the form should read as a dense dotted mesh with hot rims,
         not as two glowing circles. */
      writeHSL(col, i3, hueAt(t), 0.86 - t * 0.08, lum, 0.3 + limb * 2.1);

      siz[i] = (0.42 + Math.pow(rnd(), 2.6) * 0.7) * (0.72 + limb * 0.85);
    }
  },
};

/* ================================================================== *
 * 02 — BRAID
 *
 * Three helical cords climbing past the frame. No ladder rungs: the
 * legibility comes from each cord having a white-hot spine and a thin
 * halo, and from the front/back depth cue baked into brightness.
 * ================================================================== */

const braid = {
  id: "braid",
  label: "Braid",
  /* No Y spin — front/back shading is baked at build time, and rotating
     the geometry would carry that shading around with it. */
  spinY: 0,
  spinZ: 0,
  tiltFrom: 0,
  tiltTo: 0,
  /* Drift pushes the lit centre upward through the section, so the
     column is seated low to start with — otherwise it climbs straight
     into the heading band. */
  driftY: 2.6,
  originY: -0.85,
  rim: 0,
  camZ: 10.4,
  mouseForce: 0.3,
  mouseGlow: 0.95,
  build({ n, gu, gv, pos, col, siz, rnd }) {
    /* Built far taller than the frame so no terminus ever scrolls into
       view as the column drifts. */
    const H = 17;
    const TURNS = 4.4;
    const R = 1.12;
    const CORDS = 3;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const u = (i % gu) / gu;
      const v = ((i / gu) | 0) / gv;

      const y = (v - 0.5) * H;
      const a = v * TAU * TURNS;

      const cord = Math.floor(u * CORDS);
      const ang = a + (cord / CORDS) * TAU;

      /* The braid tightens and loosens along its run, so the three cords
         pinch together and open out instead of running as a rigid tube. */
      const pinch = R * (0.72 + 0.28 * Math.sin(v * TAU * 2.2));
      const cx = Math.cos(ang) * pinch;
      const cz = Math.sin(ang) * pinch;

      // A tight rope with a thin halo. A wide gaussian just makes dust.
      const halo = rnd() < 0.17;
      const spread = halo ? 0.24 : 0.06;

      pos[i3] = cx + gaussian(rnd) * spread;
      pos[i3 + 1] = y + gaussian(rnd) * (halo ? 0.16 : 0.04);
      pos[i3 + 2] = cz + gaussian(rnd) * spread;

      const core = halo ? 0 : Math.pow(rnd(), 1.6);
      /* Held well clear of 1. HSL lightness approaching 1 walks every
         hue to white no matter what the saturation says, which is what
         bleached these cords out. Heat belongs in the brightness
         multiplier below: that is a linear multiply on RGB, so a grain
         gets hotter without losing its colour. */
      const lum = 0.5 + core * 0.14 + Math.pow(rnd(), 4) * 0.07;

      /* Depth cue. Without it every cord renders at equal weight and the
         braid flattens into a diamond lattice instead of reading as one
         cord passing in front of another. */
      const depth = (cz / R + 1) * 0.5;
      /* Faded on world height, not on the strand parameter. The column
         is built far taller than the frame, so a fade at its literal ends
         is never on screen — what actually has to fall away is the part
         crossing the copy bands at the top and bottom of the viewport.
         It also just reads better: a lit column dissolving into the dark
         beats a wall of light running edge to edge. */
      const ends = Math.exp(-Math.pow(y / 2.3, 2));

      writeHSL(
        col,
        i3,
        hueAt(v),
        // Never desaturated below the palette; the spine stays green/indigo.
        0.92 - core * 0.16,
        lum,
        (halo ? 0.4 : 1.0 + core * 1.15) * (0.3 + depth * 1.5) * ends
      );

      siz[i] =
        (halo ? 0.3 + rnd() * 0.4 : 0.6 + Math.pow(rnd(), 2) * 1.1) *
        (0.7 + depth * 0.55);
    }
  },
};

/* ================================================================== *
 * 03 — DISC
 *
 * A spiral disc with a blown-out core and two thin rings. Built flat in
 * the XY plane; the tilt uniform swings it from a shallow ellipse to
 * fully edge-on across the section, so scrolling collapses it into a
 * single streak of light.
 * ================================================================== */

const disc = {
  id: "disc",
  label: "Disc",
  spinY: 0,
  spinZ: 0.05,
  /* cos(1.31) ~ 0.26 — the ellipse is about a quarter as tall as it is
     wide when the section opens, and dead edge-on when it closes. */
  tiltFrom: -1.31,
  tiltTo: -1.5708,
  driftY: 0,
  /* Parked near centre, the furthest point from both copy bands:
     this section carries a heading above and a stats row below, and
     the edge-on streak is the brightest thing on the page. */
  originY: -0.1,
  rim: 0,
  camZ: 12.8,
  mouseForce: 0.26,
  mouseGlow: 1.15,
  build({ n, pos, col, siz, orb, rnd }) {
    const ARMS = 2;
    const WIND = 2.4;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const pick = rnd();

      // Everything is authored in the XY plane; z is the disc thickness.
      const place = (x, y, z) => {
        pos[i3] = x;
        pos[i3 + 1] = y;
        pos[i3 + 2] = z;
      };

      if (pick < 0.07) {
        /* Core. Deliberately tight — oversize it and bloom lays a grey
           haze over the entire frame. */
        const r = Math.pow(rnd(), 2.5) * 0.38;
        const th = rnd() * TAU;
        place(Math.cos(th) * r, Math.sin(th) * r, gaussian(rnd) * 0.12);
        const heat = 1 - r / 0.38;
        // Same rule as the braid: heat via brightness, hue held.
        writeHSL(col, i3, 0.71, 0.7 - heat * 0.18, 0.6 + heat * 0.08, 1.5 + heat * 2.4);
        siz[i] = 0.44 + rnd() * 1.05;
      } else if (pick < 0.16) {
        // Halo bleeding off the core.
        const r = 0.4 + Math.pow(rnd(), 1.7) * 1.4;
        const th = rnd() * TAU;
        place(Math.cos(th) * r, Math.sin(th) * r, gaussian(rnd) * 0.2);
        writeHSL(col, i3, 0.72, 0.8, 0.55, 0.35 + (1 - r / 1.8) * 0.8);
        siz[i] = 0.26 + Math.pow(rnd(), 3) * 0.65;
      } else if (pick < 0.3) {
        // Inner ring — the faster orbit, tight and bright.
        const r = 2.3 + gaussian(rnd) * 0.085;
        const th = rnd() * TAU;
        place(Math.cos(th) * r, Math.sin(th) * r, gaussian(rnd) * 0.035);
        /* Clumped along the circumference — a perfectly even ring turns
           invisibly and reads as a static line. */
        const clump = 0.55 + 0.45 * Math.sin(th * 5 + 0.7) * Math.sin(th * 2);
        writeHSL(col, i3, 0.55, 0.62, 0.7, 2.0 * clump);
        siz[i] = 0.36 + Math.pow(rnd(), 3) * 0.68;
        orb[i] = 0.26;
      } else if (pick < 0.42) {
        // Outer ring — dimmer, greener, and lagging, as real orbits do.
        const r = 4.05 + gaussian(rnd) * 0.14;
        const th = rnd() * TAU;
        place(Math.cos(th) * r, Math.sin(th) * r, gaussian(rnd) * 0.05);
        const clump = 0.5 + 0.5 * Math.sin(th * 3 - 1.1) * Math.sin(th * 7);
        writeHSL(col, i3, 0.42, 0.75, 0.6, 1.2 * clump);
        siz[i] = 0.32 + Math.pow(rnd(), 3) * 0.58;
        orb[i] = 0.15;
      } else {
        /* Spiral dust. Particles are pulled toward the nearest arm, so
           the disc grows real lanes rather than an undifferentiated
           smear. */
        const r = 0.7 + Math.pow(rnd(), 0.6) * 4.5;
        const arm = Math.floor(rnd() * ARMS);
        const armTheta = (arm / ARMS) * TAU + Math.log(r + 0.6) * WIND;
        const off = gaussian(rnd) * (0.15 + r * 0.07);
        const th = armTheta + off;

        place(Math.cos(th) * r, Math.sin(th) * r, gaussian(rnd) * (0.04 + r * 0.02));

        // Indigo at the bulge, cooling out to green at the rim.
        const tr = Math.min(1, r / 5.2);
        const ridge = Math.exp(-Math.pow(off * 3.2, 2));
        writeHSL(
          col,
          i3,
          hueAt(tr),
          0.55 + tr * 0.3,
          0.58 + Math.pow(rnd(), 4) * 0.22,
          0.3 + ridge * 1.2
        );
        siz[i] = 0.24 + Math.pow(rnd(), 3.5) * 0.75;
      }
    }
  },
};

/* ================================================================== *
 * 04 — GLOBE
 *
 * Earth, as points. Land and ocean come from the coastline rings in
 * lib/earth.ts — a few hundred bytes of outline rasterised in the
 * browser, so there is no texture fetch and no map tile anywhere on the
 * page. The coastline is thresholded against noise rather than taken
 * straight from the mask, which gives the shore detail the simplified
 * outlines never had.
 *
 * The limb is NOT baked here. This body spins, so its lit edge has to be
 * computed after rotation — see `rim` on ShapeDef.
 * ================================================================== */

const globe = {
  id: "globe",
  label: "Globe",
  spinY: 0.13,
  spinZ: 0,
  // A fixed lean, so the spin reads as an axis rather than a turntable.
  tiltFrom: 0.2,
  tiltTo: 0.34,
  driftY: 0,
  originY: -0.35,
  rim: 1,
  camZ: 11.2,
  mouseForce: 0.24,
  mouseGlow: 1.25,
  build({ n, gu, gv, pos, col, siz, rnd, fbm }) {
    const R = 2.82;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const u = (i % gu) / gu;
      const v = ((i / gu) | 0) / (gv - 1);

      const theta = u * TAU;
      // Cosine-distributed latitude, or the poles pile up with points.
      const phi = Math.acos(1 - 2 * v);
      const sp = Math.sin(phi);

      const nx = sp * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = sp * Math.sin(theta);

      const lat = 90 - (phi * 180) / Math.PI;
      const lon = -180 + u * 360;

      /* Threshold the filtered coverage against noise instead of taking
         the mask verbatim: the half-degree grid would otherwise show as
         a staircase along every coast. */
      const cover = landAt(lat, lon);
      const edge = 0.5 + fbm(nx * 6.5, ny * 6.5, nz * 6.5) * 0.26;
      const land = cover > edge;

      // Ice covers Antarctica and the Arctic ocean alike.
      const ice = lat > 76 || lat < -62;

      // Continents sit fractionally proud of the water.
      const r = R * (land ? 1.012 : 1) + gaussian(rnd) * 0.012;

      pos[i3] = nx * r;
      pos[i3 + 1] = ny * r;
      pos[i3 + 2] = -nz * r; // east lies to the right, as on a real globe

      if (ice) {
        writeHSL(col, i3, 0.46, 0.5, 0.72, 1.35 + Math.pow(rnd(), 3) * 0.7);
        siz[i] = 0.42 + Math.pow(rnd(), 2.5) * 0.6;
      } else if (land) {
        // Crown green, lifted so the continents carry the read.
        writeHSL(col, i3, CROWN_HUE, 0.7, 0.58 + Math.pow(rnd(), 3) * 0.2, 1.55);
        siz[i] = 0.5 + Math.pow(rnd(), 2.2) * 0.75;
      } else {
        /* Ocean is deliberately dim. It only has to describe the sphere;
           push it up and the continents stop reading as land. */
        writeHSL(col, i3, BASE_HUE, 0.88, 0.44, 0.26 + Math.pow(rnd(), 4) * 0.3);
        siz[i] = 0.3 + Math.pow(rnd(), 3.5) * 0.42;
      }
    }
  },
};

/* ================================================================== *
 * 05 — APERTURE
 *
 * The closing beat, and the one object on the page that names the
 * studio: a halide is the light-sensitive salt photographic film is
 * made of, so the field resolves into an iris before it stands down.
 * It also bookends the hero — both are a bright rim around a dark
 * opening, at opposite ends of the scroll.
 *
 * Nine blades, matching the anemone's nine lobes, so the two rhyme.
 * ================================================================== */

const aperture = {
  id: "aperture",
  label: "Aperture",
  spinY: 0,
  // Barely turning — an iris settling, not a spinning wheel.
  spinZ: 0.026,
  tiltFrom: -0.04,
  tiltTo: -0.13,
  driftY: 0,
  originY: -0.3,
  rim: 0,
  camZ: 11.6,
  /* Low. A hard shove opens a visible hole in a form this regular, and
     a hole in a machined object reads as damage rather than response —
     here the pointer lights the blades instead of denting them. */
  mouseForce: 0.26,
  mouseGlow: 1.35,
  build({ n, gu, gv, pos, col, siz, rnd, fbm }) {
    const BLADES = 9;
    const R_OPEN = 1.42; // radius of the opening
    const R_BARREL = 4.9; // where the blades disappear into the housing
    const SKEW = 0.46; // tangential sweep, which is what makes blades overlap

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const u = (i % gu) / gu; // outward across the blade
      const v = ((i / gu) | 0) / gv; // along the ring of blades

      const k = Math.floor(v * BLADES);
      const along = (v * BLADES - k) * 2 - 1; // -1..1 across one blade

      /* Biased hard toward the inner edge. The light-defining edge is
         the whole subject; the barrel is just context. */
      const b = Math.pow(u, 1.75);

      const base = (k / BLADES) * TAU;
      // Inner edge bows away at the ends, which is the blade's shape.
      const curve = along * along * 0.62;
      const rad = R_OPEN + curve + b * (R_BARREL - R_OPEN);
      /* Each blade sweeps tangentially as it runs outward, so
         consecutive blades overlap the way a real diaphragm does. */
      const ang = base + along * (Math.PI / BLADES) * 1.18 + SKEW * b;

      pos[i3] = Math.cos(ang) * rad;
      pos[i3 + 1] = Math.sin(ang) * rad;
      // A little depth stacking, so overlaps read as plates not as lines.
      pos[i3 + 2] = (rnd() - 0.5) * 0.14 - b * 0.22;

      // The lit edge, and the leading edge of each blade.
      const lip = Math.pow(1 - b, 3.2);
      const leading = Math.pow(Math.abs(along), 7.0);
      // Dissolve into the housing rather than ending on a hard circle.
      const housing = 1 - smoothstep01((b - 0.72) / 0.28);
      const speckle = 0.85 + fbm(pos[i3] * 0.9, pos[i3 + 1] * 0.9, 3.3) * 0.3;

      // Crown green at the opening, cooling to indigo across the blade.
      const t = 1 - b * 0.92;
      writeHSL(
        col,
        i3,
        hueAt(t),
        0.84 - t * 0.1,
        0.5 + Math.pow(rnd(), 3) * 0.22,
        (0.2 + lip * 2.5 + leading * 0.8) * housing * speckle
      );

      siz[i] = (0.32 + Math.pow(rnd(), 2.8) * 0.6) * (0.7 + lip * 1.05);
    }
  },
};

/* ================================================================== */

export const SHAPES = [anemone, braid, disc, globe, aperture];


/**
 * Snaps a requested count onto the shared u/v grid and builds every
 * shape's buffers. The requested number is a hint; the real count comes
 * back on the result.
 */
export function buildShapes(target) {
  // Wide grid — more longitude than latitude, which is what makes the
  // torus and the shell show spokes rather than speckle.
  const gu = Math.max(64, Math.round(Math.sqrt(target * 2.1)));
  const gv = Math.max(32, Math.floor(target / gu));
  const count = gu * gv;

  const positions = [];
  const colors = [];
  const sizes = [];
  const orbits = [];

  for (let s = 0; s < SHAPES.length; s++) {
    // Seeded per shape, so geometry is byte-identical across reloads and
    // HMR — otherwise visual regressions are impossible to spot.
    const rnd = mulberry32(0x9e3779b1 + s * 0x85ebca6b);
    const noise = createNoise3D(mulberry32(0x1b873593 + s * 104729));
    const fbm = makeFbm(noise, 4);
    const ridged = makeRidged(noise, 5);

    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const siz = new Float32Array(count);
    const orb = new Float32Array(count);

    SHAPES[s].build({ n: count, gu, gv, pos, col, siz, orb, rnd, fbm, ridged });

    positions.push(pos);
    colors.push(col);
    sizes.push(siz);
    orbits.push(orb);
  }

  return { positions, colors, sizes, orbits, count };
}
