// src/editor/viewport/Viewport.ts
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HumanoidCharacter } from '@/characters/humanoid/HumanoidCharacter';
import { EditorState, StateChangeKind } from '@/editor/state/EditorState';
import { BodySlot, IBodyPartConfig } from '@/core/interfaces/ICharacter';

/** Снимок конфига для детекта изменений. */
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

export class Viewport {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  character: HumanoidCharacter;

  private clock = new THREE.Clock();
  private selectionHelper: THREE.BoxHelper | null = null;
  private lastPartSnapshots = new Map<BodySlot, string>();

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

    this.character = this.buildCharacter();
    this.scene.add(this.character.getMesh());
    this.character.getMixer().play('idle', 0);

    this.snapshotParts();
    state.subscribe((kind) => this.onState(kind));

    this.resize();
    addEventListener('resize', () => this.resize());
    this.animate();
  }

  /** Публичный метод — используется AnimationPanel. */
  public playClip(id: string, fadeIn = 0.2) {
    this.character.getMixer().play(id, fadeIn);
    this.state.setPlaying(id);
  }

  public stopAll(fadeOut = 0.2) {
    this.character.getMixer().stop(undefined, fadeOut);
    this.state.setPlaying(null);
  }

  private buildCharacter(): HumanoidCharacter {
    return new HumanoidCharacter(clone(this.state.getConfig()), this.scene);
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
    this.character.dispose();
    this.character = this.buildCharacter();
    this.scene.add(this.character.getMesh());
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
      this.rebuildPart(p);
    }
  }

  private rebuildPart(partConfig: IBodyPartConfig) {
    this.character.replacePart(clone(partConfig));
  }

  private updateSelectionHelper() {
    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper.dispose();
      this.selectionHelper = null;
    }
    const slot = this.state.getSelectedSlot();
    if (!slot) return;
    const part = this.character.getBodyPart(slot);
    if (!part) return;
    this.selectionHelper = new THREE.BoxHelper(part.getMesh(), 0xffcc00);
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