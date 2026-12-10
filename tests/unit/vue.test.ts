import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { RichEditor } from '@unieditor/vue';
import type { RichDocument, RichEditorInstance } from '@unieditor/core';

let app: App | null = null;

afterEach(() => {
  app?.unmount();
  app = null;
  document.body.innerHTML = '';
});

async function flush() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

describe('@unieditor/vue', () => {
  it('mounts with v-model and emits documents', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const doc = ref<RichDocument | null>(null);
    let instance: RichEditorInstance | null = null;

    const Root = defineComponent({
      setup() {
        return () =>
          h(RichEditor, {
            modelValue: doc.value,
            defaultValue: '<p>Hello Vue</p>',
            toolbar: false,
            slashMenu: false,
            bubbleMenu: false,
            blockHandle: false,
            'onUpdate:modelValue': (value: RichDocument) => {
              doc.value = value;
            },
            onReady: (readyInstance: RichEditorInstance) => {
              instance = readyInstance;
            },
          });
      },
    });

    app = createApp(Root);
    app.mount(container);
    await flush();

    expect(container.querySelector('.ue-content')).toBeTruthy();
    expect(instance).not.toBeNull();

    (instance as unknown as RichEditorInstance | null)?.setContent('<h2>Vue update</h2>');
    await flush();
    expect(container.querySelector('h2')?.textContent).toBe('Vue update');
    expect(doc.value?.content[0]?.type).toBe('heading');

    app.unmount();
    app = null;
    expect(container.querySelector('.ue-root')).toBeNull();
  });
});
