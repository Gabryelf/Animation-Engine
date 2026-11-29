// src/config/ConfigManager.ts
import * as fs from 'fs/promises';
import * as path from 'path';
import { ICharacterConfig, IAnimationConfig } from '../core/interfaces/ICharacter';

export class ConfigManager {
    private configDir: string;

    constructor(configDir: string = './configs') {
        this.configDir = configDir;
        this.ensureConfigDir();
    }

    private async ensureConfigDir(): Promise<void> {
        try {
            await fs.mkdir(this.configDir, { recursive: true });
        } catch (error) {
            console.error('Error creating config directory:', error);
        }
    }

    public async saveCharacterConfig(config: ICharacterConfig): Promise<void> {
        const filePath = path.join(this.configDir, `character_${config.id}.json`);
        await fs.writeFile(filePath, JSON.stringify(config, null, 2));
    }

    public async loadCharacterConfig(id: string): Promise<ICharacterConfig | null> {
        try {
            const filePath = path.join(this.configDir, `character_${id}.json`);
            const data = await fs.readFile(filePath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.error('Error loading character config:', error);
            return null;
        }
    }

    public async saveAnimationConfig(config: IAnimationConfig): Promise<void> {
        const filePath = path.join(this.configDir, `animation_${config.id}.json`);
        await fs.writeFile(filePath, JSON.stringify(config, null, 2));
    }

    public async loadAnimationConfig(id: string): Promise<IAnimationConfig | null> {
        try {
            const filePath = path.join(this.configDir, `animation_${id}.json`);
            const data = await fs.readFile(filePath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.error('Error loading animation config:', error);
            return null;
        }
    }

    public async listCharacterConfigs(): Promise<string[]> {
        const files = await fs.readdir(this.configDir);
        return files
            .filter(f => f.startsWith('character_') && f.endsWith('.json'))
            .map(f => f.replace('character_', '').replace('.json', ''));
    }
}