# Vue integration

`@unieditor/vue` targets Vue 3.3+ and Nuxt 3+.

## Component with v-model

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { RichEditor } from '@unieditor/vue';
import '@unieditor/styles/editor.css';

const doc = ref(null);
</script>

<template>
  <RichEditor
    v-model="doc"
    placeholder="Start writing…"
    theme="light"
    @change="(value) => console.log(value)"
  />
</template>
```

## Composable

```ts
import { useRichEditor } from '@unieditor/vue';

const { containerRef, instance, isReady } = useRichEditor({
  placeholder: 'Hello',
  onChange: (doc) => console.log(doc),
});
```

```vue
<template><div ref="containerRef" /></template>
```

## Custom Vue blocks

```ts
import { defineComponent, h } from 'vue';
import { VueNodeViewRenderer } from '@tiptap/vue-3';

const MyBlock = defineComponent({
  props: ['node', 'updateAttributes', 'selected'],
  setup(props) {
    return () => h('div', { class: 'my-block' }, String(props.node.attrs.title));
  },
});
```

Pass `blockRenderers={{ myBlock: MyBlock }}` to `<RichEditor>`. The component receives `node`, `editor`, `updateAttributes` and `selected`.

## Nuxt

The editor is created in `onMounted`, so SSR is safe. Add the stylesheet to `nuxt.config.ts`:

```ts
css: ['@unieditor/styles/editor.css']
```

## Read-only rendering

```vue
<RichContent :content="doc" theme="light" />
```
