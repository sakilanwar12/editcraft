import { Node, mergeAttributes } from '@tiptap/core';

export type CalloutType = 'info' | 'warning' | 'success' | 'danger' | 'tip';
export const CALLOUT_TYPES: CalloutType[] = ['info', 'tip', 'warning', 'success', 'danger'];

const ICONS: Record<CalloutType, string> = {
  info: 'ℹ',
  tip: '💡',
  warning: '⚠',
  success: '✓',
  danger: '✕',
};

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: {
      setCallout: (type?: CalloutType) => ReturnType;
      toggleCallout: (type?: CalloutType) => ReturnType;
      unsetCallout: () => ReturnType;
    };
  }
}

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      type: { default: 'info' as CalloutType },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'aside.ue-callout',
        getAttrs: (element) => ({
          type: (element as HTMLElement).getAttribute('data-callout-type') || 'info',
        }),
      },
      { tag: 'div[data-type="callout"]' },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const type = (node.attrs.type || 'info') as CalloutType;
    return [
      'aside',
      mergeAttributes(HTMLAttributes, {
        class: 'ue-callout',
        'data-callout-type': type,
      }),
      ['span', { class: 'ue-callout-icon', contenteditable: 'false' }, ICONS[type] ?? ICONS.info],
      ['div', { class: 'ue-callout-content' }, 0],
    ];
  },

  addCommands() {
    return {
      setCallout:
        (type: CalloutType = 'info') =>
        ({ commands }) =>
          commands.wrapIn(this.name, { type }),
      toggleCallout:
        (type: CalloutType = 'info') =>
        ({ commands }) =>
          commands.toggleWrap(this.name, { type }),
      unsetCallout:
        () =>
        ({ commands }) =>
          commands.lift(this.name),
    };
  },
});
