// packages/engine/src/render/three/ThreeRenderer.ts
import * as THREE from 'three';
import type { ICharacterConfig, IBodyPartConfig, BodySlot } from '../../core/interfaces/ICharacter';
import type { Skeleton } from '../../skeleton/Skeleton';
import type { ICharacterRenderer } from '../ICharacterRenderer';
import type { MeshProvider } from './providers/MeshProvider';

export class ThreeRenderer implements ICharacterRenderer {
  readonly root = new THREE.Group();
  private objects = new Map<BodySlot, THREE.Object3D>();

  constructor(private readonly provider: MeshProvider) {}

  public build(config: ICharacterConfig): void {
    this.clearObjects();

    const pending = [...config.bodyParts];
    let progress = true;

    while (pending.length > 0 && progress) {
      progress = false;
      for (let i = 0; i < pending.length; i++) {
        const p = pending[i];
        if (p.parent && !this.objects.has(p.parent)) continue;
        this.attachPart(p);
        pending.splice(i, 1);
        i--;
        progress = true;
      }
    }

    // Сироты (parent не найден) — в корень. Логируем, чтобы видеть проблему.
    for (const p of pending) {
      console.warn('[ThreeRenderer] orphan part (parent not found):', p.slot, 'parent=', p.parent);
      this.attachPart(p);
    }
  }

  public replacePart(part: IBodyPartConfig): void {
    const old = this.objects.get(part.slot);
    if (old) {
      old.removeFromParent();
      this.provider.disposeObject(old);
      this.objects.delete(part.slot);
    }
    this.attachPart(part);
  }

  private attachPart(part: IBodyPartConfig): void {
    const obj = this.provider.createObject(part);
    if (!obj) {
      console.warn('[ThreeRenderer] provider returned null for', part.slot);
      return;
    }
    obj.name = part.id;
    this.objects.set(part.slot, obj);

    const parentObj = (part.parent ? this.objects.get(part.parent) : undefined) ?? this.root;
    if (part.parent && !this.objects.has(part.parent)) {
      console.warn('[ThreeRenderer] parent missing, falling back to root:', part.slot, '→', part.parent);
    }
    parentObj.add(obj);

    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const c = new THREE.Vector3();
    box.getCenter(c);
    console.log('[ThreeRenderer] attach', part.slot, 'parent=', part.parent ?? 'root', 'worldCenter=', c.x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2));
  }

  public sync(skeleton: Skeleton): void {
    for (const node of skeleton.all()) {
      const obj = this.objects.get(node.slot);
      if (!obj) continue;
      obj.position.set(node.position.x, node.position.y, node.position.z);
      obj.rotation.set(node.rotation.x, node.rotation.y, node.rotation.z);
      obj.scale.set(node.scale.x, node.scale.y, node.scale.z);
    }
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

  private clearObjects(): void {
    for (const obj of this.objects.values()) {
      obj.removeFromParent();
      this.provider.disposeObject(obj);
    }
    this.objects.clear();
  }
}