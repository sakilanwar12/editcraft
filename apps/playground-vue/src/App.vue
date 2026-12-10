<script setup lang="ts">
import { computed, defineComponent, h, ref, shallowRef } from 'vue';
import { createDataUrlUploadAdapter, defineNode } from '@unieditor/core';
import type { RichDocument, RichEditorInstance } from '@unieditor/core';
import { RichContent, RichEditor } from '@unieditor/vue';
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';

const StatCard = defineNode({
  name: 'statCard',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      label: { default: 'Metric', parseHTML: (element: HTMLElement) => element.getAttribute('data-label') ?? 'Metric' },
      value: { default: '42', parseHTML: (element: HTMLElement) => element.getAttribute('data-value') ?? '42' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-stat-card]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      { class: 'stat-card', 'data-stat-card': '', 'data-label': HTMLAttributes.label, 'data-value': HTMLAttributes.value },
      `${HTMLAttributes.value} — ${HTMLAttributes.label}`,
    ];
  },
});

const StatCardView = defineComponent({
  name: 'StatCardView',
  props: {
    node: { type: Object, required: true },
    editor: { type: Object, required: true },
    updateAttributes: { type: Function, required: true },
    selected: { type: Boolean, default: false },
  },
  setup(props) {
    return () =>
      h('div', { class: ['stat-card', { 'is-selected': props.selected }], 'data-stat-card': '' }, [
        h('input', {
          class: 'stat-value',
          value: (props.node as { attrs: Record<string, string> }).attrs.value,
          'aria-label': 'Metric value',
          onInput: (event: Event) =>
            (props.updateAttributes as (attrs: Record<string, unknown>) => void)({
              value: (event.target as HTMLInputElement).value,
            }),
        }),
        h('input', {
          class: 'stat-label',
          value: (props.node as { attrs: Record<string, string> }).attrs.label,
          'aria-label': 'Metric label',
          onInput: (event: Event) =>
            (props.updateAttributes as (attrs: Record<string, unknown>) => void)({
              label: (event.target as HTMLInputElement).value,
            }),
        }),
      ]);
  },
});

const sample = `
<h1>Vue, same document</h1>
<p>This is <code>@unieditor/vue</code> with <code>v-model</code>. The JSON produced here can be loaded by the React or Angular playgrounds unchanged.</p>
<blockquote><p>Reactive content, without a reactive editor engine.</p></blockquote>
<h2>Custom Vue blocks</h2>
<p>The card below is a Vue component registered as a node view.</p>
<div data-stat-card data-label="Documents created" data-value="8,921"></div>
<aside class="ue-callout" data-callout-type="success"><span class="ue-callout-icon">✓</span><div class="ue-callout-content"><p>v-model keeps your app state in sync with the editor.</p></div></aside>
`;

const doc = ref<RichDocument | null>(null);
const instance = shallowRef<RichEditorInstance | null>(null);
const theme = ref<'light' | 'dark'>('light');
const readonly = ref(false);
const tab = ref<'json' | 'html' | 'markdown' | 'render'>('json');

const output = computed(() => {
  if (tab.value === 'json') return JSON.stringify(doc.value, null, 2);
  if (tab.value === 'html') return instance.value?.getHTML() ?? '';
  if (tab.value === 'markdown') return instance.value?.getMarkdown() ?? '';
  return '';
});

function onReady(editor: RichEditorInstance) {
  instance.value = editor;
}

function save() {
  if (doc.value) {
    localStorage.setItem('unieditor:vue', JSON.stringify(doc.value));
  }
}
</script>

<template>
  <div class="page" :data-page-theme="theme">
    <header class="page-header">
      <div>
        <p class="eyebrow">@unieditor/vue</p>
        <h1>Vue playground</h1>
        <p class="lede">
          Vue 3 <code>v-model</code>, composables, custom Vue block components and the shared read-only renderer.
        </p>
      </div>
      <div class="header-actions">
        <button class="btn" @click="theme = theme === 'dark' ? 'light' : 'dark'">
          {{ theme === 'dark' ? 'Light theme' : 'Dark theme' }}
        </button>
        <button class="btn" @click="readonly = !readonly">{{ readonly ? 'Make editable' : 'Read-only' }}</button>
        <button class="btn btn-primary" @click="save">Save</button>
      </div>
    </header>

    <main class="layout">
      <section>
        <RichEditor
          v-model="doc"
          :default-value="sample"
          placeholder="Start writing, or type / for blocks…"
          :theme="theme"
          :editable="!readonly"
          :upload="createDataUrlUploadAdapter()"
          :extensions="[...advancedExtensions(), StatCard]"
          :slash-commands="advancedSlashCommands"
          :block-renderers="{ statCard: StatCardView }"
          :min-height="420"
          @ready="onReady"
        />
        <p class="hint">Tip: the stat card is a Vue component registered through <code>blockRenderers</code>.</p>
      </section>

      <aside class="preview-panel">
        <div class="preview-tabs">
          <button
            v-for="item in ['json', 'html', 'markdown', 'render'] as const"
            :key="item"
            class="tab"
            :class="{ 'is-active': tab === item }"
            @click="tab = item"
          >
            {{ item === 'render' ? 'Read-only' : item.toUpperCase() }}
          </button>
        </div>
        <div v-if="tab === 'render'" class="rendered">
          <RichContent v-if="doc" :content="doc" :theme="theme" />
        </div>
        <pre v-else class="output">{{ output }}</pre>
      </aside>
    </main>
  </div>
</template>
