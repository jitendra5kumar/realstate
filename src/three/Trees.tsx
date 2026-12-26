"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "@/data/city";

export type Plant = { x: number; z: number; y?: number; s?: number };

function leafTexture(kind: "leaf" | "frond") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(kind === "leaf" ? 4 : 9);
  if (kind === "leaf") {
    for (let i = 0; i < 74; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 104;
      g.save();
      g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      g.rotate(r() * 6.3);
      const l = 40 + r() * 40;
      g.fillStyle = `hsl(${76 + r() * 24} ${26 + r() * 18}% ${l * 0.55}%)`;
      g.beginPath();
      g.ellipse(0, 0, 15 + r() * 7, 6 + r() * 3, 0, 0, 6.3);
      g.fill();
      g.restore();
    }
  } else {
    // Leaflets either side of a stem running up the texture.
    g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const y = 250 - i * 5.3;
      const l = 112 * Math.sin(Math.min(1, (i + 6) / 22) * 1.57) * (1 - Math.pow(i / 48, 4));
      for (const s of [-1, 1]) {
        g.strokeStyle = `hsl(${80 + r() * 16} 30% ${22 + r() * 18}%)`;
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(128, y);
        g.quadraticCurveTo(128 + s * l * 0.6, y - 16, 128 + s * l, y - 6 + r() * 10);
        g.stroke();
      }
    }
    g.strokeStyle = "#5c5a34";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(128, 256);
    g.lineTo(128, 6);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Broadleaf crown built from alpha-tested leaf cards with rounded normals. */
function broadleaf(cards: number) {
  const r = rng(21);
  const leaves: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const lobes = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * 6.28 + r();
    const k = i === 0 ? 0 : 1.5 + r() * 0.5;
    return new THREE.Vector3(Math.cos(a) * k, 5.1 + r() * 1.8 + (i === 0 ? 1.2 : 0), Math.sin(a) * k);
  });
  for (let i = 0; i < cards; i++) {
    const lobe = lobes[i % lobes.length];
    const dir = new THREE.Vector3(r() - 0.5, r() - 0.42, r() - 0.5).normalize();
    const p = lobe.clone().addScaledVector(dir, 1.1 + r() * 0.65);
    const size = 1.5 + r() * 0.9;
    const g = new THREE.PlaneGeometry(size, size);
    m.makeRotationFromEuler(e.set(r() * 3, r() * 6, r() * 3)).setPosition(p);
    g.applyMatrix4(m);
    const n = p.clone().sub(new THREE.Vector3(0, 4.6, 0)).normalize();
    const nor = g.attributes.normal as THREE.BufferAttribute;
    for (let v = 0; v < 4; v++) nor.setXYZ(v, n.x, n.y, n.z);
    leaves.push(g);
  }
  const trunk: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.11, 0.2, 4.4, 7).translate(0, 2.2, 0)];
  for (const l of lobes.slice(1)) {
    const from = new THREE.Vector3(0, 3.1, 0);
    const d = l.clone().sub(from);
    const b = new THREE.CylinderGeometry(0.03, 0.09, d.length(), 5).translate(0, d.length() / 2, 0);
    b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(0, 3.1, 0);
    trunk.push(b);
  }
  return { leaves: mergeGeometries(leaves)!, trunk: mergeGeometries(trunk)! };
}

function palm() {
  const r = rng(33);
  const fronds: THREE.BufferGeometry[] = [];
  const H = 8.4;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 * 2.618;
    const lift = 0.95 - (i / 22) * 1.25;
    const len = 3.5 + r() * 0.7;
    const g = new THREE.PlaneGeometry(1.7, len, 2, 7).translate(0, len / 2, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v);
      const t = p.getY(v) / len;
      const out = Math.sin(Math.min(1, t * 1.05) * 1.5) * len * 0.82;
      const up = lift * t * 2.4 - t * t * 2.7;
      p.setXYZ(v, x, up - Math.abs(x) * 0.42, out);
    }
    g.computeVertexNormals();
    fronds.push(g.rotateY(a).translate(0, H, 0));
  }
  const trunk = new THREE.CylinderGeometry(0.15, 0.25, H, 8, 14).translate(0, H / 2, 0);
  const tp = trunk.attributes.position as THREE.BufferAttribute;
  for (let v = 0; v < tp.count; v++) {
    const ring = 1 + 0.09 * (Math.round((tp.getY(v) / H) * 14) % 2);
    tp.setX(v, tp.getX(v) * ring);
    tp.setZ(v, tp.getZ(v) * ring);
  }
  trunk.computeVertexNormals();
  return { leaves: mergeGeometries(fronds)!, trunk };
}

export function Trees({ kind, plants, detail = 1, shadows = true }: { kind: "broadleaf" | "palm"; plants: Plant[]; detail?: number; shadows?: boolean }) {
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const res = useMemo(() => {
    const geo = kind === "palm" ? palm() : broadleaf(Math.round(230 * detail));
    const map = leafTexture(kind === "palm" ? "frond" : "leaf");
    return {
      ...geo,
      map,
      leafMat: new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, color: "#d6dcb6" }),
      trunkMat: new THREE.MeshStandardMaterial({ color: "#6a5844", roughness: 0.95 }),
    };
  }, [kind, detail]);
  useEffect(() => () => Object.values(res).forEach((x) => x.dispose()), [res]);
  useLayoutEffect(() => {
    const r = rng(plants.length + 3);
    const o = new THREE.Object3D();
    plants.forEach((p, i) => {
      o.position.set(p.x, p.y ?? 0, p.z);
      o.rotation.set((r() - 0.5) * 0.08, r() * 6.28, (r() - 0.5) * 0.08);
      o.scale.setScalar((p.s ?? 1) * (0.85 + r() * 0.3));
      o.updateMatrix();
      leafRef.current!.setMatrixAt(i, o.matrix);
      trunkRef.current!.setMatrixAt(i, o.matrix);
    });
    for (const m of [leafRef.current!, trunkRef.current!]) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [plants]);
  return (
    <>
      <instancedMesh ref={leafRef} args={[res.leaves, res.leafMat, plants.length]} castShadow={shadows} receiveShadow={shadows} />
      <instancedMesh ref={trunkRef} args={[res.trunk, res.trunkMat, plants.length]} castShadow={shadows} />
    </>
  );
}
