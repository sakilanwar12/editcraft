# UniEditor — Architecture, Public API & Implementation Plan

UniEditor is a framework-agnostic, Notion-style block editor built on TipTap 3 / ProseMirror.
One editing engine, one document schema, one serialization layer; React, Vue, Angular and
Vanilla integrations are thin shells over the same core.

> Scope of this repository: `@unieditor/*` packages, four playgrounds, a documentation site,
> unit/integration tests and a Playwright e2e suite. The editor chrome (toolbar, slash menu,
> bubble menu, block handle) is implemented once in the core as plain DOM, so every framework
> gets identical behaviour without duplicated business logic.

---

## 1. Monorepo layout

```
unieditor/
├─ packages/
│  ├─ core/                 @unieditor/core        engine, schema, API, serialization, UI chrome
│  │  src/
│  │    editor/             createEditor, instance API, events, autosave, theme
│  │    schema/             document schema version, migrations, validation
│  │    extensions/         base extension set, callout, toggle, image, youtube, ...
│  │    commands/           shared command helpers (block move/duplicate/delete)
│  │    serialization/      JSON ⇄ HTML/Markdown/Text
│  │    ui/                 toolbar, slash menu, bubble menu, block handle, DOM helpers
│  │    uploads/            UploadAdapter contract + data-url adapter
│  │    types/              public types
│  │    utils/              tiny helpers (no framework code)
│  ├─ styles/               @unieditor/styles       CSS tokens, themes, toolbar, blocks
│  ├─ extensions/           @unieditor/extensions   advanced blocks + presets
│  ├─ renderer/             @unieditor/renderer     JSON → semantic HTML + framework renderers
│  ├─ react/                @unieditor/react        RichEditor, useEditor, ref API
│  ├─ vue/                  @unieditor/vue          RichEditor, useRichEditor, v-model
│  └─ angular/              @unieditor/angular      standalone component, service, CVA
├─ apps/
│  ├─ playground-vanilla/   Vite app
│  ├─ playground-react/     Vite + React 19
│  ├─ playground-vue/       Vite + Vue 3
│  ├─ playground-angular/   Angular CLI standalone app
│  └─ docs/                 Vite documentation site (markdown-driven)
├─ tests/e2e/               Playwright cross-framework tests
└─ ARCHITECTURE.md
```

## 2. Package dependency graph

```
                 @unieditor/styles        (zero runtime deps)
                        ▲
                        │ CSS import by consumers
@unieditor/core ────────┴───────────────┐
   ▲   ▲   ▲   ▲                        │
   │   │   │   └── @unieditor/renderer ─┘
   │   │   └────── @unieditor/extensions
   │   └────────── @unieditor/react     (peer: react >=18)
   │   └────────── @unieditor/vue       (peer: vue >=3.3)
   └────────────── @unieditor/angular   (peer: @angular/core >=17)
```

Rules enforced by package boundaries:

* `core` never imports a framework, a renderer or the extensions package.
* `extensions` may depend on `core` and on `@tiptap/*`; it never imports a framework.
* `renderer` depends only on `core`'s types and node names.
* Framework packages never contain editing/schema/serialization logic.
* Apps depend on published packages (`workspace:*`) only.

External runtime dependencies (all in `packages/core`):
`@tiptap/core`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-{image,table,
code-block-lowlight,text-align,text-style,color,highlight,subscript,superscript,task-list,
task-item,youtube,character-count}`, `@tiptap/extensions` (placeholder, focus), `lowlight`.

## 3. Universal document format

```jsonc
{
  "version": 1,                    // schema version (migration is applied on read)
  "type": "doc",
  "content": [
    { "type": "heading", "attrs": { "level": 2 }, "content": [{ "type": "text", "text": "Hello" }] }
  ]
}
```

`version` is additive to TipTap's JSON, so the same object can be passed straight to TipTap.
`@unieditor/core` exposes `createDocument(json)`, `migrateDocument(json)` and
`CURRENT_SCHEMA_VERSION`. Unknown newer versions are rejected with a clear error; older ones
are migrated through a registry (`registerMigration(from, fn)`).

Serialization is in `core/serialization`:

| Format  | Export                       | Import                                    |
| ------- | ---------------------------- | ----------------------------------------- |
| JSON    | `getJSON()` / `getContent()` | `setContent(json)`                         |
| HTML    | `getHTML()`                  | `setContent(html)`                         |
| Markdown| `getMarkdown()`              | `setContent(markdown, 'markdown')`         |
| Text    | `getText()`                  | `insertText` / `setContent(text, 'text')`  |

The Markdown serializer is a pure JSON→string walker (headings, lists, tasks, quotes, code,
tables, images, marks, callouts) and has no DOM dependency, so it can run on a server.

## 4. Public API

### 4.1 Core (`@unieditor/core`)

```ts
import { createEditor, renderEditorChrome } from '@unieditor/core';
import '@unieditor/styles/editor.css';

const editor = createEditor({
  element: '#editor',              // HTMLElement | selector
  content: '',                     // JSON | HTML | Markdown | ''
  placeholder: 'Start writing…',
  theme: 'light',                  // 'light' | 'dark' | 'system'
  editable: true,
  autofocus: false,
  toolbar: true,                   // boolean | ToolbarConfig
  slashMenu: true,
  bubbleMenu: true,
  blockHandle: true,
  enabledBlocks: [],               // allow-list of node names
  disabledBlocks: [],              // deny-list of node names
  upload: myUploadAdapter,
  autosave: { delay: 800, onSave(doc) {} },
  minHeight: 320,
  maxHeight: 720,
  spellcheck: true,
  onChange(json, instance) {},
  onSelectionChange({ empty, from, to }) {},
  onFocus(instance) {}, onBlur(instance) {}, onReady(instance) {},
});

editor.getContent();      // RichDocument (versioned JSON)
editor.getJSON();         // alias of getContent()
editor.getHTML();
editor.getMarkdown();
editor.getText();
editor.setContent(content, 'json' | 'html' | 'markdown' | 'text');
editor.clearContent();
editor.focus(position?);
editor.blur();
editor.undo(); editor.redo();
editor.insertContent(content); editor.insertText(text);
editor.setEditable(value); editor.isEditable();
editor.setTheme(theme);
editor.registerExtension(ext);
editor.commands.run('toggleBold');
editor.on('change', cb);  // returns unsubscribe
editor.off('change', cb);
editor.getStats();        // { words, characters, blocks }
editor.destroy();

editor.tiptap;            // escape hatch: the underlying TipTap Editor
editor.element;           // root element
```

`UploadAdapter`:

```ts
interface UploadAdapter {
  upload(file: File, ctx: { signal: AbortSignal }): Promise<{ url: string; alt?: string; width?: number }>;
}
```

A `createDataUrlUploadAdapter()` is provided for demos. Docs show Cloudinary/S3/Supabase adapters.

### 4.2 React (`@unieditor/react`)

```tsx
import { RichEditor, RichContent, useEditor } from '@unieditor/react';
import type { RichEditorRef } from '@unieditor/react';

const ref = useRef<RichEditorRef>(null);
<RichEditor ref={ref} value={doc} onChange={setDoc} placeholder="Start writing…" blockRenderers={{ myBlock: MyBlock }} />
<RichContent content={doc} />
```

Props mirror core options minus `element`; events are camelCase (`onChange`, `onSelectionChange`,
`onReady`), plus `value`/`defaultValue` (controlled/uncontrolled), `toolbarItems`, `children`
for slot content, and `blockRenderers` for React node views. `useEditor(options)` returns
`{ ref, editor, getInstance }`. SSR-safe: nothing touches `document` until `useEffect`.

### 4.3 Vue (`@unieditor/vue`)

```vue
<RichEditor v-model="doc" placeholder="Start writing…" theme="light" @change="onChange" />
<RichContent :content="doc" />
```

`useRichEditor(options)` composable returns `{ container, instance, content, isReady }`.
Props: all core options, `modelValue`, `readonly`, `blockRenderers` (Vue components via
`VueNodeViewRenderer`).

### 4.4 Angular (`@unieditor/angular`)

```ts
@Component({ standalone: true, imports: [RichEditorComponent],
  template: `<rich-editor [(ngModel)]="doc" placeholder="Start writing…" (contentChange)="onChange($event)" />` })
```

* `RichEditorComponent` — standalone, `ControlValueAccessor`, `content` input + two-way,
  `readonly`, `theme`, `placeholder`, `toolbar`, `contentChange`, `ready`, `selectionChange`.
* `RichEditorService` — app-wide defaults (upload adapter, theme, extensions).
* `RichEditorRef` — viewChild handle exposing the universal API.
* `content` is exposed as an Angular signal; RxJS `contentChanges$` observable on the service.

### 4.5 Renderer (`@unieditor/renderer`)

```ts
renderToHTML(doc): string
renderToElement(el, doc): void
// adapters
<RichContent content={doc} />                  // react (re-exported)
<RichContent :content="doc" />                 // vue
<your-rich-content [content]="doc" />          // angular
renderContent(element, doc)                    // vanilla
```

### 4.6 Extension authoring

```ts
import { defineNode, defineMark, defineExtension, defineSlashCommand, defineToolbarItem } from '@unieditor/core';

const Spoiler = defineNode({
  name: 'spoiler',
  group: 'block',
  content: 'block+',
  parseHTML: () => [{ tag: 'details.spoiler' }],
  renderHTML: ({ HTMLAttributes }) => ['details', { ...HTMLAttributes, class: 'spoiler' }, ['summary', {}, 'Reveal'], ['div', {}, 0]],
});
```

Framework UI renderers are separate: `ReactNodeViewRenderer`, `VueNodeViewRenderer`, or the
Angular `createAngularBlockRenderer` helper. Slash commands, toolbar items and keyboard
shortcuts are declared framework-independently and automatically available everywhere.

## 5. Implementation plan (phases)

| Phase | Deliverable | Status |
| ----- | ----------- | ------ |
| 1 | Core engine, versioned schema, serialization, uploads | implemented |
| 2 | React integration (`RichEditor`, `useEditor`, ref, node views) | implemented |
| 3 | Vue integration (`v-model`, composable, node views) | implemented |
| 4 | Angular integration (standalone, signals, CVA, service) | implemented |
| 5 | Vanilla API (`createEditor`, events, extension registration) | implemented |
| 6 | Rich text + basic/advanced blocks, slash menu, bubble menu, block handles | implemented (see block matrix) |
| 7 | Universal renderer + serializers | implemented |
| 8 | Customization + plugin/extension APIs | implemented |
| 9 | Docs site + 4 playgrounds | implemented |
| 10 | Tests, builds, packaging, CI | implemented |

### Feature / block matrix

Implemented in core: paragraph, heading 1–6, bullet/ordered/task lists, blockquote, code block
(lowlight, language picker, copy, line numbers, title), divider, toggle, callout (info/warning/
success/danger), image (upload/paste/drop/URL, resize, caption, alt, alignment), YouTube, Vimeo,
table (+ row/column/header/merge/alignment/background), HTML embed and custom nodes.
Gallery (upload-backed via the core adapter, URL fallback, grid/carousel), audio, video, file
attachment, PDF, table of contents, columns, button, bookmark and KaTeX-typeset math are shipped
by `@unieditor/extensions`; the rest live in core so the default editor is complete.

Toolbar: undo/redo, block type switcher, bold, italic, underline, strike, inline code, color,
highlight, font size, super/subscript, alignment, link, clear formatting, image, table, code
block, callout, toggle, divider, character count. Slash menu with categories, search, icons and
keyboard navigation. Bubble menu for text selections. Block gutter handle with drag reorder,
move up/down, duplicate and delete.

### Accessibility

Toolbar/menu buttons are real `<button>`s with `aria-label`/`aria-pressed`; menus use
`role="menu"`/`menuitem`, roving focus, Escape to close, arrow-key navigation, focus restore,
and the editor surface keeps ProseMirror's built-in ARIA editing semantics. Themes meet WCAG AA
contrast in both light and dark modes.

### Testing & CI

* Vitest (jsdom): schema migration, JSON/HTML/Markdown round-trips, core API, command helpers,
  renderer semantics, upload adapter, slash-menu filtering.
* Playwright: initialization, formatting, slash menu, table insert, image upload, serialization
  restore, read-only rendering, lifecycle cleanup for vanilla/React/Vue (Angular covered by its
  own build + integration page).
* CI (`.github/workflows/ci.yml`): install → typecheck → unit tests → build packages →
  build playgrounds. `publish.yml` publishes all packages with provenance on tags.
