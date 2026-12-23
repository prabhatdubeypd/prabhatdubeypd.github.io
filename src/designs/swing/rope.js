import * as THREE from "three";

const N = 40;
const UP = new THREE.Vector3(0, 1, 0);

/** The rope: perfectly straight while it is tight (it is the edge between the two sides), loose like cord when it is not. */
export default class Rope {
  group = new THREE.Group();
  pts = Array.from({ length: N + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
  r = 1.5;
  constructor() {
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }
  style({ color, radius, metal = 0 }, scale) {
    this.mesh.material.color.set(color);
    this.mesh.material.metalness = metal;
    this.mesh.material.roughness = metal ? 0.3 : 0.8;
    this.r = radius * scale;
  }
  update(P, A, L, dt, g, W, H) {
    const { pts } = this;
    if (L - Math.hypot(A.x - P.x, A.y - P.y) < 1.2) {
      pts.forEach((p, i) => { p.px = p.x; p.py = p.y; p.x = P.x + ((A.x - P.x) * i) / N; p.y = P.y + ((A.y - P.y) * i) / N; });
    } else {
      const h = Math.min(dt, 1 / 30), seg = L / N;
      for (let i = 1; i < N; i++) {
        const p = pts[i], vx = (p.x - p.px) * 0.97, vy = (p.y - p.py) * 0.97;
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g * 0.55 * h * h;
      }
      for (let k = 0; k < 20; k++) {
        pts[0].x = P.x; pts[0].y = P.y; pts[N].x = A.x; pts[N].y = A.y;
        for (let i = 0; i < N; i++) {
          const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
          if (d <= seg) continue;
          const f = (d - seg) / d / 2;
          a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
        }
      }
      pts[0].x = P.x; pts[0].y = P.y; pts[N].x = A.x; pts[N].y = A.y;
    }
    const [m, q, mid, dir, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[i + 1];
      dir.set(b.x - a.x, a.y - b.y, 0);
      const len = dir.length();
      if (len > 1e-4) dir.divideScalar(len); else dir.set(0, -1, 0);
      mid.set((a.x + b.x - W) / 2, (H - a.y - b.y) / 2, 0);
      m.compose(mid, q.setFromUnitVectors(UP, dir), size.set(this.r, len + this.r, this.r));
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
