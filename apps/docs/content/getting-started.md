# Getting started

UniEditor is a Notion-style block editor with one framework-independent core. Install the core, the styles and the binding for your framework.

```bash
pnpm add @unieditor/core @unieditor/styles
# pick one
pnpm add @unieditor/react
pnpm add @unieditor/vue
pnpm add @unieditor/angular
```

Always import the stylesheet once in your app entry:

```ts
import '@unieditor/styles/editor.css';
```

## Vanilla

```ts
import { createEditor } from '@unieditor/core';

const editor = createEditor({
  element: '#editor',
  placeholder: 'Start writing…',
  onChange: (doc) => console.log(doc),
});
```

## React

```tsx
import { RichEditor } from '@unieditor/react';

<RichEditor placeholder="Start writing…" onChange={(doc) => console.log(doc)} />
```

## Vue

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { RichEditor } from '@unieditor/vue';
const doc = ref(null);
</script>

<template>
  <RichEditor v-model="doc" placeholder="Start writing…" />
</template>
```

## Angular

```ts
import { RichEditorComponent } from '@unieditor/angular';

@Component({
  standalone: true,
  imports: [RichEditorComponent],
  template: `<rich-editor [content]="doc" (contentChange)="doc = $event" />`,
})
export class EditorPage {
  doc = null;
}
```

## Next steps

- [Core architecture](/docs/architecture)
- [Blocks and slash commands](/docs/blocks)
- [Serialization](/docs/serialization)
- [API reference](/docs/api)
