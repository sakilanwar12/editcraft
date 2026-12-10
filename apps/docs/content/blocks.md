# Blocks and slash commands

## Built-in blocks

Paragraph, heading 1–6, bullet list, ordered list, checklist, blockquote, code block, divider, toggle, callout, image, table, YouTube, Vimeo, HTML embed.

## Advanced blocks (`@unieditor/extensions`)

Image gallery, audio, video, file attachment, PDF, table of contents, columns, button, bookmark, math/LaTeX.

- **Galleries** upload multiple images through the editor's upload adapter (file picker or drag-and-drop), with an “Add by URL” fallback, per-image removal and grid/carousel layouts.
- **Math blocks** are typeset with KaTeX. Double-click a formula to edit its LaTeX source. Import the optional stylesheet once:

```ts
import '@unieditor/extensions/katex.css';
```

```ts
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';

createEditor({
  element,
  extensions: advancedExtensions(),
  slashCommands: advancedSlashCommands,
});
```

## Slash menu

Type `/` anywhere in a text block. The menu supports search, categories, icons, keyboard navigation (`↑`, `↓`, `Enter`, `Esc`) and custom commands.

```ts
import { defineSlashCommand } from '@unieditor/core';

const commands = [
  defineSlashCommand({
    id: 'spoiler',
    title: 'Spoiler',
    description: 'Collapsible spoiler block',
    category: 'Advanced',
    keywords: ['spoiler', 'hide'],
    run: ({ run }) => run((chain) => chain.insertContent({ type: 'spoiler' })),
  }),
];

createEditor({ element, slashCommands: commands });
```

Register at runtime with `editor.registerSlashCommand(item)`.

## Block gutter

Hover a block to reveal the drag handle. Click it for duplicate, move up/down and delete. Drag it to reorder blocks.

## Enable or disable blocks

```ts
createEditor({
  element,
  enabledBlocks: ['paragraph', 'heading', 'bulletList', 'image'],
  // or
  disabledBlocks: ['htmlEmbed', 'mathBlock'],
});
```

Slash commands whose `block` is filtered out are hidden automatically.

## Custom nodes

```ts
import { defineNode } from '@unieditor/core';

const Callout = defineNode({
  name: 'spoiler',
  group: 'block',
  content: 'block+',
  parseHTML: () => [{ tag: 'details.spoiler' }],
  renderHTML: ({ HTMLAttributes }) => [
    'details',
    { ...HTMLAttributes, class: 'spoiler' },
    ['summary', {}, 'Reveal'],
    ['div', {}, 0],
  ],
});
```

Framework-specific node views are covered in the React, Vue and Angular guides.
