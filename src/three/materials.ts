import * as THREE from "three";

export type FacadeOptions = {
  roomWidth?: number;
  floorHeight?: number;
  /** Share of rooms with their lights on, 0 to 1. */
  lit?: number;
  glow?: number;
  tint?: THREE.ColorRepresentation;
  clip?: THREE.Plane[];
  yOffset?: number;
};

/**
 * Glass that shows real rooms behind it. Each window ray is intersected with a
 * virtual room box in the fragment shader, so interiors shift with the camera
 * the way they do behind real glazing, at no geometry cost.
 */
export function facadeMaterial(o: FacadeOptions = {}) {
  const uniforms = {
    uRoom: { value: new THREE.Vector3(o.roomWidth ?? 4.2, o.floorHeight ?? 3.4, 5.5) },
    uLit: { value: o.lit ?? 0.55 },
    uGlow: { value: o.glow ?? 1 },
    uY: { value: o.yOffset ?? 0 },
  };
  const m = new THREE.MeshStandardMaterial({
    color: o.tint ?? "#10161b",
    roughness: 0.07,
    metalness: 0.35,
    envMapIntensity: 1.25,
    clippingPlanes: o.clip ?? null,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aSeed;
        varying vec3 vFV; varying vec3 vFN; varying vec2 vFU; varying float vFS;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vFV = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        vFN = normal; vFU = uv; vFS = aSeed;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vFV; varying vec3 vFN; varying vec2 vFU; varying float vFS;
        uniform vec3 uRoom; uniform float uLit; uniform float uGlow; uniform float uY;
        float fh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec3 roomColor(vec2 fuv, vec3 V, vec3 N, float seed) {
          vec2 g = fuv / uRoom.xy;
          vec2 cell = floor(g);
          vec2 f = fract(g) * uRoom.xy;
          float r1 = fh(cell + seed * 1.37 + 0.5);
          float r2 = fh(cell * 1.7 + seed + 9.1);
          float r3 = fh(cell * 2.3 + seed + 3.7);
          vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
          vec3 rd = normalize(vec3(dot(V, T), V.y, max(-dot(V, N), 1e-3)));
          vec3 ro = vec3(f, 0.0);
          vec3 inv = 1.0 / (rd + vec3(1e-5));
          vec3 t = (step(vec3(0.0), rd) * uRoom - ro) * inv;
          float tm = min(t.x, min(t.y, t.z));
          vec3 hp = ro + rd * tm;
          vec3 warm = mix(vec3(1.0, 0.50, 0.19), vec3(1.0, 0.72, 0.42), r2);
          vec3 wall = mix(vec3(0.52, 0.47, 0.41), vec3(0.30, 0.26, 0.23), r3);
          vec3 c = wall;
          if (tm == t.y) c = rd.y > 0.0 ? vec3(0.82) : vec3(0.26, 0.17, 0.10);
          else if (tm == t.z) {
            float art = step(abs(hp.x - uRoom.x * (0.3 + 0.4 * r2)), 0.55) * step(abs(hp.y - 1.75), 0.42);
            c = mix(wall * 1.1, vec3(0.13, 0.12, 0.11) + 0.3 * r1, art);
          }
          // Lamp falloff from a ceiling fitting in the middle of the room.
          vec3 lp = vec3(uRoom.x * 0.5, uRoom.y * 0.86, uRoom.z * 0.45);
          float ld = length(hp - lp);
          c *= 0.35 + 2.4 / (1.0 + ld * ld * 0.55);
          // Furniture silhouettes on a plane halfway back.
          float tf = uRoom.z * 0.5 / rd.z;
          if (tf < tm) {
            vec3 fp = ro + rd * tf;
            float col = floor(fp.x / 0.7);
            float hgt = 0.35 + 0.75 * fh(vec2(col, cell.x * 3.1 + cell.y + seed));
            if (fp.y < hgt) c = vec3(0.10, 0.075, 0.055) * (1.0 + r2);
          }
          // Curtains drawn part way across some windows.
          float cw = uRoom.x * (0.10 + 0.34 * step(0.62, r3) * r2);
          float edge = min(f.x, uRoom.x - f.x);
          if (edge < cw) c = vec3(0.62, 0.54, 0.44) * (0.55 + 0.28 * sin(f.x * 26.0)) * (0.5 + 0.5 * f.y / uRoom.y);
          float on = step(r1, uLit);
          float level = on * mix(0.45, 1.0, r2) + (1.0 - on) * 0.012;
          vec3 near = c * warm * level;
          // Average out once a room is smaller than a couple of pixels.
          vec2 fw = fwidth(g);
          float far = smoothstep(0.35, 1.1, max(fw.x, fw.y));
          return mix(near, warm * level * 0.4, far);
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        if (abs(vFN.y) < 0.5) {
          vec3 fN = normalize(vFN);
          float fr = pow(1.0 - abs(dot(normalize(vFV), fN)), 4.0);
          totalEmissiveRadiance += roomColor(vec2(vFU.x, vFU.y - uY), vFV, fN, vFS) * uGlow * (1.0 - 0.75 * fr);
        }`,
      );
  };
  m.customProgramCacheKey = () => "facade";
  return Object.assign(m, { facade: uniforms });
}

export type StoneOptions = {
  color?: THREE.ColorRepresentation;
  roughness?: number;
  /** Warm light washing the undersides of terraces. */
  soffit?: number;
  clip?: THREE.Plane[];
};

/** Pale cast stone. Undersides pick up a warm wash from terrace downlights. */
export function stoneMaterial({ color = "#d9cfbf", roughness = 0.62, soffit = 0.4, clip }: StoneOptions = {}) {
  const uniforms = { uSoffit: { value: soffit } };
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, clippingPlanes: clip ?? null, side: clip ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vDown;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDown = step(normal.y, -0.5);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vDown; uniform float uSoffit;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.66, 0.36) * vDown * uSoffit;");
  };
  m.customProgramCacheKey = () => "stone";
  return Object.assign(m, { stone: uniforms });
}

export const bronze = (clip?: THREE.Plane[]) =>
  new THREE.MeshStandardMaterial({ color: "#a37b4e", metalness: 0.95, roughness: 0.34, envMapIntensity: 1.3, clippingPlanes: clip ?? null });

export const railGlass = (clip?: THREE.Plane[]) =>
  new THREE.MeshStandardMaterial({
    color: "#b9ccd2", metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.2,
    side: THREE.DoubleSide, depthWrite: false, clippingPlanes: clip ?? null,
  });

export const glow = (color: THREE.ColorRepresentation = "#ffc888", intensity = 2) =>
  new THREE.MeshStandardMaterial({ color: "#000", emissive: color, emissiveIntensity: intensity });
