/**
 * Morphing point-cloud shaders.
 *
 * Every particle carries an A and a B target for position, colour, size
 * and orbital speed; `uMorph` blends between them. Never as a straight
 * lerp, though — each grain starts late by its own amount and bows
 * outward mid-flight, so a transition reads as the field *reorganising*
 * rather than sliding.
 */

export const particleVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uSize;
  uniform float uExposure;
  uniform float uPixelRatio;
  uniform vec3  uMouse;
  uniform float uMouseForce;
  uniform float uMouseGlow;
  uniform float uSpinY;
  uniform float uSpinZ;
  uniform float uTiltX;
  uniform float uOriginY;
  uniform float uRim;
  uniform float uIntro;
  uniform float uVelocity;
  uniform float uDriftY;
  uniform float uFit;
  uniform float uShut;

  attribute vec3  aPosA;
  attribute vec3  aPosB;
  attribute vec3  aColA;
  attribute vec3  aColB;
  attribute float aSizeA;
  attribute float aSizeB;
  attribute float aOrbA;
  attribute float aOrbB;
  attribute vec3  aRand;

  varying vec3  vColor;
  varying float vAlpha;

  /* --- Ashima simplex noise (3D) ------------------------------------ */
  vec3 mod289(vec3 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 mod289(vec4 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 permute(vec4 x){ return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
  /* ------------------------------------------------------------------ */

  vec3 rotateX(vec3 p, float a){
    float c = cos(a), s = sin(a);
    return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
  }

  vec3 rotateY(vec3 p, float a){
    float c = cos(a), s = sin(a);
    return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  }

  vec3 rotateZ(vec3 p, float a){
    float c = cos(a), s = sin(a);
    return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
  }

  void main() {
    /* Staggered morph. The remaining window is re-normalised so that
       every particle still arrives exactly at m = 1. */
    const float STAGGER = 0.36;
    float stagger = aRand.x * STAGGER;
    float m = clamp((uMorph - stagger) / (1.0 - STAGGER), 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);

    vec3 pos = mix(aPosA, aPosB, m);

    /* Per-particle orbit about the disc's own axis. Only the rings carry
       a non-zero speed, so they turn while the arms hold. The disc is
       authored in the XY plane, hence Z. */
    float orb = mix(aOrbA, aOrbB, m);
    if (abs(orb) > 0.0001) {
      pos = rotateZ(pos, orb * uTime);
    }

    /* The shutter: grains nearest the opening are drawn into its middle,
       the housing stays where it is. */
    if (uShut > 0.0001) {
      pos.xy *= 1.0 - 0.93 * uShut * exp(-max(length(pos.xy) - 1.42, 0.0) * 0.8);
    }

    /* Mid-flight bow plus turbulence, on a sin(m·pi) envelope so it is
       exactly zero at both shapes and neither one is disturbed. */
    float transit = sin(m * 3.14159265);
    if (transit > 0.001) {
      vec3 outward = normalize(pos + vec3(0.0001));
      pos += outward * transit * (0.32 + aRand.y * 1.25);
      vec3 nOff = vec3(
        snoise(pos * 0.3 + vec3(0.0, uTime * 0.14, 0.0)),
        snoise(pos * 0.3 + vec3(11.3, uTime * 0.14, 4.1)),
        snoise(pos * 0.3 + vec3(23.7, uTime * 0.14, 9.5))
      );
      pos += nOff * transit * 0.8;
    }

    /* Idle breathing, per-particle phase. This is the whole difference
       between a held shape and a frozen one. */
    float t = uTime * 0.3 + aRand.z * 6.2831853;
    pos += vec3(
      sin(t + pos.y * 0.55),
      cos(t * 1.13 + pos.x * 0.48),
      sin(t * 0.87 + pos.z * 0.62)
    ) * 0.034;

    /* Spins first, in the shape's own frame, then the scroll-driven
       tilt. Do it the other way round and the disc's spiral rolls about
       the screen instead of turning in its own plane. */
    pos = rotateY(pos, uSpinY);
    pos = rotateZ(pos, uSpinZ);
    pos = rotateX(pos, uTiltX);

    /* View-space rim, computed AFTER the rotations and while the body is
       still centred on the origin. A spinning form cannot use a baked
       limb term: the shading would ride around with the geometry and end
       up lighting the far side. Here the silhouette is wherever the
       surface normal turns perpendicular to the view axis, which for a
       body centred at the origin is just the normalised position. */
    float rim = 1.0;
    if (uRim > 0.001) {
      vec3 nrm = normalize(pos + vec3(0.0001));
      rim = mix(1.0, 0.2 + pow(1.0 - abs(nrm.z), 1.75) * 2.3, uRim);
      /* Grains have no depth, so the far side would shine through and the
         continents of both halves would lie on top of each other. */
      rim *= mix(1.0, smoothstep(-0.12, 0.1, nrm.z), uRim);
    }

    // Narrow screens shrink the subject instead of cropping it.
    pos *= uFit;

    // Shapes meant to stream past the camera rise as they are scrolled;
    // uOriginY is the constant offset that keeps copy bands clear.
    pos.y += uDriftY + uOriginY;

    /* The pointer does two things: it shoves grains out of the way, and
       it lights the ones it passes over. The second is what makes the
       field feel like it is watching. */
    vec2 toMouse = pos.xy - uMouse.xy;
    float md = length(toMouse);
    float push = smoothstep(2.7, 0.0, md);
    pos.xy += normalize(toMouse + vec2(0.0001)) * push * uMouseForce * 1.1;
    pos.z += push * uMouseForce * 0.35;

    float lit = smoothstep(2.1, 0.0, md) * uMouseGlow;

    // Intro: the field falls inward into its first shape.
    pos *= 1.0 + (1.0 - uIntro) * 3.0;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float size = mix(aSizeA, aSizeB, m);
    // A fast scroll fattens the grains into streaks.
    size *= 1.0 + uVelocity * 0.45 + transit * 0.3 + lit * 0.85;
    gl_PointSize = uSize * size * uPixelRatio * (44.0 / max(0.001, -mv.z));

    /* Colour is a straight blend. Everything situational — intro, depth,
       twinkle, the pointer light — rides on alpha, never on hue, or the
       palette drifts as you move. */
    vColor = mix(aColA, aColB, m) * uExposure * rim * (1.0 + lit * 2.2);

    float flicker = 0.72 + 0.28 * sin(uTime * (1.1 + aRand.y * 2.4) + aRand.z * 12.566);
    // Wide, because the veil and the braid legitimately run a long way back.
    float depthFade = smoothstep(-32.0, -3.0, mv.z);

    vAlpha = flicker * depthFade * uIntro * (1.0 + transit * 0.22 + lit * 0.6);
  }
`;

export const particleFragmentShader = /* glsl */ `
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    /* Two terms: a wide halo and a tight core. The pair is what makes a
       point read as a glowing grain rather than a blurry dot. */
    float f = 1.0 - d * 2.0;
    float halo = pow(f, 1.45) * 0.6;
    float core = pow(f, 6.0);

    /* The radial profile goes in the colour ONLY, never in the alpha as
       well. Three's AdditiveBlending is srcAlpha*src + dst, so whatever
       is written to alpha multiplies the colour on the way out — putting
       the profile in both squares it, turning every grain into a needle
       and costing about two thirds of the light in the frame. Alpha here
       carries the situational fades and nothing else. The sprite still
       has no hard edge, because both terms reach zero at f = 0. */
    gl_FragColor = vec4(vColor * (halo + core * 1.85), vAlpha);
  }
`;

/* ------------------------------------------------------------------ *
 * Motes — the slow dust that drifts behind the subject. Cheap, always
 * on, and parallaxed against the camera so the frame has depth even
 * when the cloud is holding still.
 * ------------------------------------------------------------------ */

export const moteVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uParallaxX;
  uniform float uParallaxY;

  attribute float aSize;
  attribute float aPhase;
  attribute float aRise;

  varying float vAlpha;

  void main() {
    vec3 p = position;
    // Nearer motes parallax further, which is the whole depth cue.
    p.x += uParallaxX * (0.4 + aSize * 0.5);
    p.y += uParallaxY * (0.4 + aSize * 0.5);
    // Slow upward drift, wrapped so the field never empties out.
    p.y = mod(p.y + uTime * aRise + 15.0, 30.0) - 15.0;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (26.0 / max(0.001, -mv.z));

    vAlpha = 0.3 + 0.7 * pow(abs(sin(uTime * 0.3 + aPhase)), 2.0);
  }
`;

export const moteFragmentShader = /* glsl */ `
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    // Same rule as the main cloud: profile in the colour, not in both.
    float a = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(vec3(0.72, 0.94, 0.9) * a, vAlpha);
  }
`;
