// packages/engine/src/core/config/normalize.ts
import {
  ICharacterConfig, IBodyPartConfig, BodySlot, MeshSource,
  EasingType, AnimationType, AnimationMode, IAnimationClipData, IAnimationFrameData,
  IFollowConfig,
} from '../interfaces/ICharacter';
import { migrateConfig, CURRENT_VERSION } from './migrate';

const DEFAULTS = {
  material: { color: '#cccccc', metalness: 0, roughness: 0.5 },
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

const VALID_SLOTS = new Set<string>(Object.values(BodySlot));

export function normalizeConfig(cfg: ICharacterConfig): ICharacterConfig {
  cfg = migrateConfig(cfg as any);
  return {
    version: CURRENT_VERSION,
    id: cfg.id,
    name: cfg.name,
    type: cfg.type,
    bodyParts: (cfg.bodyParts ?? []).map(normalizePart),
    animations: (cfg.animations ?? []).map(normalizeClip),
  };
}

function normalizePart(p: IBodyPartConfig): IBodyPartConfig {
  const anyP = p as any;
  return {
    id: p.id ?? `part_${p.slot}`,
    type: p.type ?? 'part',
    slot: p.slot as BodySlot,
    parent: p.parent as BodySlot | undefined,
    follow: normalizeFollow(anyP.follow),
    mesh: normalizeMesh(anyP.mesh ?? anyP.geometry),
    material: {
      color: p.material?.color ?? DEFAULTS.material.color,
      metalness: num(p.material?.metalness, DEFAULTS.material.metalness),
      roughness: num(p.material?.roughness, DEFAULTS.material.roughness),
    },
    position: vec3n(p.position, DEFAULTS.position),
    rotation: vec3n(p.rotation, DEFAULTS.rotation),
    scale:    vec3n(p.scale,    DEFAULTS.scale),
  };
}

function normalizeFollow(v: any): IFollowConfig | null | undefined {
  if (v === null) return null;
  if (v == null || typeof v !== 'object') return undefined;
  const target = typeof v.target === 'string' && VALID_SLOTS.has(v.target)
    ? (v.target as BodySlot)
    : undefined;
  return {
    target,
    position: v.position !== false,
    rotation: v.rotation !== false,
  };
}

function normalizeMesh(m: any): MeshSource {
  if (!m) return { kind: 'primitive', type: 'box', params: {} };
  if (m.kind === 'model') {
    return {
      kind: 'model',
      path: typeof m.path === 'string' ? m.path : '',
      nodeName: typeof m.nodeName === 'string' && m.nodeName ? m.nodeName : undefined,
      autoFit: m.autoFit === false ? false : true,
    };
  }
  const allowed = ['box', 'sphere', 'cylinder', 'capsule', 'torso', 'head'] as const;
  const type = allowed.includes(m.type) ? m.type : 'box';
  return { kind: 'primitive', type, params: normalizeParams(type, m.params ?? {}) };
}

function normalizeParams(type: string, params: Record<string, number>): Record<string, number> {
  switch (type) {
    case 'box':
      return {
        width:  num(params.width,  0.5),
        height: num(params.height, 0.5),
        depth:  num(params.depth,  0.5),
      };
    case 'sphere':
      return { radius: num(params.radius, 0.3) };
    case 'cylinder':
      return {
        radiusTop:    num(params.radiusTop,    0.2),
        radiusBottom: num(params.radiusBottom, 0.2),
        height:       num(params.height,       0.8),
      };
    case 'capsule':
      return {
        radius:         num(params.radius, 0.1),
        length:         num(params.length, 0.3),
        capSegments:    num(params.capSegments, 6),
        radialSegments: num(params.radialSegments, 16),
      };
    case 'torso':
      return {
        radiusTop:    num(params.radiusTop, 0.30),
        radiusBottom: num(params.radiusBottom, 0.24),
        height:       num(params.height, 0.55),
      };
    case 'head':
      return { radius: num(params.radius, 0.21) };
    default:
      return { ...params };
  }
}

function normalizeClip(a: any): IAnimationClipData {
  const mode: AnimationMode = a.mode === 'sequence' ? 'sequence' : 'timeline';

  const clip: IAnimationClipData = {
    id: a.id,
    name: a.name,
    type: a.type ?? AnimationType.CUSTOM,
    duration: Math.max(0.01, a.duration || 1),
    loop: !!a.loop,
    mode,
    tracks: (a.tracks ?? []).map((t: any) => ({
      target: t.target,
      property: t.property,
      keyframes: (t.keyframes ?? []).map((k: any) => ({
        time: Math.max(0, k.time || 0),
        value: {
          x: num(k.value?.x, 0),
          y: num(k.value?.y, 0),
          z: num(k.value?.z, 0),
        },
        easing: k.easing ?? EasingType.LINEAR,
      })),
    })),
    editor: a.editor ?? {},
    builtin: a.builtin,
  };

  if (mode === 'sequence') {
    clip.frames = (a.frames ?? []).map((f: any): IAnimationFrameData => ({
      duration: Math.max(0.01, f.duration || 0.2),
      pose: (f.pose ?? []).map((p: any) => ({
        slot: p.slot,
        position: vec3n(p.position, DEFAULTS.position),
        rotation: vec3n(p.rotation, DEFAULTS.rotation),
        scale:    vec3n(p.scale,    DEFAULTS.scale),
      })),
      thumbnail: f.thumbnail,
    }));
    clip.duration = clip.frames!.reduce((s, f) => s + f.duration, 0);
    if (clip.duration <= 0) clip.duration = 1;
  }

  return clip;
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function vec3n(v: any, fallback: { x: number; y: number; z: number }) {
  return {
    x: num(v?.x, fallback.x),
    y: num(v?.y, fallback.y),
    z: num(v?.z, fallback.z),
  };
}
