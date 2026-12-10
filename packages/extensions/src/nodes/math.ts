import { Node } from '@tiptap/core';
import katex from 'katex';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mathBlock: { setMathBlock: (latex: string) => ReturnType };
  }
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Render LaTeX to KaTeX HTML, falling back to the escaped source on error. */
export function renderLatex(latex: string, displayMode = true): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    return `<code class="ue-math-error">${escapeHtml(latex)}</code>`;
  }
}

export const MathBlock = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      latex: { default: 'E = mc^2' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-math]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      {
        class: 'ue-math-block',
        'data-math': '',
        'data-latex': String(HTMLAttributes.latex ?? ''),
        role: 'math',
        'aria-label': String(HTMLAttributes.latex ?? ''),
      },
      String(HTMLAttributes.latex ?? ''),
    ];
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('div');
      dom.className = 'ue-math-block';
      dom.dataset.math = '';
      dom.setAttribute('role', 'math');
      dom.contentEditable = 'false';
      dom.title = 'Double-click to edit formula';

      const rendered = document.createElement('div');
      rendered.className = 'ue-math-rendered';
      const source = document.createElement('code');
      source.className = 'ue-math-source';
      dom.append(rendered, source);

      const sync = (next: typeof node) => {
        const latex = String(next.attrs.latex ?? '');
        dom.dataset.latex = latex;
        dom.setAttribute('aria-label', latex);
        rendered.innerHTML = renderLatex(latex, true);
        source.textContent = latex;
      };

      dom.addEventListener('dblclick', (event) => {
        event.preventDefault();
        const next = window.prompt('LaTeX formula', String(node.attrs.latex ?? ''));
        if (next == null) return;
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, latex: next }));
        }
      });

      sync(node);
      return {
        dom,
        update: (next) => {
          if (next.type.name !== 'mathBlock') return false;
          sync(next);
          return true;
        },
        ignoreMutation: () => true,
        stopEvent: () => true,
      };
    };
  },

  addCommands() {
    return {
      setMathBlock:
        (latex) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { latex } }),
    };
  },
});
