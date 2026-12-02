# Animation Workspace

Монорепа из двух пакетов:

- **@anim/engine** — движок анимации: скелет, клипы, mixer, конфиги, storage.
  Никакого UI. three.js — peerDependency, рендер изолирован за `ICharacterRenderer`.
- **@anim/editor** — визуальный редактор (vite): панели Parts / Animations / Timeline,
  viewport, режим проверки `?mode=verify`.

## Скрины 0.0.3 - 0.0.5 версий

![0.0.3](https://github.com/Gabryelf/Animation-Engine/blob/main/docs/screens/1.png)

![0.0.4](https://github.com/Gabryelf/Animation-Engine/blob/main/docs/screens/2.png)

![0.0.5](https://github.com/Gabryelf/Animation-Engine/blob/main/docs/screens/3.png)



## Быстрый старт

```bash
npm install
npm run dev        # редактор на http://localhost:3000
npm run dev -- --mode verify   # нет, verify открывается так:
# http://localhost:3000/?mode=verify
npm run build      # собрать engine (tsup) + editor (vite)
npm run typecheck
```

## Архитектура

```
данные (JSON)                рантайм                      рендер
ICharacterConfig  ──>  Skeleton (чистые трансформы) ──> ICharacterRenderer
IAnimationClipData ─> AnimationMixer -> BodyPartAccessor ─> ThreeRenderer
```

- **Skeleton** — карта слот -> узел с локальными position/rotation/scale.
  Анимация пишет только сюда.three.js не участвует.
- **ThreeRenderer** — по конфигу строит дерево Object3D (учитывая parent),
  каждый кадр `sync(skeleton)` переносит трансформы скелета в объекты.
- **MeshProvider** — то, что решает «примитив или модель».

## Хранение конфигов

- `MemoryStorage` — по умолчанию, тесты.
- `LocalStorageAdapter` — браузер (редактор).
- `import { FileSystemStorage } from '@anim/engine/node'` — сервер: конфиги персонажей
  и анимаций лежат файлами рядом с игрой и раздаются клиентам.

## Версии схемы

`CURRENT_VERSION = 3`. `normalizeConfig` сам прогоняет миграции:
v1 (старые слоты left_arm/...) → v2 (полный слот-набор) → v3 (`geometry` → `mesh`).
Редактор и игра должны всегда сохранять/читать через `normalizeConfig`.

## Для хостинга меняем конфиг
```json
{
  "name": "animation-workspace",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "workspaces": [
    "packages/*"
  ],
  "scripts": {
    "dev": "npm run dev -w @anim/editor",
    "build": "npm run build -w @anim/engine && npm run build -w @anim/editor && npx shx rm -rf dist && npx shx cp -r packages/editor/dist ./dist",
    "start": "npx serve dist -s -p $PORT",
    "typecheck": "npm run typecheck -w @anim/engine && npm run typecheck -w @anim/editor"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "shx": "^0.3.4"
  },
  "dependencies": {
    "lil-gui": "^0.21.0",
    "three": "^0.187.0",
    "serve": "^14.2.1"
  }
}
```
