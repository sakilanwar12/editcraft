# React integration

`@unieditor/react` supports React 18 and 19, Next.js App Router and Pages Router, TypeScript and JavaScript.

## Component

```tsx
import { RichEditor } from '@unieditor/react';
import type { RichDocument } from '@unieditor/react';
import '@unieditor/styles/editor.css';

function App() {
  const [doc, setDoc] = useState<RichDocument | null>(null);
  return (
    <RichEditor
      value={doc ?? undefined}
      onChange={setDoc}
      placeholder="Start writing…"
      theme="light"
    />
  );
}
```

Omit `value` for uncontrolled mode and use `defaultValue`.

## Ref API

```tsx
const ref = useRef<RichEditorRef>(null);

ref.current?.getMarkdown();
ref.current?.setContent(json);
ref.current?.focus('end');
```

## useEditor hook

```tsx
const { containerRef, instance, isReady } = useEditor({ placeholder: 'Hello' });
return <div ref={containerRef} />;
```

## Custom React blocks

```tsx
import { NodeViewWrapper } from '@unieditor/react';

function StatCard({ node, updateAttributes }: ReactBlockProps) {
  return (
    <NodeViewWrapper>
      <input value={node.attrs.value} onChange={(e) => updateAttributes({ value: e.target.value })} />
    </NodeViewWrapper>
  );
}

<RichEditor extensions={[StatCardNode]} blockRenderers={{ statCard: StatCard }} />
```

## Next.js

The package is marked `"use client"` and only touches the DOM inside `useEffect`, so it is safe with SSR. Import the CSS in your root layout.

## Read-only rendering

```tsx
import { RichContent } from '@unieditor/react';
<RichContent content={doc} theme="dark" />
```
