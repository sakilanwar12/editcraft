import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    toggleBlock: {
      setToggleBlock: (title?: string) => ReturnType;
    };
  }
}

export const ToggleBlock = Node.create({
  name: 'toggleBlock',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      title: { default: 'Toggle' },
      open: {
        default: true,
        parseHTML: (element) => (element as HTMLElement).getAttribute('data-open') !== 'false',
        renderHTML: (attributes) => ({ 'data-open': attributes.open ? 'true' : 'false' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { class: 'ue-toggle', 'data-type': 'toggle' }),
      ['div', { class: 'ue-toggle-header', contenteditable: 'false' }, ['span', { class: 'ue-toggle-chevron' }, '▸'], ['span', { class: 'ue-toggle-title' }, String(node.attrs.title ?? 'Toggle')]],
      ['div', { class: 'ue-toggle-content' }, 0],
    ];
  },

  addCommands() {
    return {
      setToggleBlock:
        (title = 'Toggle') =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { title, open: true },
            content: [{ type: 'paragraph' }],
          }),
    };
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('div');
      dom.className = 'ue-toggle';
      dom.dataset.type = 'toggle';

      const header = document.createElement('div');
      header.className = 'ue-toggle-header';
      header.contentEditable = 'false';

      const chevron = document.createElement('button');
      chevron.type = 'button';
      chevron.className = 'ue-toggle-chevron';
      chevron.setAttribute('aria-label', 'Toggle content');
      chevron.textContent = '▸';

      const title = document.createElement('span');
      title.className = 'ue-toggle-title';
      title.contentEditable = 'true';
      title.spellcheck = false;

      const body = document.createElement('div');
      body.className = 'ue-toggle-content';

      header.append(chevron, title);
      dom.append(header, body);

      let current = node;

      const sync = (next: typeof node, emitTitle = false) => {
        current = next;
        dom.dataset.open = next.attrs.open ? 'true' : 'false';
        chevron.setAttribute('aria-expanded', next.attrs.open ? 'true' : 'false');
        if (!emitTitle) title.textContent = String(next.attrs.title ?? 'Toggle');
      };

      const commitTitle = () => {
        const nextTitle = title.textContent?.trim() || 'Toggle';
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, title: nextTitle }));
        }
      };

      title.addEventListener('blur', commitTitle);
      title.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          title.blur();
        }
      });
      chevron.addEventListener('mousedown', (event) => event.preventDefault());
      chevron.addEventListener('click', () => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          editor.view.dispatch(
            editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, open: !current.attrs.open }),
          );
        }
      });

      dom.addEventListener('click', (event) => {
        if (event.target === chevron || title.contains(event.target as globalThis.Node)) return;
        const target = event.target as HTMLElement;
        if (target.closest('.ue-toggle-content') === null) {
          const pos = typeof getPos === 'function' ? getPos() : undefined;
          if (typeof pos === 'number') {
            editor.view.dispatch(
              editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, open: !current.attrs.open }),
            );
          }
        }
      });

      sync(node);

      return {
        dom,
        contentDOM: body,
        update: (next) => {
          if (next.type.name !== 'toggleBlock') return false;
          sync(next, document.activeElement === title);
          return true;
        },
        stopEvent: (event) => {
          const target = event.target as HTMLElement;
          return target === title || title.contains(target) || target === chevron;
        },
        ignoreMutation: (mutation) =>
          mutation.type === 'selection' ? false : !body.contains(mutation.target as globalThis.Node),
      };
    };
  },
});
