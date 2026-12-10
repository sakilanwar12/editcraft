import { Node } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    columns: {
      insertColumns: (count?: number) => ReturnType;
      addColumn: () => ReturnType;
      removeColumn: () => ReturnType;
    };
  }
}

export const Column = Node.create({
  name: 'column',
  content: 'block+',
  isolating: true,
  addAttributes() {
    return {
      width: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-column]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, class: 'ue-column', 'data-column': '', style: HTMLAttributes.width ? `flex-basis:${HTMLAttributes.width}` : undefined }, 0];
  },
});

export const Columns = Node.create({
  name: 'columns',
  group: 'block',
  content: 'column+',
  defining: true,

  addAttributes() {
    return {
      count: { default: 2 },
      gap: { default: 18 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-columns]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      {
        ...HTMLAttributes,
        class: 'ue-columns',
        'data-columns': '',
        style: `gap:${Number(HTMLAttributes.gap) || 18}px`,
      },
      0,
    ];
  },

  addCommands() {
    return {
      insertColumns:
        (count = 2) =>
        ({ commands }) => {
          const safeCount = Math.min(4, Math.max(1, count));
          return commands.insertContent({
            type: this.name,
            attrs: { count: safeCount },
            content: Array.from({ length: safeCount }, () => ({
              type: 'column',
              content: [{ type: 'paragraph' }],
            })),
          });
        },
      addColumn:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: 'column', content: [{ type: 'paragraph' }] }),
      removeColumn:
        () =>
        ({ commands }) =>
          commands.deleteNode('column'),
    };
  },
});
