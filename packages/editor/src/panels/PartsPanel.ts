// packages/editor/src/panels/PartsPanel.ts
import { ModelCatalog } from '../configs/ModelCatalog';
import { BodyMap } from './BodyMap';
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';

/**
 * Панель «Parts»: карта тела + галерея моделей выбранной части.
 * Настройки трансформа/материала — в отдельной SettingsPanel.
 */
export class PartsPanel {
  readonly root: HTMLElement;
  private bodyMap: BodyMap;
  private galleryHost: HTMLElement;
  private galleryTitle: HTMLElement;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'flex:1;display:flex;flex-direction:column;overflow:hidden;',
    });
    this.root.appendChild(el('div', {
      textContent: 'Parts',
      style: 'padding:8px 12px;font:600 12px system-ui;color:#e8eaed;border-bottom:1px solid #2a2f38;',
    }));

    const mapHost = el('div', { style: 'flex:0 0 auto;border-bottom:1px solid #2a2f38;' });
    this.root.appendChild(mapHost);
    this.bodyMap = new BodyMap(state);
    mapHost.appendChild(this.bodyMap.root);

    // Галерея моделей выбранной части
    this.galleryTitle = el('div', {
      textContent: 'Модели',
      style: 'padding:8px 12px 2px;font:600 11px system-ui;color:#9aa3b2;',
    });
    this.root.appendChild(this.galleryTitle);
    this.galleryHost = el('div', {
      style: 'flex:1;overflow-y:auto;overflow-x:hidden;padding:8px;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;',
    });
    this.root.appendChild(this.galleryHost);

    state.subscribe(() => { void this.renderGallery(); });
    void ModelCatalog.ready().then(() => {
      ModelCatalog.onChange(() => { void this.renderGallery(); });
    });
    void this.renderGallery();
  }

  private async renderGallery() {
    const part = this.state.getSelectedPart();
    this.galleryHost.innerHTML = '';
    if (!part) {
      this.galleryTitle.textContent = 'Модели — выберите часть';
      this.galleryHost.appendChild(el('div', {
        textContent: 'Выберите часть на карте тела или кликните модель на сцене.',
        style: 'font:11px system-ui;color:#8b93a1;padding:4px;width:100%;',
      }));
      return;
    }
    this.galleryTitle.textContent = `Модели — ${part.type}`;
    await ModelCatalog.ready();
    await ModelCatalog.loadForType(part.type);
    const entries = ModelCatalog.listEntries(part.type);
    if (entries.length === 0) {
      this.galleryHost.appendChild(el('div', {
        textContent: `Для «${part.type}» моделей не найдено — добавьте glb в assets/models/${part.type}/ и пересоберите manifest.`,
        style: 'font:11px system-ui;color:#8b93a1;padding:4px;width:100%;line-height:1.4;',
      }));
      return;
    }
    const currentPath = part.mesh.kind === 'model' ? part.mesh.path : null;
    for (const e of entries) {
      const isCurrent = e.glb === currentPath;
      const tile = el('div', {
        title: e.glb,
        style: `
          width:72px;height:72px;border-radius:8px;cursor:pointer;overflow:hidden;
          border:1px solid ${isCurrent ? '#3a6ec7' : '#2a2f38'};
          background:${isCurrent ? '#2a3a5a' : '#242832'};
          display:flex;align-items:center;justify-content:center;flex-shrink:0;
        `,
      });
      if (e.imageUrl) {
        const img = document.createElement('img');
        img.src = e.imageUrl;
        img.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;';
        tile.appendChild(img);
      } else {
        tile.innerHTML = '<i class="fa-solid fa-cube" style="font-size:20px;color:#6f7682;"></i>';
      }
      if (ModelCatalog.isLoading(e.glb)) {
        tile.style.opacity = '0.5';
      }
      tile.addEventListener('click', async () => {
        this.state.patchPart(part.slot, (p) => {
          if (p.mesh.kind === 'model') p.mesh.path = e.glb;
          else p.mesh = { kind: 'model', path: e.glb };
        }, false);
        await ModelCatalog.load(e.glb);
        void this.renderGallery();
      });
      this.galleryHost.appendChild(tile);
    }
  }
}
