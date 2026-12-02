// packages/editor/src/panels/SettingsPanel.ts
import GUI from 'lil-gui';
import { BodySlot, layerOfSlot } from '@anim/engine';
import { EditorState } from '../state/EditorState';
import { el } from '../ui/dom';

/**
 * Панель настроек части (lil-gui).
 *  - Папки всегда раскрыты: сворачивает только пользователь вручную.
 *  - Пересборка только при смене выбранной части или состава частей.
 *  - Изменения значений обновляют показатели на месте (updateDisplay),
 *    папки при этом не трогаются.
 */
export class SettingsPanel {
  readonly root: HTMLElement;
  private inspectorHost: HTMLElement;
  private gui: GUI | null = null;

  /** Слот последней собранной панели (undefined = ещё не собирали). */
  private lastSlot: BodySlot | null | undefined = undefined;
  private lastPartCount = -1;
  /** Изменение пришло из самой панели — не переписываем поля под рукой. */
  private selfEdit = false;

  constructor(
    private readonly state: EditorState,
    private readonly onClose: () => void,
  ) {
    this.root = el('div', {
      style: 'flex:1;display:flex;flex-direction:column;overflow:hidden;min-width:0;',
    });

    // Шапка: заголовок + удаление + закрытие
    const header = el('div', {
      style: 'display:flex;align-items:center;gap:4px;padding:6px 8px;border-bottom:1px solid #2a2f38;flex-shrink:0;',
    });
    header.appendChild(el('div', {
      textContent: 'Настройки',
      style: 'font:600 12px system-ui;color:#e8eaed;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',
    }));

    const delBtn = el('button', {
      innerHTML: '<i class="fa-solid fa-trash"></i>',
      title: 'Удалить выбранную часть',
      style: 'background:transparent;border:1px solid #5a3a3a;border-radius:6px;color:#e8a9a0;cursor:pointer;font-size:12px;padding:4px 7px;',
    });
    delBtn.addEventListener('click', () => {
      const slot = this.state.getSelectedSlot();
      const part = slot ? this.state.getConfig().bodyParts.find((p) => p.slot === slot) : null;
      if (!part) return;
      const isBase = layerOfSlot(part.slot) === 'base';
      const msg = isBase
        ? `Удалить часть «${part.slot}»? Анимации для неё будут очищены. Вернуть можно кнопкой «Дополнить скелет».`
        : `Удалить «${part.slot}»? Анимации для неё будут очищены.`;
      if (confirm(msg)) this.state.removePart(part.slot);
    });
    header.appendChild(delBtn);

    const closeBtn = el('button', {
      innerHTML: '<i class="fa-solid fa-xmark"></i>',
      title: 'Скрыть панель настроек',
      style: 'background:transparent;border:1px solid #3a4150;border-radius:6px;color:#c9ced6;cursor:pointer;font-size:13px;padding:4px 7px;',
    });
    closeBtn.addEventListener('click', () => this.onClose());
    header.appendChild(closeBtn);
    this.root.appendChild(header);

    this.inspectorHost = el('div', { style: 'flex:1;overflow-y:auto;overflow-x:hidden;padding:10px;' });
    this.root.appendChild(this.inspectorHost);

    state.subscribe(() => this.onStateChanged());
    void this.renderInspector();
  }

  private onStateChanged() {
    if (this.selfEdit) return;
    // Если пользователь вводит значение в поле — обновим показатели, когда закончит.
    if (this.gui?.domElement.contains(document.activeElement)) return;
    this.refreshDisplays();
  }

  /** Обновить цифры на месте, без пересборки GUI. */
  private refreshDisplays() {
    if (!this.gui) return;
    for (const c of this.gui.controllersRecursive()) c.updateDisplay();
  }

  private renderInspector() {
    const part = this.state.getSelectedPart();
    const slot = part?.slot ?? null;
    const partCount = this.state.getConfig().bodyParts.length;

    // Тот же слот и тот же состав частей — только обновить показатели.
    if (slot === this.lastSlot && partCount === this.lastPartCount && this.gui) {
      this.refreshDisplays();
      return;
    }

    // Полная пересборка: сменилась часть или изменился состав частей.
    this.lastSlot = slot;
    this.lastPartCount = partCount;
    if (this.gui) { this.gui.destroy(); this.gui = null; }
    this.inspectorHost.innerHTML = '';

    if (!part) {
      this.inspectorHost.appendChild(el('div', {
        textContent: 'Выберите часть на карте тела или кликните модель на сцене.',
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
    this.gui = new GUI({ container: host, width: 250 });

    // Запись в состояние из панели не должна переписывать поля.
    const edit = (fn: () => void) => {
      this.selfEdit = true;
      try { fn(); } finally { queueMicrotask(() => { this.selfEdit = false; }); }
    };
    // Папка, которая всегда раскрыта.
    const folder = (parent: GUI, name: string): GUI => {
      const f = parent.addFolder(name);
      f.open();
      return f;
    };

    // === Identity ===
    const idf = folder(this.gui, 'Identity');
    const idProxy: any = { id: part.id, type: part.type };
    idf.add(idProxy, 'id').name('id').disable();
    idf.add(idProxy, 'type').name('type (папка моделей)').onChange((v: string) => {
      edit(() => this.state.patchPart(part.slot, (p) => { p.type = v || 'part'; }, false));
      this.refreshDisplays();
    });

    // === Transform ===
    const tf = folder(this.gui, 'Transform');
    for (const kind of ['position', 'rotation', 'scale'] as const) {
      const isLocal = !!part.parent && kind === 'position';
      const f = folder(tf, isLocal ? `${kind} (локально от ${part.parent})` : kind);
      const proxy: any = { x: part[kind].x, y: part[kind].y, z: part[kind].z };
      for (const axis of ['x', 'y', 'z'] as const) {
        f.add(proxy, axis).step(0.01).onChange((v: number) => {
          edit(() => this.state.patchPart(part.slot, (p) => { p[kind][axis] = v; }, false));
        });
      }
    }

    // === Material ===
    const mf = folder(this.gui, 'Material');
    const mProxy: any = {
      color: part.material.color,
      metalness: part.material.metalness ?? 0,
      roughness: part.material.roughness ?? 0.5,
    };
    mf.addColor(mProxy, 'color').onChange((v: string) => {
      edit(() => this.state.patchPart(part.slot, (p) => { p.material.color = v; }, false));
    });
    mf.add(mProxy, 'metalness', 0, 1, 0.01).onChange((v: number) => {
      edit(() => this.state.patchPart(part.slot, (p) => { p.material.metalness = v; }, false));
    });
    mf.add(mProxy, 'roughness', 0, 1, 0.01).onChange((v: number) => {
      edit(() => this.state.patchPart(slot, (p) => { p.material.roughness = v; }, false));
    });

    // === Follow (привязка «марионетка») ===
    const allSlots = this.state.getConfig().bodyParts.map((p) => p.slot);
    const ff = folder(this.gui, 'Follow (привязка)');
    const followProxy: any = {
      follow: part.follow === null ? 'none' : ((part.follow as any)?.target ?? 'parent'),
      position: part.follow ? (part.follow as any).position !== false : true,
      rotation: part.follow ? (part.follow as any).rotation !== false : true,
    };
    const rebuildFollow = () => {
      edit(() => this.state.selectSlot(part.slot)); // structural → пересборка сцены
    };
    ff.add(followProxy, 'follow', ['parent', 'none', ...allSlots] as any)
      .name('следует за')
      .onChange((v: string) => {
        edit(() => {
          this.state.patchPart(part.slot, (p) => {
            if (v === 'parent') delete p.follow;
            else if (v === 'none') p.follow = null;
            else p.follow = { target: v as BodySlot, position: followProxy.position, rotation: followProxy.rotation };
          }, false);
        });
        rebuildFollow();
      });
    ff.add(followProxy, 'position').name('следовать позиции').onChange((v: boolean) => {
      edit(() => {
        this.state.patchPart(part.slot, (p) => {
          const cur = p.follow;
          if (cur === undefined) p.follow = { position: v, rotation: true };
          else if (cur === null) p.follow = v ? { position: true, rotation: false } : null;
          else {
            p.follow = { target: cur.target, position: v, rotation: cur.rotation === true };
            if (!p.follow.position && !p.follow.rotation) p.follow = null;
          }
        }, false);
      });
      rebuildFollow();
    });
    ff.add(followProxy, 'rotation').name('следовать повороту').onChange((v: boolean) => {
      edit(() => {
        this.state.patchPart(part.slot, (p) => {
          const cur = p.follow;
          if (cur === undefined) p.follow = { position: true, rotation: v };
          else if (cur === null) p.follow = v ? { position: false, rotation: true } : null;
          else {
            p.follow = { target: cur.target, position: cur.position === true, rotation: v };
            if (!p.follow.position && !p.follow.rotation) p.follow = null;
          }
        }, false);
      });
      rebuildFollow();
    });
  }
}
