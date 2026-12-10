import '@unieditor/styles/editor.css';
import '@unieditor/extensions/katex.css';
import './style.css';
import { marked } from 'marked';
import { createDataUrlUploadAdapter, createEditor } from '@unieditor/core';
import type { RichEditorInstance } from '@unieditor/core';
import { advancedExtensions } from '@unieditor/extensions';

const modules = import.meta.glob('../content/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const order = [
  'getting-started',
  'architecture',
  'react',
  'vue',
  'angular',
  'vanilla',
  'blocks',
  'customization',
  'uploads',
  'serialization',
  'renderer',
  'api',
  'migration',
];

const titles: Record<string, string> = {
  'getting-started': 'Getting started',
  architecture: 'Core architecture',
  react: 'React integration',
  vue: 'Vue integration',
  angular: 'Angular integration',
  vanilla: 'Vanilla JS / TS',
  blocks: 'Blocks & slash commands',
  customization: 'Toolbar & themes',
  uploads: 'Image & file uploads',
  serialization: 'JSON & serialization',
  renderer: 'Read-only renderer',
  api: 'API reference',
  migration: 'Migration guide',
};

const contentEl = document.querySelector<HTMLElement>('#docs-content')!;
const navEl = document.querySelector<HTMLElement>('#docs-nav')!;
const crumbEl = document.querySelector<HTMLElement>('#docs-crumb')!;

let demo: RichEditorInstance | null = null;

function pageFromHash(): string {
  const slug = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return slug && order.includes(slug) ? slug : 'getting-started';
}

function renderNav(active: string) {
  navEl.innerHTML = order
    .map((slug) => `<a href="#/${slug}" class="${slug === active ? 'is-active' : ''}">${titles[slug] ?? slug}</a>`)
    .join('');
}

function renderPage() {
  const slug = pageFromHash();
  const key = `../content/${slug}.md`;
  const markdown = modules[key];
  if (!markdown) {
    contentEl.innerHTML = '<h1>Page not found</h1>';
    return;
  }
  demo?.destroy();
  demo = null;

  contentEl.innerHTML = marked.parse(markdown, { async: false, gfm: true }) as string;
  crumbEl.textContent = titles[slug] ?? slug;
  renderNav(slug);
  document.title = `${titles[slug] ?? slug} — UniEditor docs`;
  window.scrollTo({ top: 0 });

  contentEl.querySelectorAll<HTMLAnchorElement>('a[href^="/docs/"]').forEach((link) => {
    const target = link.getAttribute('href')!.replace('/docs/', '');
    link.setAttribute('href', `#/${target}`);
  });

  if (slug === 'getting-started') {
    const section = document.createElement('section');
    section.className = 'docs-demo';
    section.innerHTML = '<h2>Live editor</h2><p>This is the real core engine running in the documentation site.</p><div id="docs-editor"></div>';
    contentEl.append(section);
    demo = createEditor({
      element: '#docs-editor',
      content: '<h2>Try it here</h2><p>Type <code>/</code> for blocks, select text for the bubble toolbar, or drag the gutter handle.</p>',
      placeholder: 'Start writing…',
      upload: createDataUrlUploadAdapter(),
      extensions: advancedExtensions(),
      minHeight: 220,
    });
  }
}

window.addEventListener('hashchange', renderPage);
renderPage();
