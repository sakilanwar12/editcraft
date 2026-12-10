import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    bookmark: { setBookmark: (options: { url: string; title?: string; description?: string }) => ReturnType };
    buttonBlock: { setButton: (options: { label: string; href: string; style?: 'primary' | 'secondary' }) => ReturnType };
  }
}

export const Bookmark = Node.create({
  name: 'bookmark',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      url: { default: '' },
      title: { default: '' },
      description: { default: '' },
      favicon: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'a[data-bookmark]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const url = String(HTMLAttributes.url ?? '');
    let host = url;
    try {
      host = new URL(url).hostname;
    } catch {
      /* keep raw */
    }
    return [
      'a',
      mergeAttributes(HTMLAttributes, {
        class: 'ue-bookmark',
        'data-bookmark': '',
        href: url,
        target: '_blank',
        rel: 'noopener noreferrer',
      }),
      ['span', { class: 'ue-bookmark-title' }, String(HTMLAttributes.title ?? host)],
      ['span', { class: 'ue-bookmark-url' }, String(HTMLAttributes.description ?? host)],
    ];
  },
  addCommands() {
    return {
      setBookmark:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});

export const ButtonBlock = Node.create({
  name: 'buttonBlock',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      label: { default: 'Click here' },
      href: { default: '' },
      style: { default: 'primary' },
      align: { default: 'left' },
    };
  },
  parseHTML() {
    return [{ tag: 'a[data-button]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      { class: 'ue-button-wrap', style: `text-align:${String(HTMLAttributes.align ?? 'left')}` },
      [
        'a',
        mergeAttributes(HTMLAttributes, {
          class: 'ue-button-block',
          'data-button': '',
          'data-style': String(HTMLAttributes.style ?? 'primary'),
          href: String(HTMLAttributes.href ?? '#'),
          rel: 'noopener noreferrer',
        }),
        String(HTMLAttributes.label ?? 'Click here'),
      ],
    ];
  },
  addCommands() {
    return {
      setButton:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});
