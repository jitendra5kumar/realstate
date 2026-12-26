import * as THREE from "three";

export type P2 = readonly [number, number];

/**
 * Collects quads and prisms into one BufferGeometry so a whole building costs
 * one draw call per material. UVs are in metres, which lets materials tile at
 * real scale. Outlines run so that x = sin t, z = cos t with t increasing.
 */
export class Geo {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private seed: number[] = [];
  private idx: number[] = [];
  /** Written to every vertex added after it is set. Drives per-building variation. */
  s = 0;

  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    this.seed.push(this.s);
    return this.pos.length / 3 - 1;
  }

  /** Box resting on y0, rotated about its own vertical axis. */
  box(cx: number, y0: number, cz: number, w: number, h: number, d: number, rot = 0) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const at = (x: number, z: number): [number, number] => [cx + x * c + z * s, cz - x * s + z * c];
    const hw = w / 2;
    const hd = d / 2;
    const ring: [number, number][] = [at(-hw, hd), at(hw, hd), at(hw, -hd), at(-hw, -hd)];
    this.prism(ring, y0, y0 + h, { sharp: true });
    return this;
  }

  prism(
    ring: readonly P2[],
    y0: number,
    y1: number,
    { top = true, bottom = true, side = true, sharp = false }: { top?: boolean; bottom?: boolean; side?: boolean; sharp?: boolean } = {},
  ) {
    const n = ring.length;
    if (side) {
      const en: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % n];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const l = Math.hypot(dx, dz) || 1;
        en.push([-dz / l, dx / l]);
      }
      let u = 0;
      for (let i = 0; i < n; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % n];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const smooth = (p: [number, number], q: [number, number]): [number, number] => {
          if (sharp || p[0] * q[0] + p[1] * q[1] < 0.75) return q;
          const x = p[0] + q[0];
          const z = p[1] + q[1];
          const m = Math.hypot(x, z);
          return [x / m, z / m];
        };
        const na = smooth(en[(i + n - 1) % n], en[i]);
        const nb = smooth(en[(i + 1) % n], en[i]);
        const v0 = this.vert(a[0], y0, a[1], na[0], 0, na[1], u, y0);
        this.vert(b[0], y0, b[1], nb[0], 0, nb[1], u + l, y0);
        this.vert(b[0], y1, b[1], nb[0], 0, nb[1], u + l, y1);
        this.vert(a[0], y1, a[1], na[0], 0, na[1], u, y1);
        this.idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
        u += l;
      }
    }
    if (top || bottom) {
      const pts = ring.map((p) => new THREE.Vector2(p[0], p[1]));
      const tris = THREE.ShapeUtils.triangulateShape(pts, []);
      const cap = (y: number, ny: 1 | -1) => {
        const o = this.pos.length / 3;
        for (const p of ring) this.vert(p[0], y, p[1], 0, ny, 0, p[0], p[1]);
        for (const [a, b, c] of tris) {
          const cross = (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x);
          // In the x/z plane a positive 2D cross product faces down.
          if (cross > 0 === (ny === 1)) this.idx.push(o + a, o + c, o + b);
          else this.idx.push(o + a, o + b, o + c);
        }
      };
      if (top) cap(y1, 1);
      if (bottom) cap(y0, -1);
    }
    return this;
  }

  /** Vertical-walled band between two outlines with equal point counts. */
  shell(ring: readonly P2[], y0: number, y1: number) {
    return this.prism(ring, y0, y1, { top: false, bottom: false });
  }

  get empty() {
    return this.idx.length === 0;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("aSeed", new THREE.Float32BufferAttribute(this.seed, 1));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Rounded rectangle outline, evenly sampled by angle. */
export function roundedRect(w: number, d: number, power = 5, n = 96): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const s = Math.sin(t);
    const c = Math.cos(t);
    const r = Math.pow(Math.pow(Math.abs(s), power) + Math.pow(Math.abs(c), power), -1 / power);
    out.push([(s * r * w) / 2, (c * r * d) / 2]);
  }
  return out;
}

export function offsetRing(ring: readonly P2[], by: number | ((i: number) => number)): [number, number][] {
  const n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n];
    const b = ring[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const k = typeof by === "number" ? by : by(i);
    return [p[0] + (-dz / l) * k, p[1] + (dx / l) * k];
  });
}

export const translateRing = (ring: readonly P2[], x: number, z: number): [number, number][] =>
  ring.map((p) => [p[0] + x, p[1] + z]);

/** Points spaced evenly along an outline, with the outward heading at each. */
export function alongRing(ring: readonly P2[], spacing: number) {
  const n = ring.length;
  const len: number[] = [0];
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    len.push(len[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = len[n];
  const count = Math.round(total / spacing);
  const out: { x: number; z: number; rot: number }[] = [];
  let i = 0;
  for (let k = 0; k < count; k++) {
    const s = (k / count) * total;
    while (len[i + 1] < s) i++;
    const a = ring[i];
    const b = ring[(i + 1) % n];
    const f = (s - len[i]) / (len[i + 1] - len[i] || 1);
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    out.push({ x: a[0] + dx * f, z: a[1] + dz * f, rot: Math.atan2(-dz, dx) });
  }
  return out;
}
