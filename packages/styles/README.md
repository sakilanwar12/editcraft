# @unieditor/styles

Themes and chrome styles for UniEditor.

```ts
import '@unieditor/styles/editor.css';
```

Exports:

- `@unieditor/styles/editor.css` — everything (tokens, themes, editor, chrome)
- `@unieditor/styles/themes/light.css`
- `@unieditor/styles/themes/dark.css`

Override design tokens on `.ue-root` (`--ue-primary`, `--ue-radius`, `--ue-font`, `--ue-width`,
`--ue-min-height`, `--ue-max-height`) to match your brand.

The default `--ue-font` stack starts with **Open Sans**. The package does not load the webfont
itself, so add it in your app (for example a Google Fonts `<link>` in your HTML head) to guarantee
it is available.
