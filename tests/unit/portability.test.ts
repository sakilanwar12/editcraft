import { describe, expect, it } from 'vitest';
import { createEditor } from '@unieditor/core';
import type { RichEditorInstance } from '@unieditor/core';

function mount(content: unknown): RichEditorInstance {
  const element = document.createElement('div');
  document.body.append(element);
  return createEditor({
    element,
    content: content as never,
    toolbar: false,
    slashMenu: false,
    bubbleMenu: false,
    blockHandle: false,
  });
}

describe('cross-instance portability', () => {
  it('round-trips a rich document between independent editor instances', () => {
    const source = mount('<h2>Portable</h2><p><strong>Bold</strong> and <em>italic</em></p>');
    const doc = source.getContent();

    const target = mount(doc);
    expect(target.getHTML()).toContain('<h2>Portable</h2>');
    expect(target.getHTML()).toContain('<strong>Bold</strong>');
    expect(target.getJSON().version).toBe(doc.version);

    target.setContent(target.getMarkdown(), 'markdown');
    expect(target.getText()).toContain('Portable');
    expect(target.getText()).toContain('Bold');

    source.destroy();
    target.destroy();
    document.body.innerHTML = '';
  });

  it('preserves custom block attributes through JSON', () => {
    const source = mount(
      '<figure class="ue-image" data-type="image" data-align="right" data-width="55"><img src="https://example.com/a.png" alt="A"><figcaption>Caption</figcaption></figure>',
    );
    const doc = source.getContent();
    const target = mount(doc);
    const image = target.getContent().content.find((node) => node.type === 'image');
    expect(image?.attrs).toMatchObject({ src: 'https://example.com/a.png', align: 'right', width: 55, caption: 'Caption' });
    source.destroy();
    target.destroy();
    document.body.innerHTML = '';
  });
});
