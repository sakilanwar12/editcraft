# Toolbar, themes and customization

## Options

```ts
createEditor({
  element,
  theme: 'system',            // light | dark | system
  primaryColor: '#7c3aed',
  width: 820,
  minHeight: 320,
  maxHeight: 720,
  placeholder: 'Write something…',
  spellcheck: true,
  editable: true,
  autofocus: true,
  toolbar: true,
  slashMenu: true,
  bubbleMenu: true,
  blockHandle: true,
  className: 'my-editor',
});
```

## Toolbar configuration

```ts
createEditor({
  element,
  toolbar: {
    show: ['undo', 'redo', 'blockType', 'bold', 'italic', 'link', 'image'],
    hide: ['highlight'],
    characterCount: false,
    custom: [
      {
        id: 'publish',
        label: 'Publish',
        icon: 'check',
        run: (editor) => publish(editor.getContent()),
      },
    ],
  },
});
```

Built-in item ids: `undo`, `redo`, `blockType`, `bold`, `italic`, `underline`, `strike`, `code`, `superscript`, `subscript`, `color`, `highlight`, `fontSize`, `align`, `link`, `clearFormatting`, `image`, `video`, `table`, `codeBlock`, `callout`, `toggle`, `divider`, `file`, `more`.

Add items at runtime with `editor.registerToolbarItem(item)`.

## Themes

The stylesheet ships light and dark tokens. Set `theme` on the editor or call `editor.setTheme('dark')`. For `system`, the editor follows `prefers-color-scheme` and updates live.

Override design tokens in your CSS:

```css
.ue-root {
  --ue-primary: #7c3aed;
  --ue-radius: 12px;
  --ue-font: 'Inter', sans-serif;
  --ue-width: 860px;
}
```

## Custom CSS classes

Pass `className` to add classes to the editor root. All chrome is namespaced under `.ue-*` so it will not collide with your app.

## Read-only mode

```ts
editor.setEditable(false);
```

The toolbar and block gutter hide, the content remains selectable and accessible, and the document can still be serialized.
