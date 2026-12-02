// packages/editor/src/viewport/SceneManipulator.ts
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import type { BodySlot } from '@anim/engine';
import type { EditorState } from '../state/EditorState';
import type { Viewport } from './Viewport';

type Mode = 'translate' | 'rotate' | 'scale';

const BTN =
  'background:#242832;border:1px solid #3a4150;color:#e8eaed;padding:5px 10px;' +
  'border-radius:6px;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;gap:6px;';
const BTN_ACTIVE =
  'background:#2e4a7a;border:1px solid #3a6ec7;color:#cfe4ff;padding:5px 10px;' +
  'border-radius:6px;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;gap:6px;';

/**
 * Прямое манипулирование частью на сцене:
 *  - клик по модели выбирает часть (raycast) и показывает тулбар;
 *  - три кнопки включают гизмо TransformControls: Move / Rotate / Scale;
 *  - изменение гизмо конвертируется в локальные position/rotation/scale
 *    конфига части (мировая → локальная — через ThreeRenderer.localFromWorld).
 *
 * Порядок при отпускании кнопки мыши важен:
 *   1) финальная запись конфига из текущего состояния объекта;
 *   2) только потом снимается пауза апдейта — и скелет получает новые значения
 *      ДО того, как рендер успеет перезаписать объект из старых данных.
 */
export class SceneManipulator {
  readonly root: HTMLElement;

  private tc: TransformControls;
  private gizmoObj: THREE.Object3D;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private mode: Mode | null = null;
  private activeSlot: BodySlot | null = null;

  private label: HTMLElement;
  private btns: Partial<Record<Mode, HTMLButtonElement>> = {};

  private downX = 0;
  private downY = 0;
  private downTime = 0;
  private wasDragging = false;
  private unsubState: (() => void) | null = null;

  constructor(
    private readonly viewport: Viewport,
    private readonly state: EditorState,
  ) {
    // Плавающий тулбар над вьюпортом.
    this.root = document.createElement('div');
    this.root.style.cssText =
      'position:absolute;top:12px;left:50%;transform:translateX(-50%);display:none;gap:6px;' +
      'align-items:center;background:rgba(30,34,41,.9);padding:6px 8px;border-radius:8px;' +
      'backdrop-filter:blur(6px);z-index:6;';
    this.label = document.createElement('div');
    this.label.style.cssText =
      'font:12px system-ui;color:#9fd4ff;margin-right:4px;max-width:170px;' +
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    this.root.appendChild(this.label);

    // Гизмо TransformControls. Совместимость: в новых версиях three гизмо
    // — отдельный helper (getHelper()), в старых — сам контрол.
    this.tc = new TransformControls(viewport.camera, viewport.renderer.domElement);
    const anyTc = this.tc as any;
    this.gizmoObj =
      typeof anyTc.getHelper === 'function'
        ? (anyTc.getHelper() as THREE.Object3D)
        : (this.tc as unknown as THREE.Object3D);
    this.tc.size = 0.9;
    viewport.scene.add(this.gizmoObj);

    this.tc.addEventListener('dragging-changed', (e) => {
      const dragging = (e as any).value as boolean;
      this.wasDragging = dragging || this.wasDragging;
      if (!dragging) {
        // Конец перетаскивания: сначала фиксируем конфиг из объекта,
        // затем снимаем паузу (внутри setDragPaused(false) доск происходит синк).
        this.applyGizmoToState();
      }
      viewport.setDragPaused(dragging);
    });
    this.tc.addEventListener('objectChange', () => this.applyGizmoToState());

    this.buildButtons();

    // Клик по модели = выбор части (отличаем от вращения камеры орбитой).
    const dom = viewport.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.downTime = performance.now();
    });
    dom.addEventListener('pointerup', (e) => {
      if (this.wasDragging) { this.wasDragging = false; return; } // это был драг гизмо
      const dx = e.clientX - this.downX;
      const dy = e.clientY - this.downY;
      if (Math.hypot(dx, dy) > 6 || performance.now() - this.downTime > 400) return;
      this.pick(e);
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.setMode(null);
    });

    this.unsubState = state.subscribe(() => this.syncWithState());
    this.syncWithState();
  }

  public dispose() {
    this.unsubState?.();
    this.tc.detach();
    this.gizmoObj.removeFromParent();
    (this.tc as any).dispose?.();
  }

  /** Перепривязать гизмо/тулбар (после пересборки персонажа объекты меняются). */
  public refresh() {
    this.syncWithState();
  }

  // ===== выбор части кликом =====

  private pick(e: PointerEvent) {
    const dom = this.viewport.renderer.domElement;
    const rect = dom.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.viewport.camera);

    const rootObj = this.viewport.character?.renderer.getRoot() as THREE.Object3D | undefined;
    if (!rootObj) return;
    const hits = this.raycaster.intersectObject(rootObj, true);
    const slot = hits.length ? this.slotOfObject(hits[0].object) : null;
    if (slot) {
      this.activeSlot = slot;
      this.state.selectSlot(slot);
      this.show();
    } else if (!this.mode) {
      // Клик мимо модели — спрятать тулбар (гизмо не трогаем, чтобы не терять режим).
      this.activeSlot = null;
      this.hide();
    }
  }

  private slotOfObject(o: THREE.Object3D): BodySlot | null {
    for (const p of this.state.getConfig().bodyParts) {
      const obj = (this.viewport.character.renderer as any).getObject(p.slot) as THREE.Object3D | undefined;
      if (!obj) continue;
      let cur: THREE.Object3D | null = o;
      while (cur) {
        if (cur === obj) return p.slot;
        cur = cur.parent;
      }
    }
    return null;
  }

  // ===== кнопки и гизмо =====

  private buildButtons() {
    const mk = (mode: Mode, icon: string, text: string, title: string) => {
      const b = document.createElement('button');
      b.innerHTML = `<i class="${icon}"></i> ${text}`;
      b.title = title;
      b.style.cssText = BTN;
      b.addEventListener('click', () => this.setMode(this.mode === mode ? null : mode));
      this.btns[mode] = b;
      this.root.appendChild(b);
    };
    mk('translate', 'fa-solid fa-up-down-left-right', 'Move', 'Перемещение части (гизмо)');
    mk('rotate', 'fa-solid fa-rotate', 'Rotate', 'Поворот части (гизмо)');
    mk('scale', 'fa-solid fa-up-right-and-down-left-from-center', 'Scale', 'Масштаб части (гизмо)');
  }

  private refreshButtons() {
    for (const [mode, b] of Object.entries(this.btns) as [Mode, HTMLButtonElement][]) {
      b.style.cssText = this.mode === mode ? BTN_ACTIVE : BTN;
    }
  }

  public setMode(mode: Mode | null) {
    this.mode = mode;
    const obj = this.getObjectFor(this.activeSlot);
    if (!mode || !obj) {
      this.tc.detach();
    } else {
      this.tc.setMode(mode);
      this.tc.setSpace(mode === 'translate' ? 'world' : 'local');
      this.tc.attach(obj);
    }
    this.refreshButtons();
  }

  private getObjectFor(slot: BodySlot | null): THREE.Object3D | undefined {
    if (!slot || !this.viewport.character) return undefined;
    return (this.viewport.character.renderer as any).getObject(slot) as THREE.Object3D | undefined;
  }

  /** Гизмо изменило объект → пересчитать мировую трансформацию в локальную и записать в конфиг. */
  private applyGizmoToState() {
    const slot = this.activeSlot;
    if (!slot) return;
    const obj = this.getObjectFor(slot);
    if (!obj) return;
    obj.updateWorldMatrix(true, false);
    const renderer = this.viewport.character.renderer as any;
    const local = typeof renderer.localFromWorld === 'function'
      ? renderer.localFromWorld(slot, obj.matrixWorld)
      : null;
    this.state.patchPart(slot, (p) => {
      if (local) {
        p.position = { x: local.position.x, y: local.position.y, z: local.position.z };
        const e = new THREE.Euler().setFromQuaternion(local.quaternion, 'XYZ');
        p.rotation = { x: e.x, y: e.y, z: e.z };
      }
      p.scale = { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z };
    }, false);
  }

  // ===== синхронизация с EditorState =====

  private syncWithState() {
    const sel = this.state.getSelectedSlot();
    if (sel !== this.activeSlot) {
      this.activeSlot = sel;
      if (sel) this.show(); else this.hide();
    }
    if (!this.activeSlot) return;
    this.label.textContent = this.activeSlot;
    if (this.mode) {
      // Объект мог быть пересобран (rebuildAll) — перепривязываем гизмо.
      const obj = this.getObjectFor(this.activeSlot);
      const cur = (this.tc as any).object as THREE.Object3D | undefined;
      if (obj && cur !== obj) {
        this.tc.setMode(this.mode);
        this.tc.setSpace(this.mode === 'translate' ? 'world' : 'local');
        this.tc.attach(obj);
      } else if (!obj) {
        this.tc.detach();
      }
    }
  }

  private show() {
    this.root.style.display = 'flex';
  }
  private hide() {
    this.setMode(null);
    this.root.style.display = 'none';
  }
}
