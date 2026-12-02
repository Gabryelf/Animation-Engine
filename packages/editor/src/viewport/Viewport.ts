// packages/editor/src/viewport/Viewport.ts
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Character, ThreeRenderer, HybridMeshProvider,
  type ICharacterConfig, type IBodyPartConfig, type BodySlot,
} from '@anim/engine';
import { EditorState, StateChangeKind } from '../state/EditorState';
import { ModelCatalog } from '../configs/ModelCatalog';
import { SceneManipulator } from './SceneManipulator';

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

export class Viewport {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly provider: HybridMeshProvider;
  readonly manipulator: SceneManipulator;
  character!: Character;

  private clock = new THREE.Clock();
  private unsubState: (() => void) | null = null;
  private unsubscribeCatalog: (() => void) | null = null;
  private lastPartSnapshots = new Map<BodySlot, string>();
  private lastStructSig = new Map<BodySlot, string>();
  private selectionHelper: THREE.BoxHelper | null = null;
  /** Пауза апдейта персонажа на время перетаскивания гизмо. */
  private dragPaused = false;
  /** Событие состояния, пришедшее во время паузы, — применяется после неё. */
  private pendingSync = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly state: EditorState,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a1d24');
    this.scene.add(new THREE.GridHelper(10, 20, 0x444a55, 0x2a2e36));

    this.camera = new THREE.PerspectiveCamera(
      60, (host.clientWidth || 800) / Math.max(1, host.clientHeight || 600), 0.1, 100,
    );
    this.camera.position.set(3, 2.5, 4);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 1.4);
    dir.position.set(5, 8, 5);
    this.scene.add(dir);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.2, 0);
    this.controls.enableDamping = true;

    this.provider = new HybridMeshProvider('/assets/models/');
    this.character = this.buildCharacter();
    this.scene.add(this.character.renderer.getRoot() as THREE.Object3D);
    this.snapshotParts();

    // Прямой манипулятор: клик по части + гизмо Move/Rotate/Scale.
    this.manipulator = new SceneManipulator(this, state);
    host.appendChild(this.manipulator.root);

    this.unsubState = state.subscribe((kind) => this.onState(kind));
    this.unsubscribeCatalog = ModelCatalog.onChange(() => this.rebuildAll());
    void this.prefetchAll();

    this.resize();
    addEventListener('resize', () => this.resize());
    this.animate();
  }

  public dispose() {
    this.manipulator?.dispose();
    this.unsubState?.();
    this.unsubscribeCatalog?.();
    this.character?.dispose();
    this.renderer.dispose();
  }

  /**
   * Пауза на время драга гизмо. Ключевой момент: при снятии паузы
   * отложенный синк применяется СИНХРОННО — скелет получает новые значения
   * до первого кадра, иначе рендер откатит объект к старой позе.
   */
  public setDragPaused(v: boolean) {
    this.dragPaused = v;
    this.controls.enabled = !v;
    if (!v) this.flushPendingSync();
  }

  private flushPendingSync() {
    if (!this.pendingSync) return;
    this.pendingSync = false;
    this.syncParts();
    this.updateSelectionHelper();
  }

  public playClip(id: string, fadeIn = 0.2) {
    if (!this.character.getMixer().hasClip(id)) this.rebuildAll();
    if (!this.character.getMixer().hasClip(id)) return;
    this.character.getMixer().play(id, fadeIn);
    this.state.setPlaying(id);
  }

  public stopAll(fadeOut = 0.2) {
    this.character.getMixer().stop(undefined, fadeOut);
    this.state.setPlaying(null);
  }

  private buildCharacter(): Character {
    for (const p of this.state.getConfig().bodyParts) {
      if (p.mesh.kind === 'model') {
        const obj = ModelCatalog.get(p.mesh.path);
        if (obj) this.provider.registerModel(p.mesh.path, obj);
      }
    }
    return new Character(
      clone(this.state.getConfig()) as ICharacterConfig,
      new ThreeRenderer(this.provider),
    );
  }

  /** Структурная сигнатура части: смена parent/follow требует пересборки. */
  private structSig(p: IBodyPartConfig): string {
    return JSON.stringify({ parent: p.parent ?? null, follow: p.follow ?? undefined });
  }

  private snapshotParts() {
    this.lastPartSnapshots.clear();
    this.lastStructSig.clear();
    for (const p of this.state.getConfig().bodyParts) {
      this.lastPartSnapshots.set(p.slot, JSON.stringify(p));
      this.lastStructSig.set(p.slot, this.structSig(p));
    }
  }

  private onState(kind: StateChangeKind) {
    // Во время перетаскивания гизмо не синкаем сразу: конфиг уже записан
    // манипулятором, применим его в момент снятия паузы (flushPendingSync).
    if (this.dragPaused) {
      this.pendingSync = true;
      return;
    }
    this.syncParts();
    this.updateSelectionHelper();
    void kind;
  }

  private syncParts() {
    const parts = this.state.getConfig().bodyParts;
    const slots = new Set(parts.map((p) => p.slot));
    const structural =
      slots.size !== this.lastStructSig.size ||
      parts.some((p) => this.lastStructSig.get(p.slot) !== this.structSig(p));
    if (structural) { this.rebuildAll(); return; }

    for (const p of parts) {
      const full = JSON.stringify(p);
      const prev = this.lastPartSnapshots.get(p.slot);
      if (prev === full) continue;
      this.lastPartSnapshots.set(p.slot, full);

      if (p.mesh.kind === 'model') {
        const obj = ModelCatalog.get(p.mesh.path);
        if (obj) this.provider.registerModel(p.mesh.path, obj);
      }
      const prevMeshSig = prev !== undefined ? meshSigOf(prev) : undefined;
      if (prevMeshSig === undefined || prevMeshSig !== meshSigOf(full)) {
        this.character.replacePart(clone(p) as IBodyPartConfig);
      } else {
        this.character.skeleton.applyPart(p);
        // Сдвинулось смещение — сдвинулась точка спавна.
        this.character.renderer.updateRest(p);
      }
    }
  }

  private rebuildAll() {
    const playing = this.state.getPlayingClipId();
    if (this.character) {
      this.scene.remove(this.character.renderer.getRoot() as THREE.Object3D);
      this.character.dispose();
    }
    this.character = this.buildCharacter();
    this.scene.add(this.character.renderer.getRoot() as THREE.Object3D);
    if (playing && this.character.getMixer().hasClip(playing)) {
      this.character.getMixer().play(playing, 0);
    }
    this.snapshotParts();
    // Объекты пересозданы — манипулятор должен перепривязать гизмо.
    this.manipulator?.refresh();
  }

  private async prefetchAll(): Promise<void> {
    await ModelCatalog.ready();
    const usedPaths: string[] = [];
    for (const p of this.state.getConfig().bodyParts) {
      if (p.mesh.kind === 'model' && p.mesh.path) usedPaths.push(p.mesh.path);
    }
    const types = new Set(this.state.getConfig().bodyParts.map((p) => p.type));
    for (const t of types) await ModelCatalog.loadForType(t);
    await Promise.all(usedPaths.map((p) => ModelCatalog.load(p)));
    this.rebuildAll();
  }

  private updateSelectionHelper() {
    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper = null;
    }
    const slot = this.state.getSelectedSlot();
    if (!slot || !this.character) return;
    const obj = (this.character.renderer as ThreeRenderer).getObject(slot);
    if (!obj) return;
    this.selectionHelper = new THREE.BoxHelper(obj, 0x9fd4ff);
    this.scene.add(this.selectionHelper);
  }

  private resize() {
    const w = this.host.clientWidth || 800;
    const h = this.host.clientHeight || 600;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  private animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.1);
    if (this.character && !this.dragPaused) {
      this.character.update(dt);
      this.selectionHelper?.update();
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

function meshSigOf(partJson: string): string {
  const p = JSON.parse(partJson) as IBodyPartConfig;
  return JSON.stringify({ mesh: p.mesh, material: p.material });
}
