// packages/engine/src/config/storage/LocalStorageAdapter.ts
import { IConfigStorage } from './IConfigStorage';

export class LocalStorageAdapter implements IConfigStorage {
  constructor(private readonly namespace = 'anim-engine:') {}

  private key(name: string) { return this.namespace + name; }

  async save(name: string, data: unknown): Promise<void> {
    localStorage.setItem(this.key(name), JSON.stringify(data));
  }

  async load<T>(name: string): Promise<T | null> {
    const raw = localStorage.getItem(this.key(name));
    if (raw == null) return null;
    try { return JSON.parse(raw) as T; }
    catch { return null; }
  }

  async list(prefix: string): Promise<string[]> {
    const out: string[] = [];
    const ns = this.namespace;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(ns)) continue;
      const local = k.slice(ns.length);
      if (local.startsWith(prefix)) out.push(local);
    }
    return out;
  }

  async remove(name: string): Promise<void> {
    localStorage.removeItem(this.key(name));
  }
}
