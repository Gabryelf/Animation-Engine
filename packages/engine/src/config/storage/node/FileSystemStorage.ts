// packages/engine/src/config/storage/node/FileSystemStorage.ts
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { IConfigStorage } from '../IConfigStorage';

export class FileSystemStorage implements IConfigStorage {
  constructor(private readonly dir = './configs') {}

  private async ensure() { await fs.mkdir(this.dir, { recursive: true }); }
  private p(name: string) { return path.join(this.dir, name); }

  async save(name: string, data: unknown): Promise<void> {
    await this.ensure();
    await fs.writeFile(this.p(name), JSON.stringify(data, null, 2), 'utf-8');
  }

  async load<T>(name: string): Promise<T | null> {
    try { return JSON.parse(await fs.readFile(this.p(name), 'utf-8')) as T; }
    catch { return null; }
  }

  async list(prefix: string): Promise<string[]> {
    try {
      const files = await fs.readdir(this.dir);
      return files.filter((f) => f.startsWith(prefix));
    } catch { return []; }
  }

  async remove(name: string): Promise<void> {
    try { await fs.unlink(this.p(name)); } catch {}
  }
}
