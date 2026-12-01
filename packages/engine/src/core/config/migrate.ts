// packages/engine/src/core/config/migrate.ts
import { ICharacterConfig, BodySlot } from '../interfaces/ICharacter';
import { findMissingHumanoidSlots, makePartFromTemplate, DEFAULT_PARENT } from './bodyPartDefaults';

export const CURRENT_VERSION = 3;

const VALID_SLOTS = new Set<string>(Object.values(BodySlot));

const TRACK_SLOT_MAP: Record<string, BodySlot> = {
  left_arm: BodySlot.LEFT_UPPER_ARM,
  right_arm: BodySlot.RIGHT_UPPER_ARM,
  left_leg: BodySlot.LEFT_THIGH,
  right_leg: BodySlot.RIGHT_THIGH,
};

export function migrateConfig(cfg: ICharacterConfig): ICharacterConfig {
  let from: number = (cfg as any).version ?? 1;

  if (from < 2) cfg = migrateV1toV2(cfg);
  if (from < 3) cfg = migrateV2toV3(cfg);

  // Всегда восстанавливаем parent, если он потерян — даже для актуальной версии.
  // Это нужно, потому что старые конфиги (уже помеченные version=3) могли
  // содержать bodyParts с parent=null из-за багов редактора.
  cfg = repairParents(cfg);

  (cfg as any).version = CURRENT_VERSION;
  return cfg;
}

function repairParents(cfg: ICharacterConfig): ICharacterConfig {
  if (cfg.type !== 'humanoid') return cfg;
  for (const part of cfg.bodyParts) {
    if (!part.parent && DEFAULT_PARENT[part.slot]) {
      part.parent = DEFAULT_PARENT[part.slot];
    }
  }
  return cfg;
}

function migrateV1toV2(cfg: ICharacterConfig): ICharacterConfig {
  if (cfg.type !== 'humanoid') return cfg;

  cfg.bodyParts = cfg.bodyParts.filter((p) => VALID_SLOTS.has(p.slot));

  for (const slot of findMissingHumanoidSlots(cfg)) {
    const part = makePartFromTemplate(slot);
    if (part) cfg.bodyParts.push(part);
  }

  for (const clip of cfg.animations ?? []) {
    for (const track of clip.tracks ?? []) {
      const mapped = TRACK_SLOT_MAP[track.target as string];
      if (mapped) (track as any).target = mapped;
    }
    clip.tracks = (clip.tracks ?? []).filter((t) => VALID_SLOTS.has(t.target as string));
  }

  return cfg;
}

function migrateV2toV3(cfg: ICharacterConfig): ICharacterConfig {
  for (const part of cfg.bodyParts as any[]) {
    if (!part.mesh && part.geometry) {
      const geoType = part.geometry.type;
      const keep = ['box', 'sphere', 'cylinder', 'capsule', 'torso', 'head'].includes(geoType);
      const type = keep ? geoType : 'box';
      part.mesh = { kind: 'primitive', type, params: { ...(part.geometry.params ?? {}) } };
      delete part.geometry;
    }
  }
  return cfg;
}