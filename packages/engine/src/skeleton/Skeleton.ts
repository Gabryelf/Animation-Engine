// packages/engine/src/skeleton/Skeleton.ts
import { IBodyPartConfig, BodySlot } from '../core/interfaces/ICharacter';
import type { Vec3 } from '../core/math/vec3';
import type { BodyPartAccessor } from '../animations/tracks/AnimationTrack';

/**
 * Узел скелета — чистые данные. Никакого three.js.
 * Анимация пишет сюда, рендер читает отсюда.
 */
export class SkeletonNode {
  readonly slot: BodySlot;
  parent?: BodySlot;
  readonly position: Vec3 = { x: 0, y: 0, z: 0 };
  readonly rotation: Vec3 = { x: 0, y: 0, z: 0 };
  readonly scale: Vec3 = { x: 1, y: 1, z: 1 };

  constructor(part: IBodyPartConfig) {
    this.slot = part.slot;
    this.parent = part.parent;
    this.setFromPart(part);
  }

  setFromPart(part: IBodyPartConfig): void {
    this.parent = part.parent;
    this.position.x = part.position.x; this.position.y = part.position.y; this.position.z = part.position.z;
    this.rotation.x = part.rotation.x; this.rotation.y = part.rotation.y; this.rotation.z = part.rotation.z;
    this.scale.x = part.scale.x; this.scale.y = part.scale.y; this.scale.z = part.scale.z;
  }

  getAccessor(): BodyPartAccessor {
    return {
      getPosition: () => ({ ...this.position }),
      getRotation: () => ({ ...this.rotation }),
      getScale: () => ({ ...this.scale }),
      setPosition: (v: Vec3) => { this.position.x = v.x; this.position.y = v.y; this.position.z = v.z; },
      setRotation: (v: Vec3) => { this.rotation.x = v.x; this.rotation.y = v.y; this.rotation.z = v.z; },
      setScale: (v: Vec3) => { this.scale.x = v.x; this.scale.y = v.y; this.scale.z = v.z; },
    };
  }
}

/**
 * Скелет персонажа: слот -> узел. Живёт без рендера и без сцены,
 * поэтому сериализуем и переносим между клиентом и сервером свободно.
 */
export class Skeleton {
  private readonly nodes = new Map<BodySlot, SkeletonNode>();

  constructor(parts: IBodyPartConfig[]) {
    for (const p of parts) this.applyPart(p);
  }

  /** Upsert части: обновляет трансформы существующего узла или создаёт новый. */
  applyPart(part: IBodyPartConfig): SkeletonNode {
    const existing = this.nodes.get(part.slot);
    if (existing) {
      existing.setFromPart(part);
      return existing;
    }
    const node = new SkeletonNode(part);
    this.nodes.set(part.slot, node);
    return node;
  }

  get(slot: BodySlot): SkeletonNode | undefined {
    return this.nodes.get(slot);
  }

  has(slot: BodySlot): boolean {
    return this.nodes.has(slot);
  }

  all(): SkeletonNode[] {
    return [...this.nodes.values()];
  }

  getAccessor(slot: BodySlot): BodyPartAccessor | undefined {
    return this.nodes.get(slot)?.getAccessor();
  }
}
