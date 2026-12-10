import { describe, expect, it } from 'vitest';
import { documentToMarkdown, markdownToHTML, markdownToText } from '@unieditor/core';
import type { RichDocument } from '@unieditor/core';

const doc: RichDocument = {
  type: 'doc',
  version: 1,
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Hello world' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Bold', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' and ' },
        { type: 'text', text: 'link', marks: [{ type: 'link', attrs: { href: 'https://example.com' } }] },
      ],
    },
    {
      type: 'bulletList',
      content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'One' }] }] },
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Two' }] }] },
      ],
    },
    {
      type: 'taskList',
      content: [
        { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Done' }] }] },
        { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Todo' }] }] },
      ],
    },
    { type: 'codeBlock', attrs: { language: 'ts' }, content: [{ type: 'text', text: 'const x = 1;' }] },
    { type: 'horizontalRule' },
    { type: 'image', attrs: { src: 'https://example.com/a.png', alt: 'A' } },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Name' }] }] },
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Value' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'A' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '1' }] }] },
          ],
        },
      ],
    },
  ],
};

describe('markdown serialization', () => {
  it('exports headings, marks, lists, tasks, code and tables', () => {
    const markdown = documentToMarkdown(doc);
    expect(markdown).toContain('# Hello world');
    expect(markdown).toContain('**Bold**');
    expect(markdown).toContain('[link](https://example.com)');
    expect(markdown).toContain('- One');
    expect(markdown).toContain('- [x] Done');
    expect(markdown).toContain('- [ ] Todo');
    expect(markdown).toContain('```ts');
    expect(markdown).toContain('---');
    expect(markdown).toContain('![A](https://example.com/a.png)');
    expect(markdown).toContain('| Name | Value |');
  });

  it('imports markdown to HTML', () => {
    const html = markdownToHTML('# Title\n\n**bold**');
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('strips markdown for plain text', () => {
    expect(markdownToText('# Title\n\n**bold** [link](https://x.dev)')).toBe('Title\n\nbold link');
  });
});
