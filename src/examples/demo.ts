// src/examples/demo.ts
import * as THREE from 'three';
import { HumanoidCharacter } from '../characters/humanoid/HumanoidCharacter';
import { ConfigManager } from '../config/ConfigManager';
import { LocalStorageAdapter } from '../config/storage/LocalStorageAdapter';
import {
  ICharacterConfig, BodySlot, AnimationType, EasingType,
} from '../core/interfaces/ICharacter';

export async function runDemo() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  document.body.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x404040));
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(5, 10, 5);
  scene.add(light);

  const config: ICharacterConfig = {
    version: 1,
    id: 'demo_humanoid',
    name: 'Demo',
    type: 'humanoid',
    bodyParts: [
      {
        id: 'torso', type: 'torso', slot: BodySlot.TORSO,
        geometry: { type: 'box', params: { width: 0.8, height: 1.2, depth: 0.4 } },
        material: { color: '#4a90e2' },
        position: { x: 0, y: 1.2, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 },
      },
      {
        id: 'left_arm', type: 'arm', slot: BodySlot.LEFT_ARM,
        geometry: { type: 'cylinder', params: { radiusTop: 0.15, radiusBottom: 0.15, height: 0.8 } },
        material: { color: '#ffdbac' },
        position: { x: -0.6, y: 1.4, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 },
      },
      // ... остальные части
    ],
    animations: [
      {
        id: 'swing', name: 'Swing', type: AnimationType.ATTACK, duration: 1, loop: true,
        tracks: [{
          target: BodySlot.LEFT_ARM, property: 'rotation',
          keyframes: [
            { time: 0,   value: { x: 0, y: 0, z: 0 },     easing: EasingType.EASE_IN_OUT },
            { time: 0.5, value: { x: 0, y: 0, z: Math.PI }, easing: EasingType.EASE_IN_OUT },
            { time: 1,   value: { x: 0, y: 0, z: 0 },     easing: EasingType.EASE_IN_OUT },
          ],
        }],
      },
    ],
  };

  const character = new HumanoidCharacter(config, scene);
  scene.add(character.getMesh());
  character.getMixer().play('swing');

  const cm = new ConfigManager(new LocalStorageAdapter());
  await cm.saveCharacter(config);

  camera.position.set(0, 2, 5);
  const clock = new THREE.Clock();
  (function animate() {
    requestAnimationFrame(animate);
    character.update(clock.getDelta());
    renderer.render(scene, camera);
  })();
}