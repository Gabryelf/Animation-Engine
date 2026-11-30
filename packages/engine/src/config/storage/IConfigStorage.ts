// packages/engine/src/config/storage/IConfigStorage.ts
export interface IConfigStorage {
  save(name: string, data: unknown): Promise<void>;
  load<T = unknown>(name: string): Promise<T | null>;
  list(prefix: string): Promise<string[]>;
  remove(name: string): Promise<void>;
}
