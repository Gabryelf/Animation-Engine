// packages/engine/src/config/storage/MemoryStorage.ts
import { IConfigStorage } from './IConfigStorage';

export class MemoryStorage implements IConfigStorage {
  private readonly map = new Map<string, string>();

  async save(name: string, data: unknown): Promise<void> {
    this.map.set(name, JSON.stringify(data));
  }

  async load<T>(name: string): Promise<T | null> {
    const raw = this.map.get(name);
    if (raw == null) return null;
    return JSON.parse(raw) as T;
  }

  async list(prefix: string): Promise<string[]> {
    return [...this.map.keys()].filter((k) => k.startsWith(prefix));
  }

  async remove(name: string): Promise<void> {
    this.map.delete(name);
  }
}
