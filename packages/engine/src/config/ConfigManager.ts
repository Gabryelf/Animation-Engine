// packages/engine/src/config/ConfigManager.ts
import { ICharacterConfig, IAnimationClipData } from '../core/interfaces/ICharacter';
import { IConfigStorage } from './storage/IConfigStorage';

export class ConfigManager {
  constructor(private readonly storage: IConfigStorage) {}

  private charKey(id: string) { return `character_${id}.json`; }
  private animKey(id: string) { return `animation_${id}.json`; }

  async saveCharacter(config: ICharacterConfig): Promise<void> {
    await this.storage.save(this.charKey(config.id), config);
  }

  async loadCharacter(id: string): Promise<ICharacterConfig | null> {
    return this.storage.load<ICharacterConfig>(this.charKey(id));
  }

  async saveAnimation(clip: IAnimationClipData): Promise<void> {
    await this.storage.save(this.animKey(clip.id), clip);
  }

  async loadAnimation(id: string): Promise<IAnimationClipData | null> {
    return this.storage.load<IAnimationClipData>(this.animKey(id));
  }

  async listCharacters(): Promise<string[]> {
    return (await this.storage.list('character_')).map((n) =>
      n.replace('character_', '').replace('.json', ''),
    );
  }

  async listAnimations(): Promise<string[]> {
    return (await this.storage.list('animation_')).map((n) =>
      n.replace('animation_', '').replace('.json', ''),
    );
  }

  async removeCharacter(id: string) { await this.storage.remove(this.charKey(id)); }
  async removeAnimation(id: string) { await this.storage.remove(this.animKey(id)); }
}
