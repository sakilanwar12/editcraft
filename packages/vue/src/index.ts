import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type Component,
  type PropType,
  type Ref,
} from 'vue';
import { VueNodeViewRenderer } from '@tiptap/vue-3';
import type { NodeViewRenderer } from '@tiptap/core';
import { createEditor } from '@unieditor/core';
import type {
  AutosaveConfig,
  EditorOptions,
  Extensions,
  RichContent as RichContentInput,
  RichDocument,
  RichEditorInstance,
  SelectionInfo,
  SlashCommandItem,
  ThemeMode,
  ToolbarConfig,
  ToolbarItem,
  UploadAdapter,
} from '@unieditor/core';

export { RichContent } from '@unieditor/renderer/vue';
export type { RichDocument, RichContent as RichContentData, RichEditorInstance, ThemeMode, SelectionInfo, UploadAdapter } from '@unieditor/core';

export type RichEditorOptions = Omit<EditorOptions, 'element' | 'content' | 'nodeViews'> & {
  modelValue?: RichContentInput;
  defaultValue?: RichContentInput;
  blockRenderers?: Record<string, Component>;
  nodeViews?: Record<string, NodeViewRenderer>;
};

export interface UseRichEditorResult {
  containerRef: Ref<HTMLDivElement | null>;
  instance: Readonly<Ref<RichEditorInstance | null>>;
  isReady: Readonly<Ref<boolean>>;
  getInstance: () => RichEditorInstance | null;
}

function buildNodeViews(blockRenderers?: Record<string, Component>): Record<string, NodeViewRenderer> | undefined {
  if (!blockRenderers) return undefined;
  return Object.fromEntries(
    Object.entries(blockRenderers).map(([name, component]) => [name, VueNodeViewRenderer(component)]),
  );
}

/**
 * Headless Vue composable. Render `containerRef` in your template and use the
 * instance once `isReady` is true.
 */
export function useRichEditor(options: RichEditorOptions = {}): UseRichEditorResult {
  const containerRef = ref<HTMLDivElement | null>(null);
  const instance = shallowRef<RichEditorInstance | null>(null);
  const isReady = ref(false);
  let lastValue = '';

  onMounted(() => {
    if (!containerRef.value) return;
    const { modelValue, defaultValue, blockRenderers, ...rest } = options;
    const created = createEditor({
      ...rest,
      element: containerRef.value,
      content: modelValue ?? defaultValue ?? '',
      nodeViews: rest.nodeViews ?? buildNodeViews(blockRenderers),
      onChange: (doc, editorInstance) => {
        lastValue = JSON.stringify(doc);
        options.onChange?.(doc, editorInstance);
      },
      onReady: (editorInstance) => {
        lastValue = JSON.stringify(editorInstance.getContent());
        isReady.value = true;
        options.onReady?.(editorInstance);
      },
    });
    instance.value = created;
  });

  onBeforeUnmount(() => {
    instance.value?.destroy();
    instance.value = null;
    isReady.value = false;
  });

  watch(
    () => options.modelValue,
    (next) => {
      if (!next || !instance.value) return;
      const serialized = JSON.stringify(next);
      if (serialized === lastValue || serialized === JSON.stringify(instance.value.getContent())) return;
      lastValue = serialized;
      instance.value.setContent(next);
    },
  );

  return { containerRef, instance, isReady, getInstance: () => instance.value };
}

/** Vue 3 component with v-model support. */
export const RichEditor = defineComponent({
  name: 'RichEditor',
  props: {
    modelValue: { type: [Object, String] as PropType<RichContentInput>, default: undefined },
    defaultValue: { type: [Object, String] as PropType<RichContentInput>, default: undefined },
    placeholder: { type: String, default: 'Start writing…' },
    theme: { type: String as PropType<ThemeMode>, default: 'light' },
    editable: { type: Boolean, default: true },
    readonly: { type: Boolean, default: false },
    autofocus: { type: [Boolean, String, Number] as PropType<boolean | 'start' | 'end' | 'all' | number>, default: false },
    toolbar: { type: [Boolean, Object] as PropType<boolean | ToolbarConfig>, default: true },
    slashMenu: { type: Boolean, default: true },
    bubbleMenu: { type: Boolean, default: true },
    blockHandle: { type: Boolean, default: true },
    spellcheck: { type: Boolean, default: true },
    minHeight: { type: [Number, String], default: undefined },
    maxHeight: { type: [Number, String], default: undefined },
    width: { type: [Number, String], default: undefined },
    primaryColor: { type: String, default: undefined },
    className: { type: String, default: '' },
    enabledBlocks: { type: Array as PropType<string[]>, default: undefined },
    disabledBlocks: { type: Array as PropType<string[]>, default: undefined },
    extensions: { type: Array as PropType<Extensions>, default: undefined },
    slashCommands: { type: Array as PropType<SlashCommandItem[]>, default: undefined },
    toolbarItems: { type: Array as PropType<ToolbarItem[]>, default: undefined },
    upload: { type: Object as PropType<UploadAdapter>, default: undefined },
    autosave: { type: Object as PropType<AutosaveConfig>, default: undefined },
    blockRenderers: { type: Object as PropType<Record<string, Component>>, default: undefined },
    nodeViews: { type: Object as PropType<Record<string, NodeViewRenderer>>, default: undefined },
    ariaLabel: { type: String, default: 'Rich text editor' },
  },
  emits: ['update:modelValue', 'change', 'selection-change', 'ready', 'focus', 'blur', 'destroy', 'upload-error'],
  setup(props, { emit }) {
    const containerRef = ref<HTMLDivElement | null>(null);
    const instance = shallowRef<RichEditorInstance | null>(null);
    let lastValue = '';

    onMounted(() => {
      if (!containerRef.value) return;
      const created = createEditor({
        element: containerRef.value,
        content: props.modelValue ?? props.defaultValue ?? '',
        placeholder: props.placeholder,
        theme: props.theme,
        editable: props.editable && !props.readonly,
        autofocus: props.autofocus as never,
        toolbar: props.toolbar,
        slashMenu: props.slashMenu,
        bubbleMenu: props.bubbleMenu,
        blockHandle: props.blockHandle,
        spellcheck: props.spellcheck,
        minHeight: props.minHeight,
        maxHeight: props.maxHeight,
        width: props.width,
        primaryColor: props.primaryColor,
        className: props.className,
        enabledBlocks: props.enabledBlocks,
        disabledBlocks: props.disabledBlocks,
        extensions: props.extensions,
        slashCommands: props.slashCommands,
        toolbarItems: props.toolbarItems,
        upload: props.upload,
        autosave: props.autosave,
        nodeViews: props.nodeViews ?? buildNodeViews(props.blockRenderers),
        onChange: (doc, editorInstance) => {
          lastValue = JSON.stringify(doc);
          emit('update:modelValue', doc);
          emit('change', doc, editorInstance);
        },
        onSelectionChange: (selection: SelectionInfo) => emit('selection-change', selection),
        onReady: (editorInstance) => {
          lastValue = JSON.stringify(editorInstance.getContent());
          emit('ready', editorInstance);
        },
        onFocus: (editorInstance) => emit('focus', editorInstance),
        onBlur: (editorInstance) => emit('blur', editorInstance),
        onDestroy: (editorInstance) => emit('destroy', editorInstance),
        onUploadError: (error, file) => emit('upload-error', error, file),
      });
      instance.value = created;
    });

    onBeforeUnmount(() => {
      instance.value?.destroy();
      instance.value = null;
    });

    watch(
      () => props.modelValue,
      (next) => {
        if (!next || !instance.value) return;
        const serialized = JSON.stringify(next);
        if (serialized === lastValue || serialized === JSON.stringify(instance.value.getContent())) return;
        lastValue = serialized;
        instance.value.setContent(next);
      },
    );

    watch(() => [props.editable, props.readonly], () => instance.value?.setEditable(props.editable && !props.readonly));
    watch(() => props.theme, (theme) => instance.value?.setTheme(theme));
    watch(() => props.placeholder, (placeholder) => instance.value?.setPlaceholder(placeholder));

    return () =>
      h('div', {
        ref: containerRef,
        class: ['ue-vue-editor', props.className].filter(Boolean).join(' '),
        'aria-label': props.ariaLabel,
        'data-unieditor-vue': '',
      });
  },
});

export const createVueEditor = (options: RichEditorOptions) => useRichEditor(options);
export default RichEditor;
