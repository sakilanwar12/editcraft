import type { RichEditorInstance } from '../types';
import { deleteBlock, duplicateBlock, getTopLevelBlock, moveBlock, moveBlockToIndex } from '../commands/block';
import { icon } from './icons';
import { el, openActionMenu } from './dom';

export interface BlockHandleHandle {
  element: HTMLElement;
  destroy: () => void;
}

/**
 * Notion-style gutter handle: hover a block to reveal a drag handle with
 * duplicate/delete/move/turn-into actions. Dragging reorders top-level blocks.
 */
export function createBlockHandle(instance: RichEditorInstance): BlockHandleHandle {
  const editor = instance.tiptap;
  const contentEl = editor.view.dom;

  const element = el('div', 'ue-block-handle');
  const button = el('button', 'ue-block-handle-btn');
  button.type = 'button';
  button.draggable = true;
  button.innerHTML = icon('drag');
  button.title = 'Drag to move, click for actions';
  button.setAttribute('aria-label', 'Block actions');
  element.append(button);
  instance.element.append(element);
  element.hidden = true;

  const indicator = el('div', 'ue-drop-indicator');
  instance.element.append(indicator);
  indicator.hidden = true;

  let hoveredIndex = -1;
  let hoveredBlock: HTMLElement | null = null;
  let dragSourceIndex = -1;
  let dropIndex = -1;
  let hideTimer: number | undefined;

  const findBlock = (target: EventTarget | null): { block: HTMLElement; index: number } | null => {
    if (!(target instanceof HTMLElement)) return null;
    const block = target.closest<HTMLElement>('.ue-content > *');
    if (!block || !contentEl.contains(block)) return null;
    try {
      const pos = editor.view.posAtDOM(block, 0);
      const resolved = editor.state.doc.resolve(pos);
      const index = resolved.index(0);
      return { block, index };
    } catch {
      return null;
    }
  };

  const positionHandle = (block: HTMLElement) => {
    const rect = block.getBoundingClientRect();
    element.style.position = 'fixed';
    element.style.top = `${rect.top + Math.min(6, Math.max(0, rect.height / 2 - 12))}px`;
    element.style.left = `${Math.max(4, rect.left - 30)}px`;
  };

  const showFor = (block: HTMLElement, index: number) => {
    hoveredBlock?.classList.remove('ue-block-hovered');
    hoveredBlock = block;
    hoveredIndex = index;
    block.classList.add('ue-block-hovered');
    element.hidden = false;
    positionHandle(block);
  };

  const hide = () => {
    hideTimer = window.setTimeout(() => {
      element.hidden = true;
      hoveredBlock?.classList.remove('ue-block-hovered');
      hoveredBlock = null;
      hoveredIndex = -1;
    }, 280);
  };

  const onMouseMove = (event: MouseEvent) => {
    if (dragSourceIndex >= 0) return;
    if ((event.target as HTMLElement)?.closest('.ue-block-handle')) return;
    const found = findBlock(event.target);
    if (!found) {
      hide();
      return;
    }
    window.clearTimeout(hideTimer);
    showFor(found.block, found.index);
  };

  const onRootLeave = (event: MouseEvent) => {
    const next = event.relatedTarget as globalThis.Node | null;
    if (next && (element.contains(next) || indicator.contains(next) || contentEl.contains(next))) return;
    hide();
  };

  element.addEventListener('mouseenter', () => window.clearTimeout(hideTimer));
  element.addEventListener('mouseleave', hide);
  instance.element.addEventListener('mouseleave', onRootLeave);

  button.addEventListener('dragstart', (event) => {
    dragSourceIndex = hoveredIndex;
    if (dragSourceIndex < 0) return;
    event.dataTransfer?.setData('text/plain', 'ue-block');
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    if (hoveredBlock) {
      const ghost = hoveredBlock.cloneNode(true) as HTMLElement;
      ghost.classList.add('ue-drag-ghost');
      instance.element.append(ghost);
      event.dataTransfer?.setDragImage(ghost, 12, 12);
      setTimeout(() => ghost.remove(), 0);
    }
    element.classList.add('is-dragging');
  });

  button.addEventListener('dragend', () => {
    dragSourceIndex = -1;
    element.classList.remove('is-dragging');
    indicator.hidden = true;
    hoveredBlock?.classList.remove('ue-block-hovered');
  });

  const onDragOver = (event: DragEvent) => {
    if (dragSourceIndex < 0) return;
    const found = findBlock(event.target);
    if (!found) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    const rect = found.block.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    dropIndex = found.index + (after ? 1 : 0);
    indicator.hidden = false;
    indicator.style.position = 'fixed';
    indicator.style.left = `${rect.left}px`;
    indicator.style.width = `${rect.width}px`;
    indicator.style.top = `${after ? rect.bottom : rect.top}px`;
  };

  const onDrop = (event: DragEvent) => {
    if (dragSourceIndex < 0 || dropIndex < 0) return;
    event.preventDefault();
    const from = dragSourceIndex;
    const to = dropIndex;
    dragSourceIndex = -1;
    dropIndex = -1;
    indicator.hidden = true;
    moveBlockToIndex(editor, from, to);
  };

  const onDragLeave = (event: DragEvent) => {
    if (event.relatedTarget && contentEl.contains(event.relatedTarget as globalThis.Node)) return;
    indicator.hidden = true;
  };

  button.addEventListener('click', () => {
    if (hoveredIndex < 0) return;
    const index = hoveredIndex;
    openActionMenu(button, [
      { label: 'Duplicate', hint: '⌘D', run: () => duplicateBlock(editor) },
      { label: 'Move up', run: () => moveBlock(editor, -1) },
      { label: 'Move down', run: () => moveBlock(editor, 1) },
      { label: 'Delete', hint: '⌫', destructive: true, run: () => deleteBlock(editor) },
    ]);
    void index;
  });

  const onScroll = () => {
    if (hoveredBlock) positionHandle(hoveredBlock);
  };

  contentEl.addEventListener('mousemove', onMouseMove);
  contentEl.addEventListener('dragover', onDragOver);
  contentEl.addEventListener('drop', onDrop);
  contentEl.addEventListener('dragleave', onDragLeave);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onScroll);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'd') return;
    const info = getTopLevelBlock(editor);
    if (!info) return;
    event.preventDefault();
    duplicateBlock(editor);
  };
  document.addEventListener('keydown', onKeyDown);

  return {
    element,
    destroy: () => {
      contentEl.removeEventListener('mousemove', onMouseMove);
      instance.element.removeEventListener('mouseleave', onRootLeave);
      contentEl.removeEventListener('dragover', onDragOver);
      contentEl.removeEventListener('drop', onDrop);
      contentEl.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('keydown', onKeyDown);
      element.remove();
      indicator.remove();
    },
  };
}
