import { afterEach, describe, expect, it } from 'vitest';
import {
  createEditor,
  deleteBlock,
  duplicateBlock,
  moveBlock,
  moveBlockToIndex,
  getTopLevelBlock,
} from '@unieditor/core';
import type { RichEditorInstance } from '@unieditor/core';

let editor: RichEditorInstance | null = null;

afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = '';
});

function mount(html: string) {
  const element = document.createElement('div');
  document.body.append(element);
  editor = createEditor({
    element,
    content: html,
    toolbar: false,
    slashMenu: false,
    bubbleMenu: false,
    blockHandle: false,
  });
  return editor;
}

describe('block commands', () => {
  it('duplicates the block containing the selection', () => {
    const instance = mount('<h1>One</h1><p>Two</p>');
    instance.focus('start');
    const info = getTopLevelBlock(instance.tiptap);
    expect(info?.node.type.name).toBe('heading');
    expect(duplicateBlock(instance.tiptap)).toBe(true);
    expect(instance.getContent().content.map((node) => node.type)).toEqual(['heading', 'heading', 'paragraph']);
    expect(instance.getHTML().match(/<h1>/g)).toHaveLength(2);
  });

  it('deletes a block and keeps the document valid', () => {
    const instance = mount('<h1>One</h1><p>Two</p>');
    instance.focus('start');
    expect(deleteBlock(instance.tiptap)).toBe(true);
    expect(instance.getContent().content.map((node) => node.type)).toEqual(['paragraph']);
    expect(instance.getHTML()).not.toContain('<h1>');
  });

  it('moves blocks up and down', () => {
    const instance = mount('<h1>One</h1><p>Two</p><p>Three</p>');
    instance.focus('start');
    expect(moveBlock(instance.tiptap, 1)).toBe(true);
    expect(instance.getContent().content.map((node) => node.type)).toEqual(['paragraph', 'heading', 'paragraph']);
    expect(instance.getText().indexOf('Two')).toBeLessThan(instance.getText().indexOf('One'));
  });

  it('reorders by index', () => {
    const instance = mount('<h1>One</h1><p>Two</p><p>Three</p>');
    expect(moveBlockToIndex(instance.tiptap, 2, 0)).toBe(true);
    const text = instance.getText();
    expect(text.indexOf('Three')).toBeLessThan(text.indexOf('One'));
  });

  it('never leaves an empty document', () => {
    const instance = mount('<p>Only</p>');
    instance.focus('start');
    expect(deleteBlock(instance.tiptap)).toBe(true);
    expect(instance.getContent().content.length).toBeGreaterThan(0);
    expect(instance.getContent().content[0]?.type).toBe('paragraph');
  });
});
