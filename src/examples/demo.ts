// src/examples/demo.ts
import * as THREE from 'three';
import { HumanoidCharacter } from '../characters/humanoid/HumanoidCharacter';
import { ConfigManager } from '../config/ConfigManager';
import { ICharacterConfig, BodySlot, AnimationType, EasingType } from '../core/interfaces/ICharacter';

async function createDemo() {
    // Создаём сцену Three.js
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // Добавляем свет
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 10, 5);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x404040));

    // Конфигурация персонажа
    const characterConfig: ICharacterConfig = {
        id: 'demo_humanoid',
        name: 'Demo Character',
        type: 'humanoid',
        bodyParts: [
            {
                id: 'head',
                type: 'head',
                slot: BodySlot.HEAD,
                geometry: { type: 'sphere', params: { radius: 0.3 } },
                material: { color: '#ffdbac' },
                position: { x: 0, y: 2.2, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 }
            },
            {
                id: 'torso',
                type: 'torso',
                slot: BodySlot.TORSO,
                geometry: { type: 'box', params: { width: 0.8, height: 1.2, depth: 0.4 } },
                material: { color: '#4a90e2' },
                position: { x: 0, y: 1.2, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 }
            },
            {
                id: 'left_arm',
                type: 'arm',
                slot: BodySlot.LEFT_ARM,
                geometry: { type: 'cylinder', params: { radiusTop: 0.15, radiusBottom: 0.15, height: 0.8 } },
                material: { color: '#ffdbac' },
                position: { x: -0.6, y: 1.4, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 }
            },
            {
                id: 'right_arm',
                type: 'arm',
                slot: BodySlot.RIGHT_ARM,
                geometry: { type: 'cylinder', params: { radiusTop: 0.15, radiusBottom: 0.15, height: 0.8 } },
                material: { color: '#ffdbac' },
                position: { x: 0.6, y: 1.4, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 }
            },
            {
                id: 'left_leg',
                type: 'leg',
                slot: BodySlot.LEFT_LEG,
                geometry: { type: 'cylinder', params: { radiusTop: 0.2, radiusBottom: 0.2, height: 1 } },
                material: { color: '#2c3e50' },
                position: { x: -0.25, y: 0.3, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 }
            },
            {
                id: 'right_leg',
                type: 'leg',
                slot: BodySlot.RIGHT_LEG,
                geometry: { type: 'cylinder', params: { radiusTop: 0.2, radiusBottom: 0.2, height: 1 } },
                material: { color: '#2c3e50' },
                position: { x: 0.25, y: 0.3, z: 0 },
                rotation: { x: 0, y: 0, z: 0 },
                scale: { x: 1, y: 1, z: 1 }
            }
        ],
        animations: []
    };

    // Создаём персонажа
    const character = new HumanoidCharacter(characterConfig, scene);
    scene.add(character.getMesh());

    // Сохраняем конфигурацию
    const configManager = new ConfigManager();
    await configManager.saveCharacterConfig(characterConfig);

    // Настраиваем камеру
    camera.position.z = 5;
    camera.position.y = 2;

    // Анимационный цикл
    const clock = new THREE.Clock();
    function animate() {
        requestAnimationFrame(animate);
        
        const deltaTime = clock.getDelta();
        character.update(deltaTime);
        
        renderer.render(scene, camera);
    }
    animate();
}

createDemo();