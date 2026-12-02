// packages/editor/src/configs/ModelCatalog.ts
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface ModelManifest {
  version: number;
  parts: Record<string, string[]>;   // type -> ['<type>/1.glb', ...]
  images?: Record<string, string[]>; // type -> ['<type>/1.png', ...]
}
export type CatalogListener = () => void;

const BASE_DIR = '/assets/models/';
const IMAGE_DIR = '/assets/images/';
const MANIFEST_URL = `${BASE_DIR}manifest.json`;

class ModelCatalogImpl {
  private manifest: ModelManifest = { version: 1, parts: {}, images: {} };
  private loaded = new Map<string, THREE.Object3D>();
  private loading = new Set<string>();
  private failed = new Map<string, string>();
  private listeners = new Set<CatalogListener>();
  private loader = new GLTFLoader();
  private readyPromise: Promise<void> | null = null;

  ready(): Promise<void> {
    if (this.readyPromise) return this.readyPromise;
    this.readyPromise = this.fetchManifest();
    return this.readyPromise;
  }

  async reloadManifest(): Promise<void> {
    this.readyPromise = this.fetchManifest();
    await this.readyPromise;
  }

  private async fetchManifest(): Promise<void> {
    try {
      const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${MANIFEST_URL}`);
      const text = await res.text();
      if (text.trimStart().startsWith('<')) {
        throw new Error(`${MANIFEST_URL} returned HTML, not JSON.`);
      }
      this.manifest = JSON.parse(text) as ModelManifest;
      this.manifest.images = this.manifest.images ?? {};
      console.log('[ModelCatalog] manifest loaded:', Object.keys(this.manifest.parts));
    } catch (e) {
      console.warn('[ModelCatalog] manifest not loaded:', e);
      this.manifest = { version: 1, parts: {}, images: {} };
    }
    this.emit();
  }

  onChange(fn: CatalogListener): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }
  private emit() { for (const fn of this.listeners) fn(); }

  listForType(partType: string): string[] {
    return this.manifest.parts[partType] ?? [];
  }

  /**
   * Возвращает список { glb, imageUrl } для partType.
   * imageUrl = /assets/images/<type>/<n>.png, если такой файл заявлен в манифесте.
   * Если PNG нет — imageUrl = null (UI покажет иконку слота).
   */
  listEntries(partType: string): Array<{ glb: string; imageUrl: string | null }> {
    const glbs = this.manifest.parts[partType] ?? [];
    const pngs = this.manifest.images?.[partType] ?? [];
    const pngSet = new Set(pngs);
    return glbs.map((glb) => {
      const base = glb.replace(/^.*\//, '').replace(/\.glb$/i, '');
      const candidate = `${partType}/${base}.png`;
      const imageUrl = pngSet.has(candidate) ? `${IMAGE_DIR}${candidate}` : null;
      return { glb, imageUrl };
    });
  }

  listFolders(): string[] {
    return Object.keys(this.manifest.parts).sort();
  }

  isLoaded(path: string): boolean { return this.loaded.has(path); }
  isLoading(path: string): boolean { return this.loading.has(path); }
  errorFor(path: string): string | undefined { return this.failed.get(path); }
  get(path: string): THREE.Object3D | undefined { return this.loaded.get(path); }

  async load(path: string): Promise<THREE.Object3D | null> {
    if (!path) return null;
    if (this.loaded.has(path)) return this.loaded.get(path)!;
    if (this.loading.has(path)) {
      while (this.loading.has(path)) await new Promise((r) => setTimeout(r, 30));
      return this.loaded.get(path) ?? null;
    }
    this.loading.add(path);
    this.failed.delete(path);
    this.emit();
    try {
      const gltf = await this.loader.loadAsync(BASE_DIR + path);
      this.loaded.set(path, gltf.scene);
      return gltf.scene;
    } catch (e: any) {
      this.failed.set(path, String(e?.message ?? e));
      console.warn('[ModelCatalog] load failed:', path, e);
      return null;
    } finally {
      this.loading.delete(path);
      this.emit();
    }
  }

  async loadForType(partType: string): Promise<void> {
    const list = this.listForType(partType);
    await Promise.all(list.map((p) => this.load(p)));
  }
}
export const ModelCatalog = new ModelCatalogImpl();