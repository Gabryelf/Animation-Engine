// packages/editor/src/panels/PartsPanel.ts
import GUI from 'lil-gui';
import { BodySlot, type IBodyPartConfig } from '@anim/engine';
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';
import { ModelCatalog } from '../configs/ModelCatalog';
import { BodyMap } from './BodyMap';

export class PartsPanel {
  readonly root: HTMLElement;
  private bodyMap: BodyMap;
  private inspectorHost: HTMLElement;
  private gui: GUI | null = null;
  private statusUnsub: (() => void) | null = null;

  constructor(private readonly state: EditorState) {
    this.root = el('div', {
      style: 'flex:1;display:flex;flex-direction:column;overflow:hidden;',
    });
    this.root.appendChild(el('div', {
      textContent: 'Parts',
      style: 'padding:8px 12px;font:600 12px system-ui;color:#e8eaed;border-bottom:1px solid #2a2f38;',
    }));

    // BodyMap занимает верхнюю половину
    const mapHost = el('div', { style: 'flex:0 0 auto;border-bottom:1px solid #2a2f38;' });
    this.root.appendChild(mapHost);
    this.bodyMap = new BodyMap(state);
    mapHost.appendChild(this.bodyMap.root);

    // Инспектор — оставшееся место
    this.inspectorHost = el('div', { style: 'flex:1;overflow-y:auto;overflow-x:hidden;padding:10px;' });
    this.root.appendChild(this.inspectorHost);

    state.subscribe((kind) => { if (kind === 'structure') void this.renderInspector(); });
    void ModelCatalog.ready().then(() => {
      ModelCatalog.onChange(() => { void this.renderInspector(); });
    });

    void this.renderInspector();
  }

  private async renderInspector() {
    if (this.statusUnsub) { this.statusUnsub(); this.statusUnsub = null; }
    if (this.gui) { this.gui.destroy(); this.gui = null; }
    this.inspectorHost.innerHTML = '';

    const part = this.state.getSelectedPart();
    if (!part) {
      this.inspectorHost.appendChild(el('div', {
        textContent: 'Выберите часть на карте тела.',
        style: 'font:11px system-ui;color:#8b93a1;padding:8px;',
      }));
      return;
    }

    this.inspectorHost.appendChild(el('div', {
      textContent: `Inspector: ${part.slot}`,
      style: 'font:600 12px system-ui;color:#9aa3b2;margin-bottom:6px;',
    }));

    // Селектор моделей (сетка с картинками) — отдельным блоком
    await this.renderModelGallery(part);

    // Инспектор трансформа/материала — lil-gui
    const host = el('div');
    this.inspectorHost.appendChild(host);
    this.gui = new GUI({ container: host, width: 260 });

    const idf = this.gui.addFolder('Identity');
    const idProxy = { id: part.id, type: part.type };
    idf.add(idProxy, 'id').name('id').disable();
    idf.add(idProxy, 'type').name('type (папка моделей)').onChange((v: string) => {
      this.state.patchPart(part.slot, (p) => { p.type = v || 'part'; }, false);
      void this.renderInspector();
    });
    idf.close();

    const tf = this.gui.addFolder('Transform');
    for (const kind of ['position', 'rotation', 'scale'] as const) {
      const isLocal = !!part.parent && kind === 'position';
      const sub = tf.addFolder(kind + (isLocal ? ' (local)' : ''));
      for (const axis of ['x', 'y', 'z'] as const) {
        sub.add(part[kind], axis, -5, 5, 0.01).onChange((v: number) => {
          this.state.patchPart(part.slot, (p) => { (p[kind] as any)[axis] = v; });
        });
      }
      if (kind !== 'position') sub.close();
    }

    const hf = this.gui.addFolder('Hierarchy');
    const allSlots = this.state.getConfig().bodyParts
      .map((p) => p.slot)
      .filter((s) => s !== part.slot);
    const hierarchyProxy = { parent: (part.parent ?? null) as BodySlot | null };
    hf.add(hierarchyProxy, 'parent', [null, ...allSlots] as any).onChange((v: BodySlot | null) => {
      this.state.patchPart(part.slot, (p) => {
        if (v == null) delete p.parent; else p.parent = v;
      }, false);
      this.state.selectSlot(part.slot);
    });
    hf.close();

    // Follow — добровольная привязка «марионетка».
    // undefined = как раньше (следует за parent), null = свободная часть,
    // {target} = следует за выбранным слотом (позиция/поворот по флагам).
    const ff = this.gui.addFolder('Follow (привязка)');
    const followProxy: any = {
      follow: part.follow === null ? 'none' : ((part.follow as any)?.target ?? 'parent'),
      position: part.follow ? (part.follow as any).position !== false : true,
      rotation: part.follow ? (part.follow as any).rotation !== false : true,
    };
    const rebuildFollow = () => {
      this.state.patchPart(part.slot, (p) => { /* уже пропатчено */ }, false);
      this.state.selectSlot(part.slot); // structural → пересборка сцены
    };
    ff.add(followProxy, 'follow', ['parent', 'none', ...allSlots] as any)
      .name('следует за')
      .onChange((v: string) => {
        this.state.patchPart(part.slot, (p) => {
          if (v === 'parent') delete p.follow;
          else if (v === 'none') p.follow = null;
          else p.follow = { target: v as BodySlot, position: followProxy.position, rotation: followProxy.rotation };
        }, false);
        rebuildFollow();
      });
    ff.add(followProxy, 'position').name('следовать позиции').onChange((v: boolean) => {
      this.state.patchPart(part.slot, (p) => {
        const cur = p.follow;
        if (cur === undefined) p.follow = { position: v, rotation: true };
        else if (cur === null) p.follow = v ? { position: true, rotation: false } : null;
        else {
          p.follow = { target: cur.target, position: v, rotation: cur.rotation === true };
          if (!p.follow.position && !p.follow.rotation) p.follow = null;
        }
      }, false);
      rebuildFollow();
    });
    ff.add(followProxy, 'rotation').name('следовать повороту').onChange((v: boolean) => {
      this.state.patchPart(part.slot, (p) => {
        const cur = p.follow;
        if (cur === undefined) p.follow = { position: true, rotation: v };
        else if (cur === null) p.follow = v ? { position: false, rotation: true } : null;
        else {
          p.follow = { target: cur.target, position: cur.position === true, rotation: v };
          if (!p.follow.position && !p.follow.rotation) p.follow = null;
        }
      }, false);
      rebuildFollow();
    });
    ff.close();


    const mat = this.gui.addFolder('Material');
    const matProxy = {
      color: part.material.color,
      metalness: part.material.metalness ?? 0,
      roughness: part.material.roughness ?? 0.5,
    };
    mat.addColor(matProxy, 'color').onChange((v: string) => {
      this.state.patchPart(part.slot, (p) => { p.material.color = v; }, false);
    });
    mat.add(matProxy, 'metalness', 0, 1, 0.01).onChange((v: number) => {
      this.state.patchPart(part.slot, (p) => { p.material.metalness = v; }, false);
    });
    mat.add(matProxy, 'roughness', 0, 1, 0.01).onChange((v: number) => {
      this.state.patchPart(part.slot, (p) => { p.material.roughness = v; }, false);
    });
    mat.close();

    if (this.state.getActiveLayer() === 'equipment') {
      const dz = this.gui.addFolder('Remove');
      const cmd = { remove: () => this.state.removePart(part.slot) };
      dz.add(cmd, 'remove').name('🗑 удалить часть');
    }
  }

  /** Галерея моделей: сетка превью, клик → смена модели. */
  private async renderModelGallery(part: IBodyPartConfig) {
    await ModelCatalog.ready();
    const entries = ModelCatalog.listEntries(part.type);

    const wrap = el('div', { style: 'margin-bottom:10px;' });
    wrap.appendChild(el('div', {
      textContent: `Модели: ${part.type} (${entries.length})`,
      style: 'font:600 11px system-ui;color:#9aa3b2;margin-bottom:6px;',
    }));

    if (entries.length === 0) {
      wrap.appendChild(el('div', {
        innerHTML: `В манифесте нет моделей для «${part.type}».<br>Доступные папки: ${ModelCatalog.listFolders().map((f) => `«${f}»`).join(', ') || '—'}.<br>Измените <b>Identity → type</b> или добавьте GLB.`,
        style: 'font:11px system-ui;color:#c98a7a;padding:6px;line-height:1.4;',
      }));
      this.inspectorHost.appendChild(wrap);
      return;
    }

    // Сетка 3 колонки
    const grid = el('div', {
      style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;',
    });

    const currentPath = part.mesh.kind === 'model' ? part.mesh.path : '';

    for (const e of entries) {
      const isActive = e.glb === currentPath;
      const tile = el('div', {
        style: `
          position:relative;aspect-ratio:1/1;border-radius:6px;cursor:pointer;
          border:2px solid ${isActive ? '#3a6ec7' : '#2a2f38'};
          background:#242832;overflow:hidden;
          display:flex;align-items:center;justify-content:center;
        `,
        title: e.glb,
      });
      if (e.imageUrl) {
        const img = el('img', {
          src: e.imageUrl,
          style: 'width:100%;height:100%;object-fit:cover;display:block;',
        } as any);
        img.onerror = () => { img.remove(); tile.innerHTML = '<i class="fa-solid fa-cube" style="font-size:24px;color:#6f7682;"></i>'; };
        tile.appendChild(img);
      } else {
        tile.innerHTML = '<i class="fa-solid fa-cube" style="font-size:24px;color:#6f7682;"></i>';
      }
      tile.addEventListener('click', async () => {
        this.state.patchPart(part.slot, (p) => {
          if (p.mesh.kind === 'model') p.mesh.path = e.glb;
          else p.mesh = { kind: 'model', path: e.glb };
        }, false);
        await ModelCatalog.load(e.glb);
        void this.renderInspector();
      });
      grid.appendChild(tile);
    }

    wrap.appendChild(grid);
    this.inspectorHost.appendChild(wrap);
  }
}