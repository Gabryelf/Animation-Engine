// packages/engine/scripts/generate-previews.ts
//
// Генерирует PNG-превью из GLB-моделей.
// Запуск: npx tsx packages/engine/scripts/generate-previews.ts
//
// Логика:
// 1. Читает manifest.json (parts): type -> ['head/1.glb', ...].
// 2. Для каждой модели открывает puppeteer-страницу с Three.js,
//    грузит GLB, ставит камеру по bbox, рендерит 512×512.
// 3. Сохраняет PNG в assets/images/<type>/<n>.png.

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import puppeteer from 'puppeteer';

const MODELS_ROOT = path.resolve('packages/editor/public/assets/models');
const IMAGES_ROOT = path.resolve('packages/editor/public/assets/images');
const MANIFEST = path.join(MODELS_ROOT, 'manifest.json');

interface Manifest {
  version: number;
  parts: Record<string, string[]>;
  images?: Record<string, string[]>;
}

/** HTML-страница для рендера одного GLB. */
function renderPageHtml(glbUrl: string, size: number): string {
  return `<!doctype html>
<html><head><meta charset="utf-8" /><style>html,body{margin:0;background:transparent;overflow:hidden;}canvas{display:block;}</style></head>
<body>
<script type="importmap">
{
  "imports": {
    "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
    "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
  }
}
</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const SIZE = ${size};

const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE, SIZE);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// Свет — трёхточечный, чтобы модель была видна с любого ракурса.
scene.add(new THREE.AmbientLight(0xffffff, 1.2));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 4); scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 1.0); fill.position.set(-4, 2, -3); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.5); rim.position.set(0, 3, -5); scene.add(rim);

// Фон: тёмный, но с лёгким градиентом через прозрачность — оставим alpha=0.
// Холст будет прозрачным, при желании можно потом наложить на цвет в CSS.

const camera = new THREE.PerspectiveCamera(35, 1, 0.001, 10000);

// Загружаем GLB
const loader = new GLTFLoader();
loader.load(${JSON.stringify(glbUrl)}, (gltf) => {
  const root = gltf.scene;

  // Нормализация: масштаб до 1, центр в 0.
  const box = new THREE.Box3().setFromObject(root);
  const sizeV = new THREE.Vector3(); box.getSize(sizeV);
  const maxSide = Math.max(sizeV.x, sizeV.y, sizeV.z);
  if (maxSide > 0) root.scale.multiplyScalar(1 / maxSide);
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3(); box2.getCenter(center);
  root.position.sub(center);

  // Материалы: делаем видимыми (Tinkercad metalness=1 без envMap — чёрный).
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if ((mat as any).isMeshStandardMaterial) {
        (mat as any).metalness = 0.1;
        (mat as any).roughness = 0.85;
        if ((mat as any).color && !(mat as any).color.getHex()) {
          (mat as any).color.setHex(0xcccccc);
        }
      }
    }
  });

  scene.add(root);

  // Камера: орбита вокруг модели, ракурс 3/4 (спереди-справа-сверху).
  // Ставим камеру так, чтобы bbox (после нормализации — ~1×1×1) влез с запасом.
  const radius = 2.2;
  camera.position.set(radius * 0.8, radius * 0.6, radius);
  camera.lookAt(0, 0, 0);

  // Один кадр — и сохраняем.
  renderer.render(scene, camera);
  window.__previewReady = true;
}, undefined, (err) => {
  console.error('LOAD_ERROR', err);
  window.__previewError = String(err);
});
</script>
</body></html>`;
}

async function main() {
  const raw = await fs.readFile(MANIFEST, 'utf-8');
  const manifest = JSON.parse(raw) as Manifest;

  // Куда писать PNG — по type.
  const outByType: Record<string, string[]> = {};

  const browser = await puppeteer.launch({
    headless: 'new' as any,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=swiftshader', '--disable-dev-shm-usage'],
  });

  let total = 0;
  let ok = 0;

  for (const [type, glbs] of Object.entries(manifest.parts)) {
    outByType[type] = [];
    for (const glbRel of glbs) {
      total++;
      const base = glbRel.replace(/\.glb$/i, '').replace(/^.*\//, '');
      const outPath = path.join(IMAGES_ROOT, type, `${base}.png`);
      await fs.mkdir(path.dirname(outPath), { recursive: true });

      // URL для puppeteer: file:// до файла на диске.
      const glbAbs = path.join(MODELS_ROOT, glbRel);
      const glbUrl = 'file:///' + glbAbs.replace(/\\/g, '/');

      const html = renderPageHtml(glbUrl, 512);

      const page = await browser.newPage();
      try {
        await page.setContent(html, { waitUntil: 'domcontentloaded' });
        // Ждём __previewReady или __previewError.
        await page.waitForFunction(
          'window.__previewReady === true || window.__previewError !== undefined',
          { timeout: 15000 },
        );
        const err = await page.evaluate('window.__previewError');
        if (err) {
          console.error(`[preview] FAIL ${glbRel}: ${err}`);
          continue;
        }
        const canvas = await page.$('canvas');
        if (!canvas) { console.error(`[preview] no canvas for ${glbRel}`); continue; }
        await canvas.screenshot({ path: outPath as `${string}.png`, omitBackground: true });
        outByType[type].push(`${type}/${base}.png`);
        ok++;
        console.log(`[preview] ${glbRel} → ${outPath}`);
      } catch (e: any) {
        console.error(`[preview] ERROR ${glbRel}:`, e.message);
      } finally {
        await page.close();
      }
    }
  }

  await browser.close();

  // Обновляем manifest с полем images.
  manifest.images = outByType;
  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(`\n[preview] done: ${ok}/${total}, manifest updated`);
}

void main();