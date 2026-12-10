# @unieditor/vue

Vue 3 and Nuxt bindings for UniEditor.

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { RichEditor, RichContent } from '@unieditor/vue';
import '@unieditor/styles/editor.css';
const doc = ref(null);
</script>

<template>
  <RichEditor v-model="doc" placeholder="Start writing…" />
  <RichContent :content="doc" />
</template>
```

- `v-model` support
- `useRichEditor()` composable with `containerRef`, `instance` and `isReady`
- Custom Vue block components via `blockRenderers`
- SSR-safe for Nuxt

Peer dependency: `vue >=3.3`.
