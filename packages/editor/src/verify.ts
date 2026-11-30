// packages/editor/src/verify.ts — приёмочная сцена: cross-fade, миграции, хранение.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Character, ThreeRenderer, PrimitiveMeshProvider,
  ConfigManager, LocalStorageAdapter, normalizeConfig,
} from '@anim/engine';
import { makeDefaultConfig } from './configs/default';

export async function runVerify() {
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;inset:0;';
  document.body.appendChild(root);

  // ---- Сцена ----
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1d24');
  scene.add(new THREE.GridHelper(10, 20, 0x444a55, 0x2a2e36));
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(3, 2.5, 4);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  root.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.2, 0);
  controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 1.4);
  dir.position.set(5, 8, 5);
  scene.add(dir);

  // ---- Персонаж ----
  const cm = new ConfigManager(new LocalStorageAdapter());
  let config = normalizeConfig(
    (await cm.loadCharacter('verify_humanoid')) ?? makeDefaultConfig(),
  ) as any;
  await cm.saveCharacter(config); // фиксируем дефолт при первом запуске

  let character = buildCharacter(config);
  scene.add(character.renderer.getRoot() as THREE.Object3D);
  character.getMixer().play('idle', 0.3);

  function buildCharacter(cfg: any): Character {
    return new Character(cfg, new ThreeRenderer(new PrimitiveMeshProvider()));
  }

  // ---- UI ----
  const ui = document.createElement('div');
  ui.style.cssText = `
    position:fixed;top:12px;left:12px;display:flex;flex-direction:column;gap:8px;
    font:13px/1.3 system-ui,sans-serif;color:#e8eaed;background:rgba(20,22,28,.85);
    padding:12px 14px;border-radius:10px;backdrop-filter:blur(6px);min-width:260px;
  `;
  root.appendChild(ui);

  const title = document.createElement('div');
  title.innerHTML = `<b>Verify</b> — плавные движения и cross-fade означают, что всё в порядке.`;
  title.style.cssText = 'opacity:.85;margin-bottom:4px;';
  ui.appendChild(title);

  function btn(label: string, onClick: () => void) {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = `
      padding:6px 10px;border-radius:6px;border:1px solid #3a4150;
      background:#242832;color:#e8eaed;cursor:pointer;text-align:left;
    `;
    b.onmouseenter = () => (b.style.background = '#2e333f');
    b.onmouseleave = () => (b.style.background = '#242832');
    b.onclick = onClick;
    ui.appendChild(b);
  }

  const status = document.createElement('div');
  status.style.cssText = 'margin-top:6px;opacity:.75;font-family:ui-monospace,monospace;font-size:12px;';
  ui.appendChild(status);

  btn('▶ idle (fade 0.3s)', () => character.getMixer().play('idle', 0.3));
  btn('▶ walk (fade 0.3s)', () => character.getMixer().play('walk', 0.3));
  btn('▶ attack (fade 0.1s)', () => character.getMixer().play('attack', 0.1));
  btn('▶ walk + attack одновременно', () => {
    character.getMixer().play('walk', 0.3, false);
    character.getMixer().play('attack', 0.1, false);
  });
  btn('⏹ stop all', () => character.getMixer().stop(undefined, 0.2));
  btn('💾 save config', async () => {
    await cm.saveCharacter(character.config);
    status.textContent = 'saved to localStorage';
  });
  btn('🔄 reload from storage', async () => {
    const loaded = await cm.loadCharacter('verify_humanoid');
    if (!loaded) { status.textContent = 'nothing in storage'; return; }
    scene.remove(character.renderer.getRoot() as THREE.Object3D);
    character.dispose();
    character = buildCharacter(normalizeConfig(loaded as any));
    scene.add(character.renderer.getRoot() as THREE.Object3D);
    character.getMixer().play('idle', 0.3);
    status.textContent = 'reloaded';
  });

  // ---- Loop ----
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);
    character.update(dt);
    controls.update();
    const active = character.getMixer().getActiveClipIds();
    status.textContent = `active: ${active.join(', ') || '—'}`;
    renderer.render(scene, camera);
  }
  animate();

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
}
