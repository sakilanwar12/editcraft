# UniEditor

A production-ready, framework-independent, Notion-style block editor for **React, Vue, Angular and Vanilla JavaScript/TypeScript**, built on TipTap 3 / ProseMirror.

One engine. One schema. One serializer. Four integrations.

```bash
pnpm add @unieditor/core @unieditor/styles
pnpm add @unieditor/react   # or @unieditor/vue / @unieditor/angular
```

```tsx
import { RichEditor } from '@unieditor/react';
import '@unieditor/styles/editor.css';

<RichEditor placeholder="Start writing…" onChange={(doc) => console.log(doc)} />
```

## Packages

| Package | Description |
| --- | --- |
| `@unieditor/core` | Framework-independent editor engine, schema, commands, serialization, chrome |
| `@unieditor/react` | React 18/19 + Next.js component, `useEditor`, ref API, React block views |
| `@unieditor/vue` | Vue 3 component with `v-model`, composable, Vue block views |
| `@unieditor/angular` | Angular 17+ standalone component, signals, `ControlValueAccessor`, service |
| `@unieditor/extensions` | Gallery, audio/video, file, PDF, TOC, columns, button, bookmark, math |
| `@unieditor/renderer` | JSON → semantic HTML renderer (vanilla/React/Vue/Angular) |
| `@unieditor/styles` | Design tokens, light/dark themes, editor + chrome CSS |

## Features

- Block editor with paragraph, headings 1–6, lists, checklists, quotes, code blocks, dividers, toggles, callouts and tables
- Rich text: bold, italic, underline, strike, inline code, colors, highlight, font size, super/subscript, alignment, links, clear formatting
- Media: images (upload, paste, drag-and-drop, resize, caption, alt, alignment), upload-backed galleries, YouTube/Vimeo, audio, video, files, PDF
- Advanced: columns, table of contents, buttons, bookmarks, KaTeX-typeset math/LaTeX, HTML embeds, custom blocks
- Slash menu with search, categories and keyboard navigation
- Bubble menu, draggable block gutter, duplicate/delete/reorder
- Versioned universal JSON with migrations; HTML, Markdown and plain-text import/export
- Framework-independent upload adapter (S3, Cloudinary, Supabase, Firebase, your API)
- Light/dark/system themes, RTL support, keyboard-only editing, ARIA menus and focus management
- Tree-shakeable ESM + CJS builds with TypeScript declarations

## Repository layout

```
packages/   core, styles, extensions, renderer, react, vue, angular
apps/       playground-vanilla, playground-react, playground-vue, playground-angular, docs
tests/      unit (Vitest) + e2e (Playwright)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the dependency graph, public API and phase plan. Documentation lives in [`apps/docs/content`](./apps/docs/content).

## Development

```bash
pnpm install
pnpm build              # all packages
pnpm test               # Vitest unit/integration tests
pnpm test:e2e           # Playwright (uses system Chrome locally)
pnpm dev                # vanilla playground  → http://localhost:5173
pnpm dev:react          # React playground    → http://localhost:5174
pnpm dev:vue            # Vue playground      → http://localhost:5175
pnpm dev:angular        # Angular playground  → http://localhost:5177
pnpm dev:docs           # documentation site  → http://localhost:5176
```

All packages must be built before running apps for the first time (`pnpm build`).

## Universal API

```ts
editor.getContent(); editor.getHTML(); editor.getMarkdown(); editor.getText();
editor.setContent(json); editor.clearContent();
editor.focus(); editor.blur(); editor.undo(); editor.redo();
editor.insertContent(html); editor.insertText(text);
editor.setEditable(false); editor.destroy();
```

The same methods are exposed through the React ref, Vue composable, Angular component and vanilla instance.

## Document format

```json
{ "version": 1, "type": "doc", "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "Hello" }] }] }
```

Documents are interchangeable between all four integrations. See [serialization docs](./apps/docs/content/serialization.md).

## Testing

- 34 Vitest tests: schema/migrations, Markdown, editor API, block commands, portability, renderer, KaTeX, gallery uploads, React and Vue lifecycles
- 8 Playwright tests: slash menu, formatting, serialization, read-only mode, image insertion, math typesetting, gallery uploads, gutter actions
- Angular package and playground verified by `ng-packagr` and the Angular application build

## License

MIT
