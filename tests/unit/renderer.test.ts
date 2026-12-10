import { describe, expect, it } from 'vitest';
import { renderToHTML, renderToPlainText } from '@unieditor/renderer';
import type { RichDocument } from '@unieditor/core';

const doc: RichDocument = {
  type: 'doc',
  version: 1,
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Overview' }] },
    { type: 'tableOfContents', attrs: { title: 'Contents' } },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'A ' },
        { type: 'text', text: 'link', marks: [{ type: 'link', attrs: { href: 'https://example.com' } }] },
        { type: 'text', text: ' and ' },
        { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
      ],
    },
    {
      type: 'callout',
      attrs: { type: 'warning' },
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Careful' }] }],
    },
    {
      type: 'taskList',
      content: [
        { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Done' }] }] },
      ],
    },
    { type: 'codeBlock', attrs: { language: 'js' }, content: [{ type: 'text', text: 'const x = "<tag>";' }] },
    { type: 'image', attrs: { src: 'https://example.com/a.png', alt: 'Alt', caption: 'Caption', align: 'left', width: 60 } },
  ],
};

describe('read-only renderer', () => {
  it('renders semantic, styled HTML', () => {
    const html = renderToHTML(doc);
    expect(html).toContain('class="ue-root ue-render"');
    expect(html).toContain('<h2 id=');
    expect(html).toContain('class="ue-toc"');
    expect(html).toContain('Contents');
    expect(html).toContain('data-callout-type="warning"');
    expect(html).toContain('data-type="taskList"');
    expect(html).toContain('data-checked="true"');
    expect(html).toContain('class="hljs language-js"');
    expect(html).toContain('data-align="left"');
    expect(html).toContain('<figcaption>Caption</figcaption>');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('escapes text and code', () => {
    const html = renderToHTML(doc);
    expect(html).toContain('const x = &quot;&lt;tag&gt;&quot;;');
  });

  it('drops unsafe URLs', () => {
    const html = renderToHTML({
      type: 'doc',
      version: 1,
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'xss', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }],
        },
      ],
    });
    expect(html).toContain('href="#"');
    expect(html).not.toContain('javascript:');
  });

  it('typesets math blocks with KaTeX', () => {
    const html = renderToHTML({
      type: 'doc',
      version: 1,
      content: [{ type: 'mathBlock', attrs: { latex: '\\frac{a}{b} = c^2' } }],
    });
    expect(html).toContain('ue-math-block');
    expect(html).toContain('katex');
    expect(html).toContain('ue-math-source');
  });

  it('renders plain text', () => {
    const text = renderToPlainText(doc);
    expect(text).toContain('Overview');
    expect(text).toContain('A link and bold');
    expect(text).toContain('Done');
  });
});
