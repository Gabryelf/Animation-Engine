// packages/engine/src/core/math/vec3.ts
export interface Vec3 { x: number; y: number; z: number; }

export const ZERO: Readonly<Vec3> = Object.freeze({ x: 0, y: 0, z: 0 });
export const ONE: Readonly<Vec3> = Object.freeze({ x: 1, y: 1, z: 1 });

export function vec3(x = 0, y = 0, z = 0): Vec3 { return { x, y, z }; }

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec3(a: Vec3, b: Vec3, t: number, out: Vec3 = vec3()): Vec3 {
  out.x = lerp(a.x, b.x, t);
  out.y = lerp(a.y, b.y, t);
  out.z = lerp(a.z, b.z, t);
  return out;
}

export function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

export function approxEqual(a: number, b: number, eps = 1e-6): boolean {
  return Math.abs(a - b) < eps;
}
