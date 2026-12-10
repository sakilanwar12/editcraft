# @unieditor/react

React 18/19 and Next.js bindings for UniEditor.

```tsx
import { RichEditor, RichContent } from '@unieditor/react';
import '@unieditor/styles/editor.css';

<RichEditor value={doc} onChange={setDoc} placeholder="Start writing…" />
<RichContent content={savedDoc} />
```

- Controlled (`value`) and uncontrolled (`defaultValue`) modes
- `useEditor()` hook and `RichEditorRef` imperative API
- Custom React block components via `blockRenderers`
- SSR-safe for Next.js App Router and Pages Router
- Re-exports the read-only `RichContent` renderer

Peer dependencies: `react >=18`, `react-dom >=18`.
