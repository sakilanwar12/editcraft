# API reference

## createEditor(options)

| Option | Type | Default |
| --- | --- | --- |
| `element` | `HTMLElement \| string` | required |
| `content` | `RichContent` | empty document |
| `placeholder` | `string` | `Start writing…` |
| `theme` | `'light' \| 'dark' \| 'system'` | `light` |
| `editable` | `boolean` | `true` |
| `autofocus` | `boolean \| 'start' \| 'end' \| 'all' \| number` | `false` |
| `extensions` | `Extensions` | `[]` |
| `nodeViews` | `Record<string, NodeViewRenderer>` | — |
| `toolbar` | `boolean \| ToolbarConfig` | `true` |
| `slashMenu` | `boolean` | `true` |
| `bubbleMenu` | `boolean` | `true` |
| `blockHandle` | `boolean` | `true` |
| `enabledBlocks` / `disabledBlocks` | `string[]` | — |
| `slashCommands` | `SlashCommandItem[]` | defaults |
| `toolbarItems` | `ToolbarItem[]` | — |
| `upload` | `UploadAdapter` | — |
| `autosave` | `{ delay, onSave }` | — |
| `minHeight` / `maxHeight` / `width` | `number \| string` | — |
| `spellcheck` | `boolean` | `true` |
| `primaryColor` | `string` | `#2563eb` |
| `className` | `string` | — |
| `onChange` | `(doc, instance) => void` | — |
| `onSelectionChange` | `(selection, instance) => void` | — |
| `onFocus` / `onBlur` / `onReady` / `onDestroy` | `(instance) => void` | — |
| `onUploadError` | `(error, file) => void` | — |
| `onEnter` | `(instance) => void` | — |

## Instance

| Method | Returns | Description |
| --- | --- | --- |
| `getContent()` | `RichDocument` | Versioned JSON clone |
| `getJSON()` | `RichDocument` | Alias of `getContent` |
| `getHTML()` | `string` | Semantic HTML |
| `getMarkdown()` | `string` | Markdown |
| `getText()` | `string` | Plain text |
| `getStats()` | `{ words, characters, blocks }` | Counters |
| `setContent(content, format?)` | `void` | Replace document |
| `clearContent()` | `void` | Empty document |
| `focus(position?)` | `void` | Focus editor |
| `blur()` | `void` | Blur editor |
| `undo()` / `redo()` | `void` | History |
| `canUndo()` / `canRedo()` | `boolean` | History state |
| `insertContent(content)` | `void` | Insert JSON/HTML/Markdown |
| `insertText(text)` | `void` | Insert plain text |
| `setEditable(value)` | `void` | Read-only toggle |
| `isEditable()` | `boolean` | Current mode |
| `setTheme(theme)` | `void` | Change theme |
| `getTheme()` | `'light' \| 'dark'` | Resolved theme |
| `setPlaceholder(text)` | `void` | Update placeholder |
| `registerExtension(ext)` | `void` | Rebuild with extension |
| `registerSlashCommand(item)` | `void` | Add slash command |
| `registerToolbarItem(item)` | `void` | Add toolbar button |
| `runCommand(name, ...args)` | `boolean` | Run a TipTap command |
| `on(event, handler)` | `() => void` | Subscribe |
| `off(event, handler)` | `void` | Unsubscribe |
| `destroy()` | `void` | Tear down |
| `tiptap` | `Editor` | Escape hatch |
| `element` | `HTMLElement` | Editor root |
| `contentElement` | `HTMLElement` | ProseMirror surface |

## Events

`ready`, `change`, `update`, `selectionChange`, `focus`, `blur`, `autosave`, `uploadError`, `destroy`.

## React

`RichEditor`, `useEditor`, `RichEditorRef`, `RichContent`, `NodeViewWrapper`, `ReactBlockProps`.

## Vue

`RichEditor`, `useRichEditor`, `RichContent`.

## Angular

`RichEditorComponent`, `RichContentComponent`, `RichEditorService`, `createAngularBlockRenderer`.

## Helpers

`createDocument`, `migrateDocument`, `registerMigration`, `validateDocument`, `documentToMarkdown`, `markdownToHTML`, `markdownToText`, `createDataUrlUploadAdapter`, `uploadWithProgress`, `defineNode`, `defineMark`, `defineExtension`, `defineSlashCommand`, `defineToolbarItem`, `renderToHTML`, `renderToElement`, `renderToPlainText`.
