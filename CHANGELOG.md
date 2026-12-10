# Changelog

All notable changes to the `@unieditor/*` packages are documented here. The project follows [Semantic Versioning](https://semver.org/).

## Unreleased

- Math/LaTeX blocks are now typeset with KaTeX in the editor and the read-only renderer
- Added `@unieditor/extensions/katex.css` stylesheet entry
- Image galleries now upload through the core upload adapter with multi-file selection,
  drag-and-drop, progress/status, partial-failure reporting, per-image removal and URL fallback
- Gallery markup now wraps images in a layout container for consistent grid/carousel rendering

## 0.1.0 — 2026-12-09

Initial release.

### Core

- Framework-independent TipTap 3 / ProseMirror engine with a single shared schema
- Block editor: paragraphs, headings 1–6, lists, task lists, quotes, code blocks with lowlight,
  dividers, toggles, callouts, tables, images, YouTube, Vimeo and HTML embeds
- Rich text marks: bold, italic, underline, strikethrough, code, color, highlight, font size,
  superscript, subscript, alignment and links
- Slash menu, floating bubble menu and draggable block gutter with duplicate/delete/reorder
- Versioned document envelope, validation and migration registry
- JSON, HTML, Markdown and plain-text serialization
- Upload adapter contract, data-URL demo adapter and XHR progress helper
- Autosave, events, themes (light/dark/system), read-only mode and accessibility support

### Integrations

- React 18/19 with controlled/uncontrolled modes, `useEditor`, ref API and React node views
- Vue 3 with `v-model`, `useRichEditor` and Vue node views
- Angular 17+ standalone component with signals, `ControlValueAccessor`, service and Angular block renderer
- Vanilla instance API with event subscriptions and runtime extension registration

### Extensions & renderer

- Gallery, audio, video, file attachment, PDF, table of contents, columns, button, bookmark and math blocks
- Universal JSON → semantic HTML renderer for vanilla, React, Vue and Angular

### Tooling

- pnpm workspace, tsup builds (ESM + CJS + DTS), Angular package build
- Vitest unit/integration tests, Playwright e2e tests
- Documentation site and four playground applications
- CI and npm publishing workflows
