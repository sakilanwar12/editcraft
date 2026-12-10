# Read-only renderer

`@unieditor/renderer` turns saved JSON into semantic HTML without mounting an editor. It runs in Node, in the browser and in server components.

## Vanilla

```ts
import { renderToHTML, renderToElement, renderToPlainText } from '@unieditor/renderer';

const html = renderToHTML(doc, { theme: 'light' });
renderToElement(document.querySelector('#article')!, doc);
const text = renderToPlainText(doc);
```

## React

```tsx
import { RichContent } from '@unieditor/react';
<RichContent content={doc} theme="dark" />
```

## Vue

```vue
<RichContent :content="doc" theme="light" />
```

## Angular

```html
<rich-content [content]="doc" theme="light" />
```

## Output

The renderer produces the same class names and structure as the editor:

- headings, paragraphs, lists, task lists, blockquotes
- code blocks with language and title
- tables with header cells and alignment
- callouts, toggles, images with captions and alignment
- YouTube/Vimeo/audio/video/PDF embeds
- galleries, columns, bookmarks, buttons, math and table of contents

Links are sanitized (`javascript:` URLs are dropped), text is HTML-escaped, and embeds use sandboxed iframes.

## Styling

Import `@unieditor/styles/editor.css` once. The renderer uses `.ue-root`, `.ue-content` and the same block classes, so read-only pages look identical to the editor.
