import { useRef, useState } from 'react';
import { defineNode, createDataUrlUploadAdapter } from '@unieditor/core';
import type { RichDocument } from '@unieditor/core';
import { NodeViewWrapper, RichContent, RichEditor, type ReactBlockProps, type RichEditorRef } from '@unieditor/react';
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';

const StatCard = defineNode({
  name: 'statCard',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      label: { default: 'Metric', parseHTML: (element: HTMLElement) => element.getAttribute('data-label') ?? 'Metric' },
      value: { default: '42', parseHTML: (element: HTMLElement) => element.getAttribute('data-value') ?? '42' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-stat-card]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      { class: 'stat-card', 'data-stat-card': '', 'data-label': HTMLAttributes.label, 'data-value': HTMLAttributes.value },
      `${HTMLAttributes.value} — ${HTMLAttributes.label}`,
    ];
  },
});

function StatCardView({ node, updateAttributes, selected }: ReactBlockProps) {
  return (
    <NodeViewWrapper className={`stat-card${selected ? ' is-selected' : ''}`} data-stat-card="">
      <input
        className="stat-value"
        value={String(node.attrs.value ?? '')}
        onChange={(event) => updateAttributes({ value: event.target.value })}
        aria-label="Metric value"
      />
      <input
        className="stat-label"
        value={String(node.attrs.label ?? '')}
        onChange={(event) => updateAttributes({ label: event.target.value })}
        aria-label="Metric label"
      />
    </NodeViewWrapper>
  );
}

const sample = `
<h1>React, without a second editor</h1>
<p>This playground uses <code>@unieditor/react</code> on top of the same core engine as the vanilla playground. The document below is portable JSON.</p>
<blockquote><p>Controlled or uncontrolled — your choice.</p></blockquote>
<h2>Custom React blocks</h2>
<p>The card below is a custom TipTap node rendered by a React component. It shares the same document state, undo history and serialization.</p>
<div data-stat-card data-label="Weekly active editors" data-value="12,480"></div>
<aside class="ue-callout" data-callout-type="info"><span class="ue-callout-icon">ℹ</span><div class="ue-callout-content"><p>Type <code>/</code> for the slash menu. Select text for the bubble menu.</p></div></aside>
`;

export default function App() {
  const editorRef = useRef<RichEditorRef>(null);
  const [doc, setDoc] = useState<RichDocument | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [readonly, setReadonly] = useState(false);
  const [tab, setTab] = useState<'json' | 'html' | 'markdown' | 'render'>('json');

  const output =
    tab === 'json'
      ? JSON.stringify(doc, null, 2)
      : tab === 'html'
        ? editorRef.current?.getHTML() ?? ''
        : tab === 'markdown'
          ? editorRef.current?.getMarkdown() ?? ''
          : '';

  return (
    <div className="page" data-page-theme={theme}>
      <header className="page-header">
        <div>
          <p className="eyebrow">@unieditor/react</p>
          <h1>React playground</h1>
          <p className="lede">
            React 19, controlled <code>value</code>/<code>onChange</code>, ref API, custom React block components and a
            read-only renderer.
          </p>
        </div>
        <div className="header-actions">
          <button className="btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>
          <button className="btn" onClick={() => setReadonly(!readonly)}>
            {readonly ? 'Make editable' : 'Read-only'}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              const content = editorRef.current?.getContent();
              if (content) {
                localStorage.setItem('unieditor:react', JSON.stringify(content));
              }
            }}
          >
            Save
          </button>
        </div>
      </header>

      <main className="layout">
        <section>
          <RichEditor
            ref={editorRef}
            defaultValue={sample}
            value={doc ?? undefined}
            onChange={setDoc}
            placeholder="Start writing, or type / for blocks…"
            theme={theme}
            editable={!readonly}
            upload={createDataUrlUploadAdapter()}
            extensions={[...advancedExtensions(), StatCard]}
            slashCommands={advancedSlashCommands}
            blockRenderers={{ statCard: StatCardView }}
            minHeight={420}
          />
          <p className="hint">Tip: the stat card is a custom React node view registered through <code>blockRenderers</code>.</p>
        </section>

        <aside className="preview-panel">
          <div className="preview-tabs">
            {(['json', 'html', 'markdown', 'render'] as const).map((item) => (
              <button key={item} className={`tab${tab === item ? ' is-active' : ''}`} onClick={() => setTab(item)}>
                {item === 'render' ? 'Read-only' : item.toUpperCase()}
              </button>
            ))}
          </div>
          {tab === 'render' ? (
            <div className="rendered">{doc ? <RichContent content={doc} theme={theme} /> : null}</div>
          ) : (
            <pre className="output">{output}</pre>
          )}
        </aside>
      </main>
    </div>
  );
}
