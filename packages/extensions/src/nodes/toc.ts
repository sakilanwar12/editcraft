import { Node } from '@tiptap/core';

interface HeadingItem {
  level: number;
  text: string;
  pos: number;
}

function collectHeadings(doc: import('@tiptap/pm/model').Node): HeadingItem[] {
  const headings: HeadingItem[] = [];
  doc.forEach((node, offset) => {
    if (node.type.name === 'heading') {
      headings.push({ level: Number(node.attrs.level) || 1, text: node.textContent, pos: offset });
    }
  });
  return headings;
}

export const TableOfContents = Node.create({
  name: 'tableOfContents',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      title: { default: 'Table of contents' },
      maxLevel: { default: 3 },
    };
  },

  parseHTML() {
    return [{ tag: 'nav[data-toc]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'nav',
      { ...HTMLAttributes, class: 'ue-toc', 'data-toc': '', 'aria-label': String(HTMLAttributes.title ?? 'Table of contents') },
      ['div', { class: 'ue-toc-title' }, String(HTMLAttributes.title ?? 'Table of contents')],
      ['div', { class: 'ue-toc-placeholder' }, 'Table of contents is generated from document headings.'],
    ];
  },

  addNodeView() {
    return ({ node, editor }) => {
      const dom = document.createElement('nav');
      dom.className = 'ue-toc';
      dom.dataset.toc = '';
      dom.contentEditable = 'false';
      dom.setAttribute('aria-label', 'Table of contents');

      const title = document.createElement('div');
      title.className = 'ue-toc-title';
      const list = document.createElement('ol');
      dom.append(title, list);

      const render = () => {
        title.textContent = String(node.attrs.title ?? 'Table of contents');
        const headings = collectHeadings(editor.state.doc).filter(
          (heading) => heading.level <= Number(node.attrs.maxLevel ?? 3),
        );
        list.replaceChildren(
          ...headings.map((heading) => {
            const item = document.createElement('li');
            item.style.marginLeft = `${(heading.level - 1) * 14}px`;
            const link = document.createElement('a');
            link.href = `#ue-heading-${heading.pos}`;
            link.textContent = heading.text || 'Untitled heading';
            link.addEventListener('click', (event) => {
              event.preventDefault();
              editor.chain().focus().setTextSelection(heading.pos + 1).scrollIntoView().run();
            });
            item.append(link);
            return item;
          }),
        );
        if (!headings.length) {
          const empty = document.createElement('div');
          empty.className = 'ue-toc-empty';
          empty.textContent = 'Add headings to build a table of contents.';
          list.replaceChildren(empty);
        }
      };

      render();
      const onUpdate = () => render();
      editor.on('update', onUpdate);

      return {
        dom,
        update: (next) => {
          if (next.type.name !== 'tableOfContents') return false;
          render();
          return true;
        },
        destroy: () => editor.off('update', onUpdate),
        ignoreMutation: () => true,
      };
    };
  },
});
