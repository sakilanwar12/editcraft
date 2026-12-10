import '@unieditor/styles/editor.css';
import '@unieditor/extensions/katex.css';
import { createDataUrlUploadAdapter, createEditor } from '@unieditor/core';
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';
import { renderToHTML } from '@unieditor/renderer';

const sample = `
<h1>Ship content faster</h1>
<p>UniEditor is a <strong>framework-independent</strong> block editor built on TipTap and ProseMirror. This exact document can be opened in the React, Vue or Angular playgrounds without conversion.</p>
<blockquote><p>One schema. One serializer. Every framework.</p></blockquote>
<h2>What you can do</h2>
<ul>
  <li>Type <code>/</code> to insert any block</li>
  <li>Select text for the bubble toolbar</li>
  <li>Drag the gutter handle to reorder blocks</li>
</ul>
<aside class="ue-callout" data-callout-type="tip"><span class="ue-callout-icon">💡</span><div class="ue-callout-content"><p>Images support upload, captions, alt text, alignment and resizing.</p></div></aside>
<h2>Code, tables and more</h2>
<pre><code class="language-typescript">const editor = createEditor({
  element: '#editor',
  placeholder: 'Start writing…',
  onChange: (doc) => console.log(doc),
});</code></pre>
<table><tbody><tr><th><p>Package</p></th><th><p>Purpose</p></th></tr><tr><td><p>@unieditor/core</p></td><td><p>Engine and schema</p></td></tr><tr><td><p>@unieditor/react</p></td><td><p>React bindings</p></td></tr></tbody></table>
`;

let activeTab: 'json' | 'html' | 'markdown' | 'render' = 'json';

const editor = createEditor({
  element: '#editor',
  content: sample,
  placeholder: 'Start writing, or type / for blocks…',
  theme: 'light',
  upload: createDataUrlUploadAdapter(),
  extensions: advancedExtensions(),
  slashCommands: advancedSlashCommands,
  autosave: {
    delay: 1200,
    onSave: (doc) => {
      localStorage.setItem('unieditor:vanilla', JSON.stringify(doc));
      flash('Autosaved');
    },
  },
});

const output = document.querySelector<HTMLElement>('#output')!;
const rendered = document.querySelector<HTMLElement>('#rendered')!;
editor.on('change', () => updateOutput());
updateOutput();

function updateOutput() {
  if (activeTab === 'render') {
    rendered.innerHTML = renderToHTML(editor.getContent(), { theme: editor.getTheme() });
    return;
  }
  output.textContent =
    activeTab === 'json'
      ? JSON.stringify(editor.getContent(), null, 2)
      : activeTab === 'html'
        ? editor.getHTML()
        : editor.getMarkdown();
}

const layout = document.querySelector<HTMLElement>('.layout')!;
const previewToggle = document.querySelector<HTMLButtonElement>('#preview-toggle')!;

function setPreviewOpen(open: boolean) {
  layout.classList.toggle('is-collapsed', !open);
  previewToggle.setAttribute('aria-expanded', String(open));
  previewToggle.textContent = open ? 'Hide preview' : 'Show preview';
}

previewToggle.addEventListener('click', () => setPreviewOpen(layout.classList.contains('is-collapsed')));
document.querySelector<HTMLButtonElement>('#preview-close')!.addEventListener('click', () => {
  setPreviewOpen(false);
  previewToggle.focus();
});
setPreviewOpen(false);

document.querySelectorAll<HTMLButtonElement>('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((node) => node.classList.remove('is-active'));
    tab.classList.add('is-active');
    activeTab = tab.dataset.tab as typeof activeTab;
    const isRender = activeTab === 'render';
    output.hidden = isRender;
    rendered.hidden = !isRender;
    updateOutput();
  });
});

const themeButton = document.querySelector<HTMLButtonElement>('#theme')!;
themeButton.addEventListener('click', () => {
  const next = editor.getTheme() === 'dark' ? 'light' : 'dark';
  editor.setTheme(next);
  document.documentElement.dataset.pageTheme = next;
  themeButton.textContent = next === 'dark' ? 'Light theme' : 'Dark theme';
  updateOutput();
});

const readonlyButton = document.querySelector<HTMLButtonElement>('#readonly')!;
readonlyButton.addEventListener('click', () => {
  const next = !editor.isEditable();
  editor.setEditable(next);
  readonlyButton.textContent = next ? 'Read-only' : 'Editable';
});

document.querySelector<HTMLButtonElement>('#save')!.addEventListener('click', () => {
  localStorage.setItem('unieditor:vanilla', JSON.stringify(editor.getContent()));
});

function flash(message: string) {
  const hint = document.querySelector<HTMLElement>('.hint');
  if (!hint) return;
  const original = hint.innerHTML;
  hint.textContent = message;
  setTimeout(() => (hint.innerHTML = original), 1600);
}

const stored = localStorage.getItem('unieditor:vanilla');
if (stored) {
  try {
    editor.setContent(JSON.parse(stored));
  } catch {
    /* ignore corrupt storage */
  }
}

// Expose for Playwright / console experiments.
(window as unknown as { editor: typeof editor }).editor = editor;
