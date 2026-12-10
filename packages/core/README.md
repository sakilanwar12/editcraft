# @unieditor/core

Framework-independent Notion-style editor engine built on TipTap 3 / ProseMirror.

```bash
pnpm add @unieditor/core @unieditor/styles
```

```ts
import { createEditor } from '@unieditor/core';
import '@unieditor/styles/editor.css';

const editor = createEditor({
  element: '#editor',
  content: '<h1>Hello</h1>',
  placeholder: 'Start writing…',
  onChange: (doc) => console.log(doc),
});

editor.getMarkdown();
editor.setContent(json);
editor.destroy();
```

Includes the shared schema, versioned JSON document format, JSON/HTML/Markdown/text serialization,
slash menu, bubble menu, block gutter, themes, upload adapter contract and read-only mode.

See the root [README](../../README.md) and [architecture](../../ARCHITECTURE.md).
