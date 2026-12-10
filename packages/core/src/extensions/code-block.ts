import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { createLowlight, common } from 'lowlight';

export const lowlight = createLowlight(common);

const LANGUAGE_LABELS: Record<string, string> = {
  plaintext: 'Plain text',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  html: 'HTML',
  css: 'CSS',
  json: 'JSON',
  bash: 'Bash',
  python: 'Python',
  java: 'Java',
  php: 'PHP',
  sql: 'SQL',
  go: 'Go',
  rust: 'Rust',
  csharp: 'C#',
  cpp: 'C++',
  markdown: 'Markdown',
  yaml: 'YAML',
};

export const CodeBlock = CodeBlockLowlight.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      title: {
        default: '',
        parseHTML: (element) => (element as HTMLElement).getAttribute('data-title') ?? '',
        renderHTML: (attributes) => (attributes.title ? { 'data-title': attributes.title } : {}),
      },
      lineNumbers: {
        default: true,
        parseHTML: (element) => (element as HTMLElement).getAttribute('data-line-numbers') !== 'false',
        renderHTML: (attributes) => ({ 'data-line-numbers': attributes.lineNumbers ? 'true' : 'false' }),
      },
    };
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      let current = node;

      const dom = document.createElement('div');
      dom.className = 'ue-code-block';
      dom.dataset.lineNumbers = node.attrs.lineNumbers ? 'true' : 'false';

      const header = document.createElement('div');
      header.className = 'ue-code-header';
      header.contentEditable = 'false';

      const titleInput = document.createElement('input');
      titleInput.className = 'ue-code-title';
      titleInput.placeholder = 'Code title (optional)';
      titleInput.value = String(node.attrs.title ?? '');
      titleInput.spellcheck = false;
      titleInput.setAttribute('aria-label', 'Code block title');

      const languageSelect = document.createElement('select');
      languageSelect.className = 'ue-code-language';
      languageSelect.setAttribute('aria-label', 'Code language');
      const registered = new Set<string>(lowlight.listLanguages() as string[]);
      [...registered].sort().forEach((language) => {
        const option = document.createElement('option');
        option.value = language;
        option.textContent = LANGUAGE_LABELS[language] ?? language;
        languageSelect.append(option);
      });
      // Languages that are valid but not registered by lowlight's common set.
      Object.keys(LANGUAGE_LABELS)
        .filter((language) => !registered.has(language))
        .forEach((language) => {
          const option = document.createElement('option');
          option.value = language;
          option.textContent = LANGUAGE_LABELS[language] ?? language;
          languageSelect.append(option);
        });
      languageSelect.value = String(node.attrs.language ?? 'plaintext');

      const lineToggle = document.createElement('button');
      lineToggle.type = 'button';
      lineToggle.className = 'ue-code-lines-toggle';
      lineToggle.textContent = '#';
      lineToggle.title = 'Toggle line numbers';
      lineToggle.setAttribute('aria-label', 'Toggle line numbers');
      lineToggle.setAttribute('aria-pressed', String(Boolean(node.attrs.lineNumbers)));

      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'ue-code-copy';
      copyButton.textContent = 'Copy';
      copyButton.setAttribute('aria-label', 'Copy code');

      const body = document.createElement('div');
      body.className = 'ue-code-body';

      const gutter = document.createElement('div');
      gutter.className = 'ue-code-gutter';
      gutter.contentEditable = 'false';
      gutter.setAttribute('aria-hidden', 'true');

      const pre = document.createElement('pre');
      const code = document.createElement('code');
      pre.append(code);
      body.append(gutter, pre);

      header.append(titleInput, languageSelect, lineToggle, copyButton);
      dom.append(header, body);

      const updateAttrs = (attrs: Record<string, unknown>) => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, ...attrs }));
        }
      };

      const renderGutter = () => {
        const lines = Math.max(1, (current.textContent || '\n').split('\n').length);
        const fragment = document.createDocumentFragment();
        for (let i = 1; i <= lines; i++) {
          const line = document.createElement('span');
          line.textContent = String(i);
          fragment.append(line);
        }
        gutter.replaceChildren(fragment);
      };

      const sync = (next: typeof node) => {
        current = next;
        dom.dataset.lineNumbers = next.attrs.lineNumbers ? 'true' : 'false';
        lineToggle.setAttribute('aria-pressed', String(Boolean(next.attrs.lineNumbers)));
        languageSelect.value = String(next.attrs.language ?? 'plaintext');
        if (document.activeElement !== titleInput) titleInput.value = String(next.attrs.title ?? '');
        renderGutter();
        const scrollable = pre;
        gutter.scrollTop = scrollable.scrollTop;
      };

      titleInput.addEventListener('change', () => updateAttrs({ title: titleInput.value }));
      languageSelect.addEventListener('change', () => updateAttrs({ language: languageSelect.value }));
      lineToggle.addEventListener('click', () => updateAttrs({ lineNumbers: !current.attrs.lineNumbers }));
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(current.textContent);
          copyButton.textContent = 'Copied!';
          setTimeout(() => (copyButton.textContent = 'Copy'), 1400);
        } catch {
          copyButton.textContent = 'Failed';
        }
      });
      pre.addEventListener('scroll', () => (gutter.scrollTop = pre.scrollTop));

      sync(node);

      return {
        dom,
        contentDOM: code,
        update: (next) => {
          if (next.type.name !== 'codeBlock') return false;
          sync(next);
          return true;
        },
        stopEvent: (event) => header.contains(event.target as globalThis.Node),
        ignoreMutation: (mutation) => !code.contains(mutation.target as globalThis.Node),
      };
    };
  },
}).configure({
  lowlight,
  defaultLanguage: 'plaintext',
  HTMLAttributes: { class: 'ue-code' },
});

export { LANGUAGE_LABELS };
