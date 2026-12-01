// packages/editor/src/viewport/Viewport.ts
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Character, ThreeRenderer, HybridMeshProvider,
  type ICharacterConfig, type IBodyPartConfig, type BodySlot,
} from '@anim/engine';
import { EditorState, StateChangeKind } from '../state/EditorState';
import { ModelCatalog } from '../configs/ModelCatalog';

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

export class Viewport {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly provider: HybridMeshProvider;
  character!: Character;

  private clock = new THREE.Clock();
  private selectionHelper: THREE.BoxHelper | null = null;
  private lastPartSnapshots = new Map<BodySlot, string>();
  private unsubscribeCatalog: (() => void) | null = null;

  constructor(private readonly root: HTMLElement, private readonly state: EditorState) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a1d24');
    this.scene.add(new THREE.GridHelper(10, 20, 0x444a55, 0x2a2e36));
    this.scene.add(new THREE.AxesHelper(1.5));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 1.4);
    dir.position.set(5, 8, 5);
    this.scene.add(dir);

    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    this.camera.position.set(3, 2.5, 4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.root.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.2, 0);
    this.controls.enableDamping = true;

    this.provider = new HybridMeshProvider('/assets/models/');

    this.character = this.buildCharacter();
    this.scene.add(this.character.renderer.getRoot() as THREE.Object3D);
    this.character.getMixer().play('idle', 0);

    this.snapshotParts();
    state.subscribe((kind) => this.onState(kind));

    // Подписка на каталог моделей: как только модель загрузилась —
    // пересобрать персонажа (простейший и надёжный способ обновить визуал).
    this.unsubscribeCatalog = ModelCatalog.onChange(() => this.rebuildAll());

    // Префетч всех моделей, которые использует текущий конфиг, и всех
    // моделей по типу частей — чтобы селект в PartsPanel был живым.
    void this.prefetchAll();

    this.resize();
    addEventListener('resize', () => this.resize());
    this.animate();
  }

  private async prefetchAll(): Promise<void> {
    await ModelCatalog.ready();
    // 1. Все модели, которые уже используются.
    const usedPaths: string[] = [];
    for (const p of this.state.getConfig().bodyParts) {
      if (p.mesh.kind === 'model' && p.mesh.path) usedPaths.push(p.mesh.path);
    }
    // 2. Все модели по типам частей, которые встречаются в конфиге.
    const types = new Set(this.state.getConfig().bodyParts.map((p) => p.type));
    for (const t of types) await ModelCatalog.loadForType(t);
    await Promise.all(usedPaths.map((p) => ModelCatalog.load(p)));
  }

  public playClip(id: string, fadeIn = 0.2) {
    this.character.getMixer().play(id, fadeIn);
    this.state.setPlaying(id);
  }
  public stopAll(fadeOut = 0.2) {
    this.character.getMixer().stop(undefined, fadeOut);
    this.state.setPlaying(null);
  }

  private buildCharacter(): Character {
    // Прокинуть в provider уже загруженные модели.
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

  private snapshotParts() {
    this.lastPartSnapshots.clear();
    for (const p of this.state.getConfig().bodyParts) {
      this.lastPartSnapshots.set(p.slot, JSON.stringify(p));
    }
  }

  private onState(kind: StateChangeKind) {
    if (kind === 'structure') this.rebuildAll();
    else this.applyPartChanges();
    this.updateSelectionHelper();
  }

  private rebuildAll() {
    const playing = this.state.getPlayingClipId();
    this.scene.remove(this.character.renderer.getRoot() as THREE.Object3D);
    this.character.dispose();
    this.character = this.buildCharacter();
    this.scene.add(this.character.renderer.getRoot() as THREE.Object3D);
    if (playing && this.character.getMixer().hasClip(playing)) {
      this.character.getMixer().play(playing, 0);
    } else {
      this.character.getMixer().play('idle', 0);
      this.state.setPlaying('idle');
    }
    this.snapshotParts();
  }

  private applyPartChanges() {
    for (const p of this.state.getConfig().bodyParts) {
      const snap = JSON.stringify(p);
      if (this.lastPartSnapshots.get(p.slot) === snap) continue;
      this.lastPartSnapshots.set(p.slot, snap);
      // Если модель уже в каталоге, регистрируем её в провайдере.
      if (p.mesh.kind === 'model') {
        const obj = ModelCatalog.get(p.mesh.path);
        if (obj) this.provider.registerModel(p.mesh.path, obj);
      }
      this.character.replacePart(clone(p) as IBodyPartConfig);
    }
  }

  private updateSelectionHelper() {
    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper.dispose();
      this.selectionHelper = null;
    }
    const slot = this.state.getSelectedSlot();
    if (!slot) return;
    const obj = (this.character.renderer as ThreeRenderer).getObject(slot);
    if (!obj) return;
    this.selectionHelper = new THREE.BoxHelper(obj, 0xffcc00);
    this.scene.add(this.selectionHelper);
  }

  private resize() {
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.1);
    this.character.update(dt);
    this.controls.update();
    if (this.selectionHelper) this.selectionHelper.update();
    this.renderer.render(this.scene, this.camera);
  };
}