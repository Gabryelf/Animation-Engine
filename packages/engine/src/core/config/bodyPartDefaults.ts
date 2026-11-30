// packages/engine/src/core/config/bodyPartDefaults.ts
import { IBodyPartConfig, BodySlot, MeshSource, ICharacterConfig, Vec3 } from '../interfaces/ICharacter';

interface PartTemplate {
  type: string;
  mesh: MeshSource;
  material: IBodyPartConfig['material'];
  position: Vec3;
  scale?: Vec3;
}

const prim = (type: 'box' | 'sphere' | 'cylinder', params: Record<string, number>): MeshSource =>
  ({ kind: 'primitive', type, params });

const SKIN = '#ffdbac';
const CLOTH = '#2c3e50';
const SHOE = '#1a1f2a';

const templates: Record<string, PartTemplate> = {
  [BodySlot.HIPS]: {
    type: 'hips',
    mesh: prim('box', { width: 0.6, height: 0.3, depth: 0.35 }),
    material: { color: CLOTH },
    position: { x: 0, y: 1.0, z: 0 },
  },
  [BodySlot.TORSO]: {
    type: 'torso',
    mesh: prim('box', { width: 0.8, height: 1.0, depth: 0.4 }),
    material: { color: '#4a90e2' },
    position: { x: 0, y: 0.65, z: 0 },
  },
  [BodySlot.NECK]: {
    type: 'neck',
    mesh: prim('cylinder', { radiusTop: 0.08, radiusBottom: 0.1, height: 0.12 }),
    material: { color: SKIN },
    position: { x: 0, y: 0.56, z: 0 },
  },
  [BodySlot.HEAD]: {
    type: 'head',
    mesh: prim('sphere', { radius: 0.22 }),
    material: { color: SKIN },
    position: { x: 0, y: 0.30, z: 0 },
    scale: { x: 1, y: 1.1, z: 1 },
  },
  [BodySlot.LEFT_UPPER_ARM]: {
    type: 'upper_arm',
    mesh: prim('cylinder', { radiusTop: 0.09, radiusBottom: 0.08, height: 0.4 }),
    material: { color: SKIN },
    position: { x: -0.5, y: 0.35, z: 0 },
  },
  [BodySlot.LEFT_FOREARM]: {
    type: 'forearm',
    mesh: prim('cylinder', { radiusTop: 0.07, radiusBottom: 0.06, height: 0.35 }),
    material: { color: SKIN },
    position: { x: 0, y: -0.375, z: 0 },
  },
  [BodySlot.LEFT_HAND]: {
    type: 'hand',
    mesh: prim('sphere', { radius: 0.09 }),
    material: { color: SKIN },
    position: { x: 0, y: -0.265, z: 0 },
  },
  [BodySlot.RIGHT_UPPER_ARM]: {
    type: 'upper_arm',
    mesh: prim('cylinder', { radiusTop: 0.09, radiusBottom: 0.08, height: 0.4 }),
    material: { color: SKIN },
    position: { x: 0.5, y: 0.35, z: 0 },
  },
  [BodySlot.RIGHT_FOREARM]: {
    type: 'forearm',
    mesh: prim('cylinder', { radiusTop: 0.07, radiusBottom: 0.06, height: 0.35 }),
    material: { color: SKIN },
    position: { x: 0, y: -0.375, z: 0 },
  },
  [BodySlot.RIGHT_HAND]: {
    type: 'hand',
    mesh: prim('sphere', { radius: 0.09 }),
    material: { color: SKIN },
    position: { x: 0, y: -0.265, z: 0 },
  },
  [BodySlot.LEFT_THIGH]: {
    type: 'thigh',
    mesh: prim('cylinder', { radiusTop: 0.12, radiusBottom: 0.1, height: 0.5 }),
    material: { color: CLOTH },
    position: { x: -0.18, y: -0.4, z: 0 },
  },
  [BodySlot.LEFT_SHIN]: {
    type: 'shin',
    mesh: prim('cylinder', { radiusTop: 0.09, radiusBottom: 0.07, height: 0.45 }),
    material: { color: CLOTH },
    position: { x: 0, y: -0.475, z: 0 },
  },
  [BodySlot.LEFT_FOOT]: {
    type: 'foot',
    mesh: prim('box', { width: 0.16, height: 0.1, depth: 0.3 }),
    material: { color: SHOE },
    position: { x: 0, y: -0.275, z: 0.07 },
  },
  [BodySlot.RIGHT_THIGH]: {
    type: 'thigh',
    mesh: prim('cylinder', { radiusTop: 0.12, radiusBottom: 0.1, height: 0.5 }),
    material: { color: CLOTH },
    position: { x: 0.18, y: -0.4, z: 0 },
  },
  [BodySlot.RIGHT_SHIN]: {
    type: 'shin',
    mesh: prim('cylinder', { radiusTop: 0.09, radiusBottom: 0.07, height: 0.45 }),
    material: { color: CLOTH },
    position: { x: 0, y: -0.475, z: 0 },
  },
  [BodySlot.RIGHT_FOOT]: {
    type: 'foot',
    mesh: prim('box', { width: 0.16, height: 0.1, depth: 0.3 }),
    material: { color: SHOE },
    position: { x: 0, y: -0.275, z: 0.07 },
  },
};

export const DEFAULT_PARENT: Partial<Record<BodySlot, BodySlot>> = {
  [BodySlot.TORSO]: BodySlot.HIPS,
  [BodySlot.NECK]: BodySlot.TORSO,
  [BodySlot.HEAD]: BodySlot.NECK,
  [BodySlot.LEFT_UPPER_ARM]: BodySlot.TORSO,
  [BodySlot.LEFT_FOREARM]: BodySlot.LEFT_UPPER_ARM,
  [BodySlot.LEFT_HAND]: BodySlot.LEFT_FOREARM,
  [BodySlot.RIGHT_UPPER_ARM]: BodySlot.TORSO,
  [BodySlot.RIGHT_FOREARM]: BodySlot.RIGHT_UPPER_ARM,
  [BodySlot.RIGHT_HAND]: BodySlot.RIGHT_FOREARM,
  [BodySlot.LEFT_THIGH]: BodySlot.HIPS,
  [BodySlot.LEFT_SHIN]: BodySlot.LEFT_THIGH,
  [BodySlot.LEFT_FOOT]: BodySlot.LEFT_SHIN,
  [BodySlot.RIGHT_THIGH]: BodySlot.HIPS,
  [BodySlot.RIGHT_SHIN]: BodySlot.RIGHT_THIGH,
  [BodySlot.RIGHT_FOOT]: BodySlot.RIGHT_SHIN,
};

export function makePartFromTemplate(slot: BodySlot): IBodyPartConfig | null {
  const t = templates[slot];
  if (!t) return null;
  return {
    id: `${t.type}_${slot}`,
    type: t.type,
    slot,
    parent: DEFAULT_PARENT[slot],
    mesh:
      t.mesh.kind === 'primitive'
        ? { kind: 'primitive', type: t.mesh.type, params: { ...t.mesh.params } }
        : { kind: 'model', path: t.mesh.path, nodeName: t.mesh.nodeName },
    material: { ...t.material },
    position: { ...t.position },
    rotation: { x: 0, y: 0, z: 0 },
    scale: t.scale ? { ...t.scale } : { x: 1, y: 1, z: 1 },
  };
}

export const HUMANOID_REQUIRED_SLOTS: BodySlot[] = [
  BodySlot.HIPS,
  BodySlot.TORSO,
  BodySlot.NECK,
  BodySlot.HEAD,
  BodySlot.LEFT_UPPER_ARM, BodySlot.LEFT_FOREARM, BodySlot.LEFT_HAND,
  BodySlot.RIGHT_UPPER_ARM, BodySlot.RIGHT_FOREARM, BodySlot.RIGHT_HAND,
  BodySlot.LEFT_THIGH, BodySlot.LEFT_SHIN, BodySlot.LEFT_FOOT,
  BodySlot.RIGHT_THIGH, BodySlot.RIGHT_SHIN, BodySlot.RIGHT_FOOT,
];

export function findMissingHumanoidSlots(config: ICharacterConfig): BodySlot[] {
  const have = new Set(config.bodyParts.map((p) => p.slot));
  return HUMANOID_REQUIRED_SLOTS.filter((s) => !have.has(s));
}
