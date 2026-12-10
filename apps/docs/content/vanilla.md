# Vanilla JavaScript / TypeScript

`@unieditor/core` is the engine used by every framework binding.

```ts
import { createEditor } from '@unieditor/core';
import '@unieditor/styles/editor.css';

const editor = createEditor({
  element: document.querySelector('#editor')!,
  content: '<h1>Hello</h1>',
  placeholder: 'Start writing…',
  theme: 'light',
  upload: myUploadAdapter,
  onChange(doc, instance) {
    console.log(doc, instance.getStats());
  },
});
```

## Instance API

```ts
editor.getContent();      // versioned JSON
editor.getHTML();
editor.getMarkdown();
editor.getText();
editor.setContent(json, 'json');
editor.clearContent();
editor.focus('end');
editor.undo();
editor.redo();
editor.insertContent('<p>More</p>');
editor.insertText('Hello');
editor.setEditable(false);
editor.setTheme('dark');
editor.destroy();
```

## Events

```ts
const off = editor.on('change', (doc) => save(doc));
editor.on('selectionChange', ({ empty, from, to }) => {});
editor.on('autosave', (doc) => {});
off();
```

## Extensions

```ts
import { defineNode } from '@unieditor/core';

const Spoiler = defineNode({
  name: 'spoiler',
  group: 'block',
  content: 'block+',
  parseHTML: () => [{ tag: 'details.spoiler' }],
  renderHTML: ({ HTMLAttributes }) => ['details', { ...HTMLAttributes, class: 'spoiler' }, 0],
});

const editor = createEditor({ element, extensions: [Spoiler] });
```

## Advanced blocks

```ts
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';

createEditor({ element, extensions: advancedExtensions(), slashCommands: advancedSlashCommands });
```

## Read-only rendering

```ts
import { renderContent } from '@unieditor/renderer';
renderContent(document.querySelector('#content')!, savedDoc);
```
