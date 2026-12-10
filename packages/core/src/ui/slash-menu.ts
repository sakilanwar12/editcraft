import type { RichEditorInstance, SlashCommandItem } from '../types';
import { filterSlashCommands } from './slash-commands';
import { icon } from './icons';
import { el } from './dom';

export interface SlashMenuOptions {
  getCommands: () => SlashCommandItem[];
  enabledBlocks?: string[];
  disabledBlocks?: string[];
}

export interface SlashMenuHandle {
  element: HTMLElement;
  open: (query?: string) => void;
  close: () => void;
  isOpen: () => boolean;
  destroy: () => void;
}

interface SlashState {
  from: number;
  to: number;
  query: string;
  items: SlashCommandItem[];
  activeIndex: number;
  slashPos: number;
}

export function createSlashMenu(instance: RichEditorInstance, options: SlashMenuOptions): SlashMenuHandle {
  const editor = instance.tiptap;

  const element = el('div', 'ue-slash-menu');
  element.setAttribute('role', 'listbox');
  element.setAttribute('aria-label', 'Insert block');
  element.hidden = true;

  const header = el('div', 'ue-slash-menu-header');
  header.textContent = 'Blocks';
  const list = el('div', 'ue-slash-list');
  const footer = el('div', 'ue-slash-menu-footer');
  footer.innerHTML = '<span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> select</span><span><kbd>esc</kbd> close</span>';
  element.append(header, list, footer);
  instance.element.append(element);

  let state: SlashState | null = null;

  const getQueryRange = (): { from: number; to: number; query: string; slashPos: number } | null => {
    const { selection } = editor.state;
    if (!selection.empty) return null;
    const { $from } = selection;
    if (!$from.parent.isTextblock) return null;
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\0');
    const match = /(?:^|\s)\/([^\s/]*)$/.exec(textBefore);
    if (!match) return null;
    const query = match[1] ?? '';
    const slashOffset = textBefore.length - query.length - 1;
    const slashPos = $from.start() + slashOffset;
    return { from: slashPos, to: $from.pos, query, slashPos };
  };

  const render = () => {
    if (!state) return;
    list.replaceChildren();
    if (!state.items.length) {
      const empty = el('div', 'ue-slash-empty');
      empty.textContent = 'No blocks match your search';
      list.append(empty);
      return;
    }
    let currentCategory = '';
    state.items.forEach((item, index) => {
      const category = item.category ?? 'Blocks';
      if (category !== currentCategory) {
        currentCategory = category;
        const heading = el('div', 'ue-slash-category');
        heading.textContent = category;
        list.append(heading);
      }
      const button = el('button', 'ue-slash-item');
      button.type = 'button';
      button.setAttribute('role', 'option');
      button.id = `ue-slash-option-${index}`;
      button.setAttribute('aria-selected', String(index === state!.activeIndex));
      button.tabIndex = -1;
      if (index === state!.activeIndex) button.classList.add('is-active');

      const iconNode = el('span', 'ue-slash-icon');
      iconNode.innerHTML = item.icon ? icon(item.icon) : icon('plus');
      const body = el('span', 'ue-slash-item-body');
      const title = el('span', 'ue-slash-item-title');
      title.textContent = item.title;
      const description = el('span', 'ue-slash-item-description');
      description.textContent = item.description ?? '';
      body.append(title, description);
      button.append(iconNode, body);
      button.addEventListener('mousedown', (event) => event.preventDefault());
      button.addEventListener('click', () => execute(index));
      button.addEventListener('mousemove', () => {
        if (!state || state.activeIndex === index) return;
        state.activeIndex = index;
        highlight();
      });
      list.append(button);
    });
    highlight();
  };

  const highlight = () => {
    if (!state) return;
    list.querySelectorAll<HTMLElement>('.ue-slash-item').forEach((node, index) => {
      const active = index === state!.activeIndex;
      node.classList.toggle('is-active', active);
      node.setAttribute('aria-selected', String(active));
      if (active) {
        node.scrollIntoView({ block: 'nearest' });
        element.setAttribute('aria-activedescendant', node.id);
      }
    });
  };

  const position = (slashPos: number) => {
    const coords = editor.view.coordsAtPos(slashPos);
    const rootRect = instance.element.getBoundingClientRect();
    const maxTop = window.innerHeight - 340;
    element.style.position = 'fixed';
    element.style.top = `${Math.max(8, Math.min(maxTop, coords.bottom + 8))}px`;
    element.style.left = `${Math.max(8, Math.min(window.innerWidth - 300, coords.left - rootRect.left > 0 ? coords.left : coords.left))}px`;
  };

  const update = (force = false) => {
    const range = getQueryRange();
    if (!range) {
      if (!force) close();
      return;
    }
    const items = filterSlashCommands(options.getCommands(), range.query, {
      enabledBlocks: options.enabledBlocks,
      disabledBlocks: options.disabledBlocks,
    });
    const sameQuery = state?.query === range.query;
    state = {
      ...range,
      items,
      activeIndex: sameQuery ? Math.min(state?.activeIndex ?? 0, Math.max(0, items.length - 1)) : 0,
    };
    if (element.hidden) {
      element.hidden = false;
      instance.element.classList.add('is-slash-open');
      position(range.slashPos);
    }
    render();
  };

  const open = (query = '') => {
    const range = getQueryRange();
    if (range) update();
    else {
      // Programmatic open (e.g. from a toolbar button): insert a slash first.
      editor.chain().focus().insertContent(query ? `/${query}` : '/').run();
      requestAnimationFrame(() => update(true));
    }
  };

  const close = () => {
    if (element.hidden) return;
    state = null;
    element.hidden = true;
    instance.element.classList.remove('is-slash-open');
  };

  const execute = (index: number) => {
    if (!state) return;
    const item = state.items[index];
    if (!item) return;
    const { from, to } = state;
    close();
    editor.chain().focus().deleteRange({ from, to }).run();
    item.run({
      editor: instance,
      run: (command) => {
        const chain = editor.chain().focus();
        const result = command(chain) as { run?: () => boolean } | boolean | undefined;
        if (result && typeof result === 'object' && typeof result.run === 'function') return result.run();
        if (typeof result === 'boolean') return result;
        return chain.run();
      },
    });
  };

  const onUpdate = () => {
    if (editor.isDestroyed) return;
    update();
  };

  const onSelectionUpdate = () => {
    if (!state) return;
    const range = getQueryRange();
    if (!range) close();
    else if (range.query !== state.query) update();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (element.hidden || !state) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const count = state.items.length;
      if (!count) return;
      state.activeIndex = (state.activeIndex + delta + count) % count;
      highlight();
      return;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      execute(state.activeIndex);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Backspace' && state.query === '') {
      close();
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === '/' && element.hidden) {
      requestAnimationFrame(() => update());
    }
  };

  const onBlur = () => close();
  const onScroll = () => {
    if (state) position(state.slashPos);
  };

  editor.on('update', onUpdate);
  editor.on('selectionUpdate', onSelectionUpdate);
  editor.view.dom.addEventListener('keydown', onKeyDown, true);
  editor.view.dom.addEventListener('keyup', onKeyUp);
  editor.view.dom.addEventListener('blur', onBlur);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onScroll);

  return {
    element,
    open,
    close,
    isOpen: () => !element.hidden,
    destroy: () => {
      editor.off('update', onUpdate);
      editor.off('selectionUpdate', onSelectionUpdate);
      editor.view.dom.removeEventListener('keydown', onKeyDown, true);
      editor.view.dom.removeEventListener('keyup', onKeyUp);
      editor.view.dom.removeEventListener('blur', onBlur);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      element.remove();
    },
  };
}
