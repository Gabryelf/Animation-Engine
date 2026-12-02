// packages/engine/src/render/ICharacterRenderer.ts
import type { ICharacterConfig, IBodyPartConfig } from '../core/interfaces/ICharacter';
import type { Skeleton } from '../skeleton/Skeleton';

/**
 * Рендер-слой персонажа. Скелет — данные, рендер — реализация.
 * today: three.js. tomorrow: любой другой рендер, модель из GLTF и т.д.
 */
export interface ICharacterRenderer {
  /** Построить визуал по конфигу. */
  build(config: ICharacterConfig): void;
  /** Перенести локальные трансформы скелета в визуал. Вызывается каждый кадр. */
  sync(skeleton: Skeleton): void;
  /** Заменить/добавить одну часть (редактор меняет параметры на лету). */
  replacePart(part: IBodyPartConfig): void;
  /** Обновить rest-позу части без пересоздания объекта (точка спавна/дельты). */
  updateRest(part: IBodyPartConfig): void;
  /** Корневой объект визуала — его добавляют в сцену хост-приложения. */
  getRoot(): unknown;
  dispose(): void;
}
