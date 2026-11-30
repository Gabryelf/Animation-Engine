// packages/engine/src/core/config/migrate.ts
import { ICharacterConfig, BodySlot } from '../interfaces/ICharacter';
import { findMissingHumanoidSlots, makePartFromTemplate } from './bodyPartDefaults';

export const CURRENT_VERSION = 3;

const VALID_SLOTS = new Set<string>(Object.values(BodySlot));

/** v1 → v2: переименование target-слотов в треках. */
const TRACK_SLOT_MAP: Record<string, BodySlot> = {
  left_arm: BodySlot.LEFT_UPPER_ARM,
  right_arm: BodySlot.RIGHT_UPPER_ARM,
  left_leg: BodySlot.LEFT_THIGH,
  right_leg: BodySlot.RIGHT_THIGH,
};

export function migrateConfig(cfg: ICharacterConfig): ICharacterConfig {
  let from: number = (cfg as any).version ?? 1;
  if (from >= CURRENT_VERSION) return cfg;
  if (from < 2) cfg = migrateV1toV2(cfg);
  if (from < 3) cfg = migrateV2toV3(cfg);
  (cfg as any).version = CURRENT_VERSION;
  return cfg;
}

function migrateV1toV2(cfg: ICharacterConfig): ICharacterConfig {
  if (cfg.type !== 'humanoid') return cfg;
  // 1. Части: убрать невалидные слоты, добавить недостающие.
  cfg.bodyParts = cfg.bodyParts.filter((p) => VALID_SLOTS.has(p.slot));
  for (const slot of findMissingHumanoidSlots(cfg)) {
    const part = makePartFromTemplate(slot);
    if (part) cfg.bodyParts.push(part);
  }
  // 2. Анимации: переименовать target по маппингу, выкинуть невалидные.
  for (const clip of cfg.animations ?? []) {
    for (const track of clip.tracks ?? []) {
      const mapped = TRACK_SLOT_MAP[track.target as string];
      if (mapped) (track as any).target = mapped;
    }
    clip.tracks = (clip.tracks ?? []).filter((t) => VALID_SLOTS.has(t.target as string));
  }
  return cfg;
}

/** v2 → v3: geometry → mesh. */
function migrateV2toV3(cfg: ICharacterConfig): ICharacterConfig {
  for (const part of cfg.bodyParts as any[]) {
    if (!part.mesh && part.geometry) {
      const geoType = part.geometry.type;
      const type = geoType === 'sphere' || geoType === 'cylinder' ? geoType : 'box';
      part.mesh = { kind: 'primitive', type, params: { ...(part.geometry.params ?? {}) } };
      delete part.geometry;
    }
  }
  return cfg;
}
