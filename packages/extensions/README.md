# @unieditor/extensions

Advanced blocks for UniEditor.

```ts
import { createEditor } from '@unieditor/core';
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';

createEditor({
  element,
  extensions: advancedExtensions(),
  slashCommands: advancedSlashCommands,
});
```

Includes: image gallery, audio, video, file attachment, PDF, table of contents, columns, button,
bookmark and KaTeX-typeset math/LaTeX. Every block is framework-independent; use
`editor.registerSlashCommand()` or framework node views for custom UI.

```ts
import '@unieditor/extensions/katex.css'; // optional KaTeX stylesheet
```

The gallery uses the editor's upload adapter automatically (multi-file picker and drag-and-drop),
with an “Add by URL” fallback and grid/carousel layouts.
