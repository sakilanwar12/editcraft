import type { RichEditorInstance } from '../types';
import { icon } from './icons';
import { el, openPopover } from './dom';

export interface BubbleMenuHandle {
  element: HTMLElement;
  destroy: () => void;
}

interface BubbleAction {
  id: string;
  label: string;
  icon: string;
  active?: () => boolean;
  run: () => void;
}

export function createBubbleMenu(instance: RichEditorInstance): BubbleMenuHandle {
  const editor = instance.tiptap;

  const element = el('div', 'ue-bubble-menu');
  element.setAttribute('role', 'toolbar');
  element.setAttribute('aria-label', 'Selection formatting');
  element.hidden = true;
  instance.element.append(element);

  const chain = () => editor.chain().focus();

  const actions: BubbleAction[] = [
    { id: 'bold', label: 'Bold', icon: 'bold', active: () => editor.isActive('bold'), run: () => chain().toggleBold().run() },
    { id: 'italic', label: 'Italic', icon: 'italic', active: () => editor.isActive('italic'), run: () => chain().toggleItalic().run() },
    { id: 'underline', label: 'Underline', icon: 'underline', active: () => editor.isActive('underline'), run: () => chain().toggleUnderline().run() },
    { id: 'strike', label: 'Strikethrough', icon: 'strike', active: () => editor.isActive('strike'), run: () => chain().toggleStrike().run() },
    { id: 'code', label: 'Inline code', icon: 'code', active: () => editor.isActive('code'), run: () => chain().toggleCode().run() },
    { id: 'highlight', label: 'Highlight', icon: 'highlight', active: () => editor.isActive('highlight'), run: () => chain().toggleHighlight({ color: '#fde68a' }).run() },
  ];

  const buttons = new Map<string, HTMLButtonElement>();

  actions.forEach((action) => {
    const button = el('button', 'ue-bubble-btn');
    button.type = 'button';
    button.innerHTML = icon(action.icon);
    button.title = action.label;
    button.setAttribute('aria-label', action.label);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      action.run();
      refresh();
    });
    element.append(button);
    buttons.set(action.id, button);
  });

  const divider = el('span', 'ue-bubble-divider');
  element.append(divider);

  const linkButton = el('button', 'ue-bubble-btn');
  linkButton.type = 'button';
  linkButton.innerHTML = icon('link');
  linkButton.title = 'Link';
  linkButton.setAttribute('aria-label', 'Link');
  linkButton.addEventListener('mousedown', (event) => event.preventDefault());
  linkButton.addEventListener('click', () => {
    const existing = editor.getAttributes('link').href as string | undefined;
    openPopover({
      anchor: linkButton,
      title: existing ? 'Edit link' : 'Add link',
      fields: [{ name: 'href', label: 'URL', value: existing ?? 'https://', type: 'url', required: true }],
      removeLabel: existing ? 'Remove link' : undefined,
      submitLabel: 'Apply',
      onSubmit: (values) => {
        let href = values.href?.trim();
        if (!href) return false;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('/') && !href.startsWith('#')) href = `https://${href}`;
        chain().extendMarkRange('link').setLink({ href }).run();
        return true;
      },
      onRemove: existing
        ? () => {
            chain().extendMarkRange('link').unsetLink().run();
          }
        : undefined,
    });
  });
  element.append(linkButton);
  buttons.set('link', linkButton);

  const refresh = () => {
    actions.forEach((action) => {
      const button = buttons.get(action.id);
      if (!button) return;
      const active = Boolean(action.active?.());
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    linkButton.classList.toggle('is-active', editor.isActive('link'));
  };

  const hide = () => {
    element.hidden = true;
  };

  const position = () => {
    const { state } = editor;
    const { from, to } = state.selection;
    if (from === to) {
      hide();
      return;
    }
    const start = editor.view.coordsAtPos(from);
    const end = editor.view.coordsAtPos(to);
    const left = Math.max(8, Math.min(window.innerWidth - element.offsetWidth - 8, (start.left + end.left) / 2 - element.offsetWidth / 2));
    const top = Math.max(8, start.top - element.offsetHeight - 10);
    element.style.position = 'fixed';
    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
  };

  const show = () => {
    const { state } = editor;
    if (state.selection.empty || !editor.isEditable) {
      hide();
      return;
    }
    element.hidden = false;
    refresh();
    requestAnimationFrame(position);
  };

  const onSelectionUpdate = () => show();
  const onTransaction = () => {
    if (!element.hidden) refresh();
  };
  const onBlur = ({ event }: { event: FocusEvent }) => {
    const next = event.relatedTarget as globalThis.Node | null;
    if (next && element.contains(next)) return;
    hide();
  };
  const onScroll = () => {
    if (!element.hidden) position();
  };

  editor.on('selectionUpdate', onSelectionUpdate);
  editor.on('transaction', onTransaction);
  editor.on('blur', onBlur);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onScroll);

  return {
    element,
    destroy: () => {
      editor.off('selectionUpdate', onSelectionUpdate);
      editor.off('transaction', onTransaction);
      editor.off('blur', onBlur);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      element.remove();
    },
  };
}
