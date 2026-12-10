import { defineComponent, h, computed, type PropType } from 'vue';
import type { JSONContent, RichDocument } from '@unieditor/core';
import { renderToHTML } from './html';

/** Read-only renderer for Vue 3 (Nuxt-compatible; no DOM APIs at import time). */
export const RichContent = defineComponent({
  name: 'RichContent',
  props: {
    content: { type: Object as PropType<RichDocument | JSONContent>, required: true },
    theme: { type: String as PropType<'light' | 'dark'>, default: 'light' },
    className: { type: String, default: '' },
    primaryColor: { type: String, default: undefined },
    standalone: { type: Boolean, default: false },
  },
  setup(props) {
    const html = computed(() =>
      renderToHTML(props.content, {
        theme: props.theme as 'light' | 'dark',
        primaryColor: props.primaryColor,
        standalone: props.standalone,
      }),
    );
    return () =>
      h('div', {
        class: ['ue-rich-content', props.className].filter(Boolean).join(' '),
        'data-theme': props.theme,
        innerHTML: html.value,
      });
  },
});

export default RichContent;
