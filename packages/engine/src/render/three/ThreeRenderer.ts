// packages/engine/src/render/three/ThreeRenderer.ts
import * as THREE from 'three';
import type {
  ICharacterConfig, IBodyPartConfig, BodySlot, IFollowConfig,
} from '../../core/interfaces/ICharacter';
import type { Skeleton } from '../../skeleton/Skeleton';
import type { ICharacterRenderer } from '../ICharacterRenderer';
import type { MeshProvider } from './providers/MeshProvider';

/**
 * Рендер-слой с ПЛОСКОЙ сценой: все части — прямые дети root.
 *
 * За счёт этого:
 *  1. Масштаб части НИКОГДА не наследуется от родителя — объект получает
 *     ровно свой scale из конфига (важно для моделей, подобранных вручную).
 *  2. Наследование позиции/поворота управляется полем follow части:
 *     undefined — как раньше (следует за parent),
 *     null      — свободная часть (parent только точка спавна),
 *     {target}  — «марионетка»: добровольная привязка к любому слоту.
 */
interface PartMeta {
  parent?: BodySlot;
  follow: IFollowConfig | null | undefined;
  /** Локальная rest-матрица (позиция + поворот из конфига, масштаб = 1). */
  restLocal: THREE.Matrix4;
  invRestLocal: THREE.Matrix4;
  /** Мировая матрица rest-позы (спавна) — считается по цепочке parent. */
  spawnWorld: THREE.Matrix4;
  restPos: THREE.Vector3;
}

const ONE = new THREE.Vector3(1, 1, 1);

export class ThreeRenderer implements ICharacterRenderer {
  readonly root = new THREE.Group();
  private objects = new Map<BodySlot, THREE.Object3D>();
  private meta = new Map<BodySlot, PartMeta>();
  /** Порядок обработки: зависимые части — после их целей. */
  private order: BodySlot[] = [];

  constructor(private readonly provider: MeshProvider) { }

  public build(config: ICharacterConfig): void {
    this.clearObjects();
    for (const p of config.bodyParts) this.attachPart(p);
    this.recomputeSpawns();
  }

  public replacePart(part: IBodyPartConfig): void {
    const old = this.objects.get(part.slot);
    if (old) {
      old.removeFromParent();
      this.provider.disposeObject(old);
      this.objects.delete(part.slot);
    }
    this.attachPart(part);
    this.recomputeSpawns();
  }

  /** Обновить rest-позу части (сдвигается точка спавна и дельты) без пересоздания объекта. */
  public updateRest(part: IBodyPartConfig): void {
    const m = this.meta.get(part.slot);
    if (!m) return;
    this.fillRest(m, part);
    this.recomputeSpawns();
  }

  public sync(skeleton: Skeleton): void {
    const world = new Map<BodySlot, THREE.Matrix4>();

    for (const slot of this.order) {
      const node = skeleton.get(slot);
      const obj = this.objects.get(slot);
      const m = this.meta.get(slot);
      if (!node || !obj || !m) continue;

      const qLocal = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(node.rotation.x, node.rotation.y, node.rotation.z, 'XYZ'),
      );
      const localPos = new THREE.Vector3(node.position.x, node.position.y, node.position.z);
      const local = new THREE.Matrix4().compose(localPos, qLocal, ONE);

      let worldM: THREE.Matrix4;

      if (m.follow === undefined) {
        // Как раньше: позиция и поворот наследуются от parent (виртуальная вложенность).
        const dep = this.followTargetOf(m);
        const parentWorld = dep ? world.get(dep) : undefined;
        worldM = parentWorld ? parentWorld.clone().multiply(local) : local;
      } else if (m.follow === null || (m.follow.position === false && m.follow.rotation === false)) {
        // Свободная часть: зафиксирована в точке спавна.
        worldM = m.spawnWorld.clone().multiply(m.invRestLocal).multiply(local);
      } else {
        const f = m.follow;
        const dep = this.followTargetOf(m);
        const target = f.target ?? dep;
        const tWorld = target ? world.get(target) : undefined;
        if (!tWorld) {
          worldM = m.spawnWorld.clone().multiply(m.invRestLocal).multiply(local);
        } else {
          const posFollow = f.position !== false;
          const rotFollow = f.rotation !== false;
          const tPos = new THREE.Vector3();
          const tQuat = new THREE.Quaternion();
          const tScale = new THREE.Vector3();
          tWorld.decompose(tPos, tQuat, tScale);
          if (posFollow && rotFollow) {
            // Полная привязка: как «вложенность», но без масштаба цели.
            worldM = tWorld.clone().multiply(local);
          } else if (posFollow) {
            // Следуем за перемещением цели, ориентация — своя.
            const shifted = localPos.clone().applyQuaternion(tQuat);
            worldM = new THREE.Matrix4().compose(tPos.add(shifted), qLocal, ONE);
          } else {
            // Следуем за поворотом цели, позиция — от точки спавна.
            const anchored = m.spawnWorld.clone().multiply(m.invRestLocal).multiply(local);
            const aPos = new THREE.Vector3();
            const aQuat = new THREE.Quaternion();
            const aScale = new THREE.Vector3();
            anchored.decompose(aPos, aQuat, aScale);
            worldM = new THREE.Matrix4().compose(aPos, tQuat.multiply(qLocal), ONE);
          }
        }
      }

      world.set(slot, worldM);

      const p = new THREE.Vector3();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3();
      worldM.decompose(p, q, s);
      obj.position.copy(p);
      obj.quaternion.copy(q);
      // Ключевое: масштаб — всегда собственный, без наследования.
      obj.scale.set(node.scale.x, node.scale.y, node.scale.z);
    }
  }

  /**
 * Локальные позиция/поворот части, при которых она окажется в заданной
 * мировой трансформации. Используется прямым манипулятором сцены.
 *  - follow === undefined: локал считается относительно текущего мира
 *    родителя (обычная иерархия, масштаб родителя не влияет — плоская сцена);
 *  - free/puppet: локал считается относительно точки спавна и rest-позы.
 */
  public localFromWorld(slot: BodySlot, world: THREE.Matrix4): {
    position: THREE.Vector3;
    quaternion: THREE.Quaternion;
  } | null {
    const m = this.meta.get(slot);
    if (!m) return null;
    const wp = new THREE.Vector3();
    const wq = new THREE.Quaternion();
    const ws = new THREE.Vector3();
    world.decompose(wp, wq, ws);

    if (m.follow === undefined) {
      const dep = this.followTargetOf(m);
      const pObj = dep ? this.objects.get(dep) : undefined;
      if (pObj) {
        pObj.updateWorldMatrix(true, false);
        const pp = new THREE.Vector3();
        const pq = new THREE.Quaternion();
        const ps = new THREE.Vector3();
        pObj.matrixWorld.decompose(pp, pq, ps);
        const rel = wp.clone().sub(pp).applyQuaternion(pq.clone().invert());
        return { position: rel, quaternion: wq.clone().premultiply(pq.clone().invert()) };
      }
      // Нет родителя — локал совпадает с миром.
      return { position: wp, quaternion: wq };
    }

    // free/puppet: worldM = spawnWorld * invRestLocal * local
    // ⇒ local = restLocal * inv(spawnWorld) * world
    const l = m.spawnWorld.clone().invert().multiply(world);
    const res = m.restLocal.clone().multiply(l);
    const lp = new THREE.Vector3();
    const lq = new THREE.Quaternion();
    const ls = new THREE.Vector3();
    res.decompose(lp, lq, ls);
    return { position: lp, quaternion: lq };
  }


  public getObject(slot: BodySlot): THREE.Object3D | undefined {
    return this.objects.get(slot);
  }

  public getRoot(): unknown {
    return this.root;
  }

  public dispose(): void {
    this.clearObjects();
  }

  // ===== internals =====

  private attachPart(part: IBodyPartConfig): void {
    const obj = this.provider.createObject(part);
    if (!obj) {
      console.warn('[ThreeRenderer] provider returned null for', part.slot);
      return;
    }
    obj.name = part.id;
    // Плоско, в корень: никакой вложенности — никакой передачи масштаба.
    this.root.add(obj);
    this.objects.set(part.slot, obj);
    const m: PartMeta = {
      parent: part.parent,
      follow: part.follow,
      restLocal: new THREE.Matrix4(),
      invRestLocal: new THREE.Matrix4(),
      spawnWorld: new THREE.Matrix4(),
      restPos: new THREE.Vector3(),
    };
    this.fillRest(m, part);
    this.meta.set(part.slot, m);
  }

  private fillRest(m: PartMeta, part: IBodyPartConfig): void {
    m.parent = part.parent;
    m.follow = part.follow;
    m.restPos.set(part.position.x, part.position.y, part.position.z);
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(part.rotation.x, part.rotation.y, part.rotation.z, 'XYZ'),
    );
    m.restLocal.compose(m.restPos, q, ONE);
    m.invRestLocal.copy(m.restLocal).invert();
  }

  /** Кого эта часть должна сопровождать (для порядка вычислений). */
  private followTargetOf(m: PartMeta): BodySlot | undefined {
    if (m.follow) {
      const t = m.follow.target ?? m.parent;
      if (t && this.objects.has(t)) return t;
    }
    if (m.parent && this.objects.has(m.parent)) return m.parent;
    return undefined;
  }

  /**
   * Порядок обхода (зависимые после целей) + мировые матрицы спавна:
   * rest-поза по цепочке parent, follow-режимы на спавн не влияют.
   */
  private recomputeSpawns(): void {
    // 1. Топологический порядок.
    const done = new Set<BodySlot>();
    const pending = [...this.objects.keys()];
    this.order = [];
    let progress = true;
    while (pending.length > 0 && progress) {
      progress = false;
      for (let i = 0; i < pending.length; i++) {
        const slot = pending[i];
        const m = this.meta.get(slot)!;
        const dep = m.follow === undefined
          ? (m.parent && this.objects.has(m.parent) ? m.parent : undefined)
          : m.follow
            ? (m.follow.target ?? m.parent)
            : undefined;
        if (dep && !done.has(dep) && this.objects.has(dep)) continue;
        this.order.push(slot);
        done.add(slot);
        pending.splice(i, 1);
        i--;
        progress = true;
      }
    }
    for (const slot of pending) this.order.push(slot); // циклы — в конец

    // 2. Спавн-миры: rest-композиция по цепочке parent.
    const spawn = new Map<BodySlot, THREE.Matrix4>();
    const visiting = new Set<BodySlot>();
    const resolve = (slot: BodySlot): THREE.Matrix4 => {
      const cached = spawn.get(slot);
      if (cached) return cached;
      const m = this.meta.get(slot)!;
      if (visiting.has(slot)) { // защита от цикла в parent-цепочке
        m.spawnWorld.copy(m.restLocal);
        spawn.set(slot, m.spawnWorld);
        return m.spawnWorld;
      }
      visiting.add(slot);
      if (m.parent && this.meta.has(m.parent)) {
        const parentSpawn = resolve(m.parent);
        m.spawnWorld.copy(parentSpawn).multiply(m.restLocal);
      } else {
        m.spawnWorld.copy(m.restLocal);
      }
      visiting.delete(slot);
      spawn.set(slot, m.spawnWorld);
      return m.spawnWorld;
    };
    for (const slot of this.order) resolve(slot);
  }

  private clearObjects(): void {
    for (const obj of this.objects.values()) {
      obj.removeFromParent();
      this.provider.disposeObject(obj);
    }
    this.objects.clear();
    this.meta.clear();
    this.order = [];
  }
}
