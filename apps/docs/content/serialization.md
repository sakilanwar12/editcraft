# JSON storage and serialization

Every framework produces the same versioned JSON document.

```ts
const doc = editor.getContent();
// { version: 1, type: 'doc', content: [...] }

await fetch('/api/pages/1', {
  method: 'PUT',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(doc),
});
```

## Restore

```ts
editor.setContent(savedDoc);          // JSON (auto-detected)
editor.setContent(html, 'html');
editor.setContent(markdown, 'markdown');
editor.setContent(text, 'text');
```

## Export formats

```ts
editor.getJSON();      // versioned JSON
editor.getHTML();      // semantic HTML
editor.getMarkdown();  // Markdown
editor.getText();      // plain text
```

## Server-side Markdown

The Markdown serializer is a pure JSON walker with no DOM dependency:

```ts
import { documentToMarkdown } from '@unieditor/core';
const markdown = documentToMarkdown(doc);
```

Markdown import uses `marked` and the editor's HTML parser:

```ts
import { markdownToHTML } from '@unieditor/core';
editor.setContent(markdownToHTML(md), 'html');
```

## Portability guarantees

- The schema is created by the same `createBaseExtensions()` call in every binding.
- Custom extensions must be registered in every app that opens the document.
- Unknown node types are preserved in JSON but cannot be edited without their extension.
- `version` is additive to TipTap JSON, so the document can be passed directly to TipTap.

## Validation

```ts
import { validateDocument, migrateDocument } from '@unieditor/core';

const doc = migrateDocument(JSON.parse(payload)); // throws on invalid/newer versions
```
