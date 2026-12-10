import type { RichEditorInstance, ToolbarConfig, ToolbarItem } from '../types';
import { insertBlock } from '../commands/block';
import { icon } from './icons';
import { el, openActionMenu, openPopover } from './dom';

export interface ToolbarActions {
  openImage: () => void;
  openVideo: () => void;
  openFile: () => void;
}

export interface ToolbarHandle {
  element: HTMLElement;
  refresh: () => void;
  destroy: () => void;
  addItem: (item: ToolbarItem) => void;
}

type ButtonSpec = {
  id: string;
  label: string;
  icon: string;
  run: () => void;
  isActive?: () => boolean;
  isEnabled?: () => boolean;
};

const FONT_SIZES = ['12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px', '48px'];

const BLOCK_OPTIONS = [
  { value: 'paragraph', label: 'Text' },
  { value: 'heading-1', label: 'Heading 1' },
  { value: 'heading-2', label: 'Heading 2' },
  { value: 'heading-3', label: 'Heading 3' },
  { value: 'heading-4', label: 'Heading 4' },
  { value: 'heading-5', label: 'Heading 5' },
  { value: 'heading-6', label: 'Heading 6' },
  { value: 'bulletList', label: 'Bulleted list' },
  { value: 'orderedList', label: 'Numbered list' },
  { value: 'taskList', label: 'To-do list' },
  { value: 'blockquote', label: 'Quote' },
  { value: 'codeBlock', label: 'Code block' },
];

export function createToolbar(
  instance: RichEditorInstance,
  config: boolean | ToolbarConfig,
  actions: ToolbarActions,
): ToolbarHandle {
  const editor = instance.tiptap;
  const options: ToolbarConfig = typeof config === 'object' ? config : {};
  const root = el('div', 'ue-toolbar');
  root.setAttribute('role', 'toolbar');
  root.setAttribute('aria-label', 'Formatting toolbar');

  const buttons = new Map<string, { button: HTMLButtonElement; spec: ButtonSpec }>();
  const groups: HTMLElement[] = [];
  const customItemNodes: HTMLElement[] = [];
  let blockSelect: HTMLSelectElement | null = null;
  let alignSelect: HTMLSelectElement | null = null;
  let fontSizeSelect: HTMLSelectElement | null = null;
  let colorInput: HTMLInputElement | null = null;
  let highlightInput: HTMLInputElement | null = null;
  let counter: HTMLElement | null = null;

  const isAllowed = (id: string): boolean => {
    if (options.show?.length && !options.show.includes(id)) return false;
    if (options.hide?.includes(id)) return false;
    return true;
  };

  const chain = () => editor.chain().focus();

  const group = (name: string): HTMLElement => {
    const node = el('div', 'ue-toolbar-group');
    node.dataset.group = name;
    root.append(node);
    groups.push(node);
    return node;
  };

  const addButton = (parent: HTMLElement, spec: ButtonSpec) => {
    if (!isAllowed(spec.id)) return;
    const button = el('button', 'ue-tb-btn');
    button.type = 'button';
    button.dataset.item = spec.id;
    button.innerHTML = icon(spec.icon);
    button.title = spec.label;
    button.setAttribute('aria-label', spec.label);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      spec.run();
      refresh();
    });
    parent.append(button);
    buttons.set(spec.id, { button, spec });
  };

  const addSelect = (parent: HTMLElement, id: string, label: string, values: { value: string; label: string }[], onChange: (value: string) => void) => {
    if (!isAllowed(id)) return null;
    const wrapper = el('label', 'ue-select-wrap');
    wrapper.title = label;
    const select = el('select', 'ue-tb-select');
    select.dataset.item = id;
    select.setAttribute('aria-label', label);
    values.forEach(({ value, label: text }) => {
      const option = el('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    });
    select.addEventListener('change', () => {
      onChange(select.value);
      refresh();
    });
    wrapper.append(select);
    parent.append(wrapper);
    return select;
  };

  // History
  const history = group('history');
  addButton(history, { id: 'undo', label: 'Undo (Ctrl+Z)', icon: 'undo', run: () => instance.undo(), isEnabled: () => instance.canUndo() });
  addButton(history, { id: 'redo', label: 'Redo (Ctrl+Shift+Z)', icon: 'redo', run: () => instance.redo(), isEnabled: () => instance.canRedo() });

  // Block type
  if (isAllowed('blockType')) {
    const blockGroup = group('block-type');
    blockSelect = addSelect(blockGroup, 'blockType', 'Block type', BLOCK_OPTIONS, (value) => {
      insertBlock(editor, value as never);
    });
    if (blockSelect) blockSelect.classList.add('ue-block-select');
  }

  // Inline formatting
  const inline = group('inline');
  addButton(inline, { id: 'bold', label: 'Bold (Ctrl+B)', icon: 'bold', run: () => chain().toggleBold().run(), isActive: () => editor.isActive('bold') });
  addButton(inline, { id: 'italic', label: 'Italic (Ctrl+I)', icon: 'italic', run: () => chain().toggleItalic().run(), isActive: () => editor.isActive('italic') });
  addButton(inline, { id: 'underline', label: 'Underline (Ctrl+U)', icon: 'underline', run: () => chain().toggleUnderline().run(), isActive: () => editor.isActive('underline') });
  addButton(inline, { id: 'strike', label: 'Strikethrough', icon: 'strike', run: () => chain().toggleStrike().run(), isActive: () => editor.isActive('strike') });
  addButton(inline, { id: 'code', label: 'Inline code', icon: 'code', run: () => chain().toggleCode().run(), isActive: () => editor.isActive('code') });
  addButton(inline, { id: 'superscript', label: 'Superscript', icon: 'superscript', run: () => chain().toggleSuperscript().run(), isActive: () => editor.isActive('superscript') });
  addButton(inline, { id: 'subscript', label: 'Subscript', icon: 'subscript', run: () => chain().toggleSubscript().run(), isActive: () => editor.isActive('subscript') });

  // Colors and typography
  const typography = group('typography');
  if (isAllowed('color')) {
    const label = el('label', 'ue-color-wrap');
    label.title = 'Text color';
    colorInput = el('input', 'ue-color-input');
    colorInput.type = 'color';
    colorInput.value = '#2563eb';
    colorInput.setAttribute('aria-label', 'Text color');
    colorInput.addEventListener('input', () => {
      if (colorInput?.value) chain().setColor(colorInput.value).run();
      refresh();
    });
    label.append(colorInput);
    label.append(el('span', 'ue-color-swatch-label', undefined));
    typography.append(label);
  }
  if (isAllowed('highlight')) {
    const label = el('label', 'ue-color-wrap ue-highlight-wrap');
    label.title = 'Highlight color';
    highlightInput = el('input', 'ue-color-input');
    highlightInput.type = 'color';
    highlightInput.value = '#fde68a';
    highlightInput.setAttribute('aria-label', 'Highlight color');
    highlightInput.addEventListener('input', () => {
      if (highlightInput?.value) chain().setHighlight({ color: highlightInput.value }).run();
      refresh();
    });
    label.append(highlightInput);
    typography.append(label);
  }
  if (isAllowed('fontSize')) {
    fontSizeSelect = addSelect(
      typography,
      'fontSize',
      'Font size',
      [{ value: '', label: 'Size' }, ...FONT_SIZES.map((size) => ({ value: size, label: size.replace('px', '') }))],
      (value) => {
        if (value) chain().setFontSize(value).run();
        else chain().unsetFontSize().run();
      },
    );
  }

  // Alignment
  const alignGroup = group('alignment');
  if (isAllowed('align')) {
    alignSelect = addSelect(
      alignGroup,
      'align',
      'Text alignment',
      [
        { value: 'left', label: 'Align left' },
        { value: 'center', label: 'Align center' },
        { value: 'right', label: 'Align right' },
        { value: 'justify', label: 'Justify' },
      ],
      (value) => {
        if (editor.isActive('image')) {
          chain().updateAttributes('image', { align: value === 'justify' ? 'left' : value }).run();
        } else {
          chain().setTextAlign(value).run();
        }
      },
    );
  }
  addButton(alignGroup, { id: 'link', label: 'Link (Ctrl+K)', icon: 'link', run: () => openLinkPopover(), isActive: () => editor.isActive('link') });
  addButton(alignGroup, {
    id: 'clearFormatting',
    label: 'Clear formatting',
    icon: 'close',
    run: () => chain().unsetAllMarks().clearNodes().run(),
  });

  // Insert blocks
  const insert = group('insert');
  addButton(insert, { id: 'image', label: 'Insert image', icon: 'image', run: actions.openImage });
  addButton(insert, { id: 'video', label: 'Embed video', icon: 'video', run: actions.openVideo });
  addButton(insert, { id: 'table', label: 'Table', icon: 'table', run: () => openTableMenu() });
  addButton(insert, { id: 'codeBlock', label: 'Code block', icon: 'codeBlock', run: () => chain().toggleCodeBlock().run(), isActive: () => editor.isActive('codeBlock') });
  addButton(insert, {
    id: 'callout',
    label: 'Callout',
    icon: 'callout',
    run: () =>
      openActionMenu(buttons.get('callout')!.button, [
        { label: 'Info callout', run: () => chain().setCallout('info').run() },
        { label: 'Tip callout', run: () => chain().setCallout('tip').run() },
        { label: 'Warning callout', run: () => chain().setCallout('warning').run() },
        { label: 'Success callout', run: () => chain().setCallout('success').run() },
        { label: 'Danger callout', run: () => chain().setCallout('danger').run() },
      ]),
  });
  addButton(insert, { id: 'toggle', label: 'Toggle block', icon: 'toggle', run: () => chain().setToggleBlock('Toggle').run() });
  addButton(insert, { id: 'divider', label: 'Divider', icon: 'divider', run: () => chain().setHorizontalRule().run() });
  addButton(insert, { id: 'file', label: 'Attach file', icon: 'file', run: actions.openFile });

  // Overflow menu for extras
  addButton(insert, {
    id: 'more',
    label: 'More blocks',
    icon: 'more',
    run: () => {
      const anchor = buttons.get('more')!.button;
      openActionMenu(anchor, [
        { label: 'Two columns', run: () => insertBlock(editor, 'columns') },
        { label: 'Table of contents', run: () => insertBlock(editor, 'tableOfContents') },
        { label: 'Math / LaTeX', run: () => insertBlock(editor, 'mathBlock') },
        { label: 'Image gallery', run: () => insertBlock(editor, 'imageGallery') },
        { label: 'Line numbers in code', run: () => chain().updateAttributes('codeBlock', { lineNumbers: true }).run() },
      ]);
    },
  });

  // Character count
  if (options.characterCount !== false) {
    const status = group('status');
    counter = el('span', 'ue-character-count');
    counter.setAttribute('aria-live', 'polite');
    status.append(counter);
  }

  // Custom toolbar buttons
  (options.custom ?? []).forEach((item) => {
    const button = el('button', 'ue-tb-btn');
    button.type = 'button';
    button.innerHTML = item.icon ? icon(item.icon) : (item.label[0] ?? '?');
    button.title = item.label;
    button.setAttribute('aria-label', item.label);
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      item.run(instance);
      refresh();
    });
    root.append(button);
    customItemNodes.push(button);
  });

  function openLinkPopover() {
    const existing = editor.getAttributes('link').href as string | undefined;
    const anchor = buttons.get('link')?.button;
    if (!anchor) return;
    const selectedText = editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ');
    openPopover({
      anchor,
      title: existing ? 'Edit link' : 'Add link',
      fields: [{ name: 'href', label: 'URL', placeholder: 'https://example.com', value: existing ?? 'https://', type: 'url', required: true }],
      submitLabel: 'Apply',
      removeLabel: existing ? 'Remove link' : undefined,
      onSubmit: (values) => {
        const href = values.href?.trim();
        if (!href) return false;
        let url = href;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith('/') && !url.startsWith('#')) url = `https://${url}`;
        if (selectedText && !existing) {
          chain().setLink({ href: url }).run();
        } else {
          chain().extendMarkRange('link').setLink({ href: url }).run();
        }
        return true;
      },
      onRemove: existing
        ? () => {
            chain().extendMarkRange('link').unsetLink().run();
          }
        : undefined,
    });
  }

  function openTableMenu() {
    const anchor = buttons.get('table')?.button;
    if (!anchor) return;
    const inTable = editor.isActive('table');
    openActionMenu(anchor, [
      { label: 'Insert table', run: () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
      { label: 'Add row above', disabled: !inTable, run: () => chain().addRowBefore().run() },
      { label: 'Add row below', disabled: !inTable, run: () => chain().addRowAfter().run() },
      { label: 'Delete row', disabled: !inTable, run: () => chain().deleteRow().run() },
      { label: 'Add column left', disabled: !inTable, run: () => chain().addColumnBefore().run() },
      { label: 'Add column right', disabled: !inTable, run: () => chain().addColumnAfter().run() },
      { label: 'Delete column', disabled: !inTable, run: () => chain().deleteColumn().run() },
      { label: 'Toggle header row', disabled: !inTable, run: () => chain().toggleHeaderRow().run() },
      { label: 'Toggle header column', disabled: !inTable, run: () => chain().toggleHeaderColumn().run() },
      { label: 'Merge cells', disabled: !inTable, run: () => chain().mergeCells().run() },
      { label: 'Split cell', disabled: !inTable, run: () => chain().splitCell().run() },
      { label: 'Delete table', disabled: !inTable, destructive: true, run: () => chain().deleteTable().run() },
    ]);
  }

  function refresh() {
    buttons.forEach(({ button, spec }) => {
      button.setAttribute('aria-pressed', String(Boolean(spec.isActive?.())));
      const enabled = spec.isEnabled ? spec.isEnabled() : true;
      button.disabled = !enabled;
      button.classList.toggle('is-active', Boolean(spec.isActive?.()));
    });

    if (blockSelect) {
      let value = 'paragraph';
      const heading = [1, 2, 3, 4, 5, 6].find((level) => editor.isActive('heading', { level }));
      if (heading) value = `heading-${heading}`;
      else if (editor.isActive('bulletList')) value = 'bulletList';
      else if (editor.isActive('orderedList')) value = 'orderedList';
      else if (editor.isActive('taskList')) value = 'taskList';
      else if (editor.isActive('blockquote')) value = 'blockquote';
      else if (editor.isActive('codeBlock')) value = 'codeBlock';
      if (document.activeElement !== blockSelect) blockSelect.value = value;
    }

    if (alignSelect) {
      const imageAlign = editor.isActive('image') ? (editor.getAttributes('image').align as string | undefined) : undefined;
      const current = imageAlign ?? ['left', 'center', 'right', 'justify'].find((align) => editor.isActive({ textAlign: align }));
      if (current && document.activeElement !== alignSelect) alignSelect.value = current;
    }

    if (fontSizeSelect) {
      const size = (editor.getAttributes('textStyle').fontSize as string | undefined) ?? '';
      if (document.activeElement !== fontSizeSelect) fontSizeSelect.value = size;
    }

    const color = editor.getAttributes('textStyle').color as string | undefined;
    if (colorInput) {
      colorInput.parentElement?.classList.toggle('is-active', Boolean(color));
      if (color) colorInput.value = color;
    }
    const highlight = editor.getAttributes('highlight').color as string | undefined;
    if (highlightInput) {
      highlightInput.parentElement?.classList.toggle('is-active', Boolean(highlight));
      if (highlight) highlightInput.value = highlight;
    }

    if (counter) {
      const characters = (editor.storage.characterCount?.characters?.() as number | undefined) ?? 0;
      const words = (editor.storage.characterCount?.words?.() as number | undefined) ?? 0;
      counter.textContent = `${words} ${words === 1 ? 'word' : 'words'} · ${characters} ${characters === 1 ? 'character' : 'characters'}`;
    }

    buttons.get('undo')?.button.toggleAttribute('disabled', !instance.canUndo());
    buttons.get('redo')?.button.toggleAttribute('disabled', !instance.canRedo());
  }

  function addItem(item: ToolbarItem) {
    const button = el('button', 'ue-tb-btn');
    button.type = 'button';
    button.title = item.label;
    button.setAttribute('aria-label', item.label);
    button.innerHTML = item.icon ? icon(item.icon) : (item.label[0] ?? '?');
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      item.run(instance);
      refresh();
    });
    root.append(button);
    customItemNodes.push(button);
  }

  const onTransaction = () => refresh();
  const onSelection = () => refresh();
  editor.on('transaction', onTransaction);
  editor.on('selectionUpdate', onSelection);
  refresh();

  return {
    element: root,
    refresh,
    addItem,
    destroy: () => {
      editor.off('transaction', onTransaction);
      editor.off('selectionUpdate', onSelection);
      customItemNodes.forEach((node) => node.remove());
      groups.forEach((node) => node.remove());
      root.remove();
    },
  };
}
