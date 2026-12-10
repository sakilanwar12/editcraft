# Migration guide

## Schema versioning

Documents carry a `version` field. The editor migrates older documents on read and rejects newer ones with a clear error.

```ts
import { registerMigration, CURRENT_SCHEMA_VERSION } from '@unieditor/core';

registerMigration(1, (doc) => ({
  ...doc,
  version: 2,
  content: doc.content.map((node) =>
    node.type === 'callout'
      ? { ...node, attrs: { ...node.attrs, type: node.attrs?.type ?? 'info' } }
      : node,
  ),
}));
```

Register migrations once at app startup, before rendering saved content. `migrateDocument(doc)` chains them automatically.

## From another editor

### TipTap

UniEditor documents are TipTap JSON plus `version`. Pass existing TipTap JSON to `setContent()`; it is normalized to version 1.

### HTML

```ts
editor.setContent(legacyHtml, 'html');
```

### Markdown

```ts
editor.setContent(markdown, 'markdown');
```

### ProseMirror

Convert your ProseMirror doc with `doc.toJSON()` and pass it to `setContent()`. Nodes that do not exist in the UniEditor schema are dropped; add matching extensions first.

## Versioning packages

All `@unieditor/*` packages are versioned together with semantic versioning. Peer ranges:

- React `>=18`
- Vue `>=3.3`
- Angular `>=17`
- TipTap `^3`

## Breaking changes policy

- Major: schema changes, removed APIs, changed serialization output.
- Minor: new blocks, options, events.
- Patch: fixes that do not change documents.

Always run the migration tests in `packages/core` when changing the schema.
