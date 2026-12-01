// packages/editor/src/panels/PartsPanel.ts
import GUI from 'lil-gui';
import {
  BodySlot, EQUIPMENT_SLOTS, type CharacterLayer, type IBodyPartConfig,
} from '@anim/engine';
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';
import { ModelCatalog } from '../configs/ModelCatalog';

const LAYER_LABELS: Record<CharacterLayer, string> = {
  base: 'Базовый скелет',
  equipment: 'Экипировка и эффекты',
};

const SLOT_ICONS: Record<string, string> = {
  [BodySlot.HIPS]: 'fa-solid fa-person',
  [BodySlot.TORSO]: 'fa-solid fa-shirt',
  [BodySlot.NECK]: 'fa-solid fa-user',
  [BodySlot.HEAD]: 'fa-solid fa-head-side-virus',
  [BodySlot.LEFT_UPPER_ARM]: 'fa-solid fa-hand-back-fist',
  [BodySlot.LEFT_FOREARM]: 'fa-solid fa-hand',
  [BodySlot.LEFT_HAND]: 'fa-solid fa-hand-fist',
  [BodySlot.RIGHT_UPPER_ARM]: 'fa-solid fa-hand-back-fist',
  [BodySlot.RIGHT_FOREARM]: 'fa-solid fa-hand',
  [BodySlot.RIGHT_HAND]: 'fa-solid fa-hand-fist',
  [BodySlot.LEFT_THIGH]: 'fa-solid fa-child-reaching',
  [BodySlot.LEFT_SHIN]: 'fa-solid fa-person-walking',
  [BodySlot.LEFT_FOOT]: 'fa-solid fa-shoe-prints',
  [BodySlot.RIGHT_THIGH]: 'fa-solid fa-child-reaching',
  [BodySlot.RIGHT_SHIN]: 'fa-solid fa-person-walking',
  [BodySlot.RIGHT_FOOT]: 'fa-solid fa-shoe-prints',
  [BodySlot.WEAPON]: 'fa-solid fa-gavel',
  [BodySlot.HELMET]: 'fa-solid fa-hat-cowboy',
  [BodySlot.ARMOR]: 'fa-solid fa-shield-halved',
  [BodySlot.ACCESSORY]: 'fa-solid fa-ring',
  [BodySlot.EFFECT]: 'fa-solid fa-wand-magic-sparkles',
};

export class PartsPanel {
  readonly root: HTMLElement;
  private tabsHost: HTMLElement;
  private listHost: HTMLElement;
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

    this.tabsHost = el('div', { style: 'display:flex;gap:4px;padding:8px;border-bottom:1px solid #2a2f38;' });
    this.root.appendChild(this.tabsHost);

    this.listHost = el('div', {
      style: 'padding:8px;display:flex;flex-direction:column;gap:4px;border-bottom:1px solid #2a2f38;max-height:40%;overflow-y:auto;overflow-x:hidden;',
    });
    this.root.appendChild(this.listHost);

    this.inspectorHost = el('div', { style: 'flex:1;overflow-y:auto;overflow-x:hidden;padding:10px;' });
    this.root.appendChild(this.inspectorHost);

    state.subscribe((kind) => { if (kind === 'structure') this.renderAll(); });

    void ModelCatalog.ready().then(() => {
      ModelCatalog.onChange(() => { void this.renderInspector(); });
    });

    this.renderAll();
  }

  private renderAll() {
    this.renderLayerTabs();
    this.renderList();
    void this.renderInspector();
  }

  private renderLayerTabs() {
    this.tabsHost.innerHTML = '';
    const active = this.state.getActiveLayer();
    for (const layer of ['base', 'equipment'] as CharacterLayer[]) {
      const isActive = layer === active;
      const tab = el('button', {
        textContent: LAYER_LABELS[layer],
        style: `
          flex:1;padding:6px 8px;border-radius:6px;border:1px solid ${isActive ? '#3a6ec7' : '#2a2f38'};
          background:${isActive ? '#2a3a5a' : '#1a1d24'};color:#e8eaed;cursor:pointer;font:11px system-ui;
        `,
      });
      tab.addEventListener('click', () => this.state.setActiveLayer(layer));
      this.tabsHost.appendChild(tab);
    }
  }

  private renderList() {
    this.listHost.innerHTML = '';
    const active = this.state.getActiveLayer();
    const selected = this.state.getSelectedSlot();
    const slots = this.state.getSlotsOfActiveLayer();
    const parts = this.state.getPartsOfActiveLayer();
    const partsBySlot = new Map(parts.map((p) => [p.slot, p]));

    if (active === 'equipment') {
      const add = el('div', {
        textContent: '+ добавить слот',
        style: 'padding:4px 8px;border-radius:6px;cursor:pointer;font:11px system-ui;color:#9fd4ff;background:#1a2636;',
      });
      add.addEventListener('click', () => {
        const free = EQUIPMENT_SLOTS.find((s) => !partsBySlot.has(s));
        if (free) this.state.addEquipmentPart(free);
      });
      this.listHost.appendChild(add);
    }

    for (const slot of slots) {
      const part = partsBySlot.get(slot);
      const isSel = slot === selected;
      const icon = SLOT_ICONS[slot] ?? 'fa-solid fa-circle';
      const label = part
        ? `${slot} · ${part.mesh.kind === 'primitive' ? part.mesh.type : 'model'}`
        : `${slot} (пусто)`;

      const row = el('div', {
        style: `
          display:flex;align-items:center;gap:6px;
          padding:6px 8px;border-radius:6px;cursor:pointer;font:12px system-ui;
          color:${isSel ? '#fff' : part ? '#c9ced6' : '#6f7682'};
          background:${isSel ? '#3a6ec7' : part ? '#242832' : '#181b21'};
        `,
      }, [
        el('i', { className: icon, style: 'width:14px;text-align:center;' } as any),
        el('span', { textContent: label }),
      ]);
      row.title = label;
      row.addEventListener('click', () => {
        if (part) this.state.selectSlot(slot);
        else this.state.addEquipmentPart(slot);
      });
      this.listHost.appendChild(row);
    }
  }

  private async renderInspector() {
    if (this.statusUnsub) { this.statusUnsub(); this.statusUnsub = null; }
    if (this.gui) { this.gui.destroy(); this.gui = null; }
    this.inspectorHost.innerHTML = '';

    const part = this.state.getSelectedPart();
    if (!part) {
      this.inspectorHost.appendChild(el('div', {
        textContent: 'Выберите часть слева. Для экипировки слот создаётся кликом по пустому слоту.',
        style: 'font:11px system-ui;color:#8b93a1;padding:8px;',
      }));
      return;
    }

    this.inspectorHost.appendChild(el('div', {
      textContent: `Inspector: ${part.slot}`,
      style: 'font:600 12px system-ui;color:#9aa3b2;margin-bottom:6px;',
    }));

    const host = el('div');
    this.inspectorHost.appendChild(host);
    this.gui = new GUI({ container: host, width: 260 });

    // --- ID / type ---
    const idf = this.gui.addFolder('Identity');
    const idProxy = { id: part.id, type: part.type };
    idf.add(idProxy, 'id').name('id').disable();
    idf.add(idProxy, 'type').name('type (папка моделей)').onChange((v: string) => {
      this.state.patchPart(part.slot, (p) => { p.type = v || 'part'; }, false);
      void this.renderInspector();
    });
    idf.close();

    // --- Transform ---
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

    // --- Hierarchy ---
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

    // --- Mesh ---
    await this.renderMeshFolder(part.slot);

    // --- Material ---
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

  private async renderMeshFolder(slot: BodySlot) {
    if (!this.gui) return;
    const part = this.state.getSelectedPart();
    if (!part) return;

    const mf = this.gui.addFolder('Mesh');
    const kindProxy = { kind: part.mesh.kind };
    mf.add(kindProxy, 'kind', ['primitive', 'model']).onChange((v: 'primitive' | 'model') => {
      this.state.patchPart(slot, (p) => {
        if (v === 'primitive') {
          p.mesh = { kind: 'primitive', type: 'box', params: { width: 0.5, height: 0.5, depth: 0.5 } };
        } else {
          p.mesh = { kind: 'model', path: '' };
        }
      }, false);
      void this.renderInspector();
    });

    if (part.mesh.kind === 'primitive') {
      const geoProxy = { type: part.mesh.type };
      mf.add(geoProxy, 'type', ['box', 'sphere', 'cylinder', 'capsule', 'torso', 'head']).onChange((v: any) => {
        this.state.patchPart(slot, (p) => {
          if (p.mesh.kind === 'primitive') p.mesh = { kind: 'primitive', type: v, params: defaultParamsFor(v) };
        }, false);
        void this.renderInspector();
      });
      const paramsProxy: Record<string, number> = { ...part.mesh.params };
      for (const k of Object.keys(paramsProxy)) {
        mf.add(paramsProxy, k, 0.02, 3, 0.01).onChange((nv: number) => {
          this.state.patchPart(slot, (p) => {
            if (p.mesh.kind === 'primitive') p.mesh.params[k] = nv;
          }, false);
        });
      }
    } else {
      await this.renderModelPicker(mf, part);
    }
    mf.close();
  }

  private async renderModelPicker(mf: GUI, part: IBodyPartConfig) {
    if (part.mesh.kind !== 'model') return;
    await ModelCatalog.ready();
  
    const list = ModelCatalog.listForType(part.type);
    const folders = ModelCatalog.listFolders();
  
    const header = el('div', {
      style: 'display:flex;align-items:center;gap:6px;padding:2px 4px;',
    });
    header.appendChild(el('span', {
      textContent: `assets/models/${part.type}/`,
      style: 'font:10px ui-monospace;color:#8b93a1;flex:1;',
    }));
    const refresh = el('button', {
      innerHTML: '<i class="fa-solid fa-rotate"></i>',
      title: 'Перечитать manifest.json',
      style: 'background:transparent;border:none;color:#9fd4ff;cursor:pointer;font-size:12px;',
    } as any);
    refresh.addEventListener('click', async () => {
      await ModelCatalog.reloadManifest();
      void this.renderInspector();
    });
    header.appendChild(refresh);
    mf.domElement.appendChild(header);
  
    if (list.length === 0) {
      const parts: string[] = [];
      parts.push(`В манифесте нет ключа «${part.type}».`);
      if (folders.length === 0) {
        parts.push(`Манифест пуст или не загрузился. Проверьте /assets/models/manifest.json.`);
      } else {
        parts.push(`Доступные ключи: ${folders.map((f) => `«${f}»`).join(', ')}.`);
      }
      parts.push(`Измените «type» выше или переименуйте папку.`);
      mf.domElement.appendChild(el('div', {
        innerHTML: parts.join('<br>'),
        style: 'font:11px system-ui;color:#c98a7a;padding:6px;line-height:1.4;',
      }));
      return;
    }
  
    // ВАЖНО: если path пустой — сразу подставить первый и загрузить.
    const initial = list.includes(part.mesh.path) ? part.mesh.path : list[0];
    if (!part.mesh.path || !list.includes(part.mesh.path)) {
      this.state.patchPart(part.slot, (p) => {
        if (p.mesh.kind === 'model') p.mesh.path = initial;
      }, false);
      void ModelCatalog.load(initial);
    }
  
    const proxy = { current: initial };
    mf.add(proxy, 'current', list)
      .name(`model (${list.length})`)
      .onChange(async (v: string) => {
        if (!v) return;
        this.state.patchPart(part.slot, (p) => {
          if (p.mesh.kind === 'model') p.mesh.path = v;
        }, false);
        await ModelCatalog.load(v);
        void this.renderInspector();
      });
  
    // Автодогрузка, если ещё нет в кэше.
    if (part.mesh.path && !ModelCatalog.isLoaded(part.mesh.path)) {
      void ModelCatalog.load(part.mesh.path);
    }
  
    const status = el('div', { style: 'padding:2px 4px;font:10px ui-monospace;color:#8b93a1;' });
    const renderStatus = () => {
      if (!part.mesh.path) { status.textContent = '— модель не выбрана'; status.style.color = '#8b93a1'; return; }
      if (ModelCatalog.isLoaded(part.mesh.path)) {
        status.textContent = '✓ загружена';
        status.style.color = '#8fd18f';
      } else if (ModelCatalog.isLoading(part.mesh.path)) {
        status.textContent = '… загрузка';
        status.style.color = '#9fd4ff';
      } else if (ModelCatalog.errorFor(part.mesh.path)) {
        status.textContent = `✗ ${ModelCatalog.errorFor(part.mesh.path)}`;
        status.style.color = '#d18f8f';
      } else {
        status.textContent = '? не загружена';
        status.style.color = '#8b93a1';
      }
    };
    renderStatus();
    mf.domElement.appendChild(status);
    this.statusUnsub = ModelCatalog.onChange(renderStatus);
  }
}

function defaultParamsFor(type: string): Record<string, number> {
  switch (type) {
    case 'box': return { width: 0.5, height: 0.5, depth: 0.5 };
    case 'sphere': return { radius: 0.3 };
    case 'cylinder': return { radiusTop: 0.2, radiusBottom: 0.2, height: 0.8 };
    case 'capsule': return { radius: 0.1, length: 0.3, capSegments: 6, radialSegments: 16 };
    case 'torso': return { radiusTop: 0.30, radiusBottom: 0.24, height: 0.55 };
    case 'head': return { radius: 0.21 };
    default: return {};
  }
}