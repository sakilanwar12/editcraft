import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEditor, createDocument, filterSlashCommands, createDefaultSlashCommands } from '@unieditor/core';
import type { RichEditorInstance } from '@unieditor/core';

let editor: RichEditorInstance | null = null;

function mount(content = '<p>Hello</p>') {
  const element = document.createElement('div');
  document.body.append(element);
  editor = createEditor({ element, content, toolbar: false, slashMenu: false, bubbleMenu: false, blockHandle: false });
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = '';
});

describe('createEditor', () => {
  it('mounts and exposes the universal API', () => {
    const instance = mount();
    expect(instance.element.querySelector('.ue-content')).toBeTruthy();
    expect(instance.getHTML()).toContain('Hello');
    expect(instance.getJSON().version).toBe(1);
    expect(instance.getText()).toContain('Hello');
    expect(instance.getStats().blocks).toBeGreaterThan(0);
  });

  it('sets JSON, HTML, Markdown and text content', () => {
    const instance = mount();
    instance.setContent(createDocument([{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Title' }] }]));
    expect(instance.getHTML()).toContain('<h2>Title</h2>');

    instance.setContent('<p><strong>HTML</strong></p>', 'html');
    expect(instance.getHTML()).toContain('<strong>HTML</strong>');

    instance.setContent('# Markdown', 'markdown');
    expect(instance.getHTML()).toContain('<h1>Markdown</h1>');

    instance.setContent('Plain text', 'text');
    expect(instance.getText()).toContain('Plain text');
  });

  it('emits change events and supports subscriptions', () => {
    const instance = mount();
    const listener = vi.fn();
    const unsubscribe = instance.on('change', listener);
    instance.insertText(' world');
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    listener.mockClear();
    instance.insertText('!');
    expect(listener).not.toHaveBeenCalled();
  });

  it('toggles editable mode and theme', () => {
    const instance = mount();
    expect(instance.isEditable()).toBe(true);
    instance.setEditable(false);
    expect(instance.isEditable()).toBe(false);
    expect(instance.element.classList.contains('is-readonly')).toBe(true);
    instance.setTheme('dark');
    expect(instance.getTheme()).toBe('dark');
    expect(instance.element.dataset.theme).toBe('dark');
  });

  it('supports undo and redo', () => {
    const instance = mount();
    instance.insertText(' more');
    expect(instance.getText()).toContain('more');
    instance.undo();
    expect(instance.getText()).not.toContain('more');
    instance.redo();
    expect(instance.getText()).toContain('more');
  });

  it('serializes to markdown and clears content', () => {
    const instance = mount('<h1>Doc</h1><p>Body</p>');
    expect(instance.getMarkdown()).toContain('# Doc');
    instance.clearContent();
    expect(instance.getText().trim()).toBe('');
  });

  it('destroys cleanly and is idempotent', () => {
    const instance = mount();
    const root = instance.element;
    instance.destroy();
    expect(root.isConnected).toBe(false);
    expect(() => instance.destroy()).not.toThrow();
    editor = null;
  });
});

describe('slash commands', () => {
  it('filters by title, keywords and disabled blocks', () => {
    const commands = createDefaultSlashCommands();
    expect(filterSlashCommands(commands, 'head').some((item) => item.id === 'heading-1')).toBe(true);
    expect(filterSlashCommands(commands, 'todo').some((item) => item.id === 'taskList')).toBe(true);
    expect(filterSlashCommands(commands, '', { disabledBlocks: ['table'] }).some((item) => item.id === 'table')).toBe(false);
    expect(filterSlashCommands(commands, 'zzzz')).toHaveLength(0);
  });
});
