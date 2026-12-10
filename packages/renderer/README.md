# @unieditor/renderer

Render saved UniEditor JSON as semantic, styled HTML without mounting an editor.

```ts
import { renderToHTML, renderToElement, renderToPlainText } from '@unieditor/renderer';

const html = renderToHTML(doc, { theme: 'dark' });
renderToElement(document.querySelector('#article')!, doc);
```

Framework adapters:

```tsx
// React
import { RichContent } from '@unieditor/react';
<RichContent content={doc} />
```

```vue
<!-- Vue -->
<RichContent :content="doc" />
```

Angular uses `<rich-content [content]="doc" />` from `@unieditor/angular`.

Links are sanitized, text is escaped and embeds use sandboxed iframes.
