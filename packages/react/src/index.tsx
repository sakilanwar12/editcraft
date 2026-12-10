'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react';
import type { ComponentType } from 'react';
import { createEditor } from '@unieditor/core';
import type {
  EditorOptions,
  RichContent as RichContentInput,
  RichDocument,
  RichEditorInstance,
  SelectionInfo,
  ThemeMode,
} from '@unieditor/core';
import type { NodeViewRenderer } from '@tiptap/core';

export { NodeViewWrapper } from '@tiptap/react';
export { RichContent } from '@unieditor/renderer/react';
export type { RichContentProps } from '@unieditor/renderer/react';
export type {
  RichDocument,
  RichContent as RichContentData,
  RichEditorInstance,
  SelectionInfo,
  ThemeMode,
  EditorOptions,
  SlashCommandItem,
  ToolbarItem,
  UploadAdapter,
  UploadResult,
} from '@unieditor/core';

export interface ReactBlockProps {
  node: ReactNodeViewProps['node'];
  editor: ReactNodeViewProps['editor'];
  getPos: () => number | undefined;
  updateAttributes: (attrs: Record<string, unknown>) => void;
  selected: boolean;
}

export type ReactBlockComponent = ComponentType<ReactBlockProps>;

type CoreProps = Omit<
  EditorOptions,
  'element' | 'content' | 'onChange' | 'onSelectionChange' | 'onFocus' | 'onBlur' | 'onReady' | 'onDestroy' | 'nodeViews'
>;

export interface RichEditorProps extends CoreProps {
  /** Controlled document. Omit to use the editor uncontrolled. */
  value?: RichContentInput;
  defaultValue?: RichContentInput;
  onChange?: (doc: RichDocument, instance: RichEditorInstance) => void;
  onSelectionChange?: (selection: SelectionInfo, instance: RichEditorInstance) => void;
  onReady?: (instance: RichEditorInstance) => void;
  onFocus?: (instance: RichEditorInstance) => void;
  onBlur?: (instance: RichEditorInstance) => void;
  onDestroy?: (instance: RichEditorInstance) => void;
  /** Custom React components for block node types. */
  blockRenderers?: Record<string, ReactBlockComponent>;
  className?: string;
  children?: ReactNode;
  id?: string;
  'aria-label'?: string;
}

export interface RichEditorRef {
  readonly instance: RichEditorInstance | null;
  getInstance: () => RichEditorInstance | null;
  getContent: () => RichDocument | null;
  getJSON: () => RichDocument | null;
  getHTML: () => string;
  getMarkdown: () => string;
  getText: () => string;
  getStats: () => { words: number; characters: number; blocks: number } | null;
  setContent: (content: RichContentInput, format?: 'json' | 'html' | 'markdown' | 'text') => void;
  clearContent: () => void;
  focus: (position?: 'start' | 'end' | 'all' | number) => void;
  blur: () => void;
  undo: () => void;
  redo: () => void;
  insertContent: (content: RichContentInput) => void;
  insertText: (text: string) => void;
  setEditable: (value: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
}

function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

function toNodeViewRenderer(Component: ReactBlockComponent): NodeViewRenderer {
  return ReactNodeViewRenderer(function BlockRenderer(props: ReactNodeViewProps) {
    return (
      <Component
        node={props.node}
        editor={props.editor}
        getPos={() => props.getPos()}
        updateAttributes={props.updateAttributes}
        selected={props.selected}
      />
    );
  });
}

export const RichEditor = forwardRef<RichEditorRef, RichEditorProps>(function RichEditor(props, ref) {
  const {
    value,
    defaultValue,
    onChange,
    onSelectionChange,
    onReady,
    onFocus,
    onBlur,
    onDestroy,
    blockRenderers,
    className,
    children,
    id,
    'aria-label': ariaLabel,
    ...coreProps
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<RichEditorInstance | null>(null);
  const [instance, setInstance] = useState<RichEditorInstance | null>(null);
  const lastValue = useRef<string>('');
  const controlled = value !== undefined;

  const callbacks = useLatest({ onChange, onSelectionChange, onReady, onFocus, onBlur, onDestroy });
  const nodeViews = useMemo(() => {
    if (!blockRenderers) return undefined;
    return Object.fromEntries(Object.entries(blockRenderers).map(([name, Component]) => [name, toNodeViewRenderer(Component)]));
  }, [blockRenderers]);

  useEffect(() => {
    if (!containerRef.current) return;
    const created = createEditor({
      ...coreProps,
      element: containerRef.current,
      content: controlled ? value : (defaultValue ?? ''),
      nodeViews,
      onChange: (doc, editorInstance) => {
        lastValue.current = JSON.stringify(doc);
        callbacks.current.onChange?.(doc, editorInstance);
      },
      onSelectionChange: (selection, editorInstance) => callbacks.current.onSelectionChange?.(selection, editorInstance),
      onFocus: (editorInstance) => callbacks.current.onFocus?.(editorInstance),
      onBlur: (editorInstance) => callbacks.current.onBlur?.(editorInstance),
      onReady: (editorInstance) => {
        lastValue.current = JSON.stringify(editorInstance.getContent());
        callbacks.current.onReady?.(editorInstance);
      },
      onDestroy: (editorInstance) => callbacks.current.onDestroy?.(editorInstance),
    });
    instanceRef.current = created;
    setInstance(created);
    return () => {
      created.destroy();
      instanceRef.current = null;
      setInstance(null);
    };
    // Editor lifecycle is intentionally mount-only; option changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Controlled updates: only push when the new value differs from what the editor emitted.
  useEffect(() => {
    if (!controlled || !instance) return;
    const serialized = JSON.stringify(value);
    if (serialized === lastValue.current || serialized === JSON.stringify(instance.getContent())) return;
    lastValue.current = serialized;
    instance.setContent(value);
  }, [controlled, value, instance]);

  useEffect(() => {
    instance?.setEditable(coreProps.editable ?? true);
  }, [instance, coreProps.editable]);

  useEffect(() => {
    if (coreProps.theme) instance?.setTheme(coreProps.theme);
  }, [instance, coreProps.theme]);

  useEffect(() => {
    if (coreProps.placeholder) instance?.setPlaceholder(coreProps.placeholder);
  }, [instance, coreProps.placeholder]);

  const getInstance = useCallback(() => instanceRef.current, []);

  useImperativeHandle(ref, () => ({
    get instance() {
      return instanceRef.current;
    },
    getInstance,
    getContent: () => instanceRef.current?.getContent() ?? null,
    getJSON: () => instanceRef.current?.getJSON() ?? null,
    getHTML: () => instanceRef.current?.getHTML() ?? '',
    getMarkdown: () => instanceRef.current?.getMarkdown() ?? '',
    getText: () => instanceRef.current?.getText() ?? '',
    getStats: () => instanceRef.current?.getStats() ?? null,
    setContent: (content, format) => instanceRef.current?.setContent(content, format),
    clearContent: () => instanceRef.current?.clearContent(),
    focus: (position) => instanceRef.current?.focus(position),
    blur: () => instanceRef.current?.blur(),
    undo: () => instanceRef.current?.undo(),
    redo: () => instanceRef.current?.redo(),
    insertContent: (content) => instanceRef.current?.insertContent(content),
    insertText: (text) => instanceRef.current?.insertText(text),
    setEditable: (editable) => instanceRef.current?.setEditable(editable),
    setTheme: (theme) => instanceRef.current?.setTheme(theme),
  }), [getInstance]);

  return (
    <div ref={containerRef} className={className} id={id} aria-label={ariaLabel} data-unieditor-react="">
      {children}
    </div>
  );
});

RichEditor.displayName = 'RichEditor';

export interface UseEditorResult {
  containerRef: React.RefObject<HTMLDivElement | null>;
  instance: RichEditorInstance | null;
  isReady: boolean;
  getInstance: () => RichEditorInstance | null;
}

/**
 * Headless React hook. Mount the returned containerRef and use the instance
 * once ready. Equivalent to <RichEditor> but gives full control over layout.
 */
export function useEditor(options: Omit<RichEditorProps, 'ref'>): UseEditorResult {
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<RichEditorInstance | null>(null);
  const [instance, setInstance] = useState<RichEditorInstance | null>(null);
  const [isReady, setIsReady] = useState(false);
  const callbacks = useLatest(options);
  const nodeViews = useMemo(() => {
    if (!options.blockRenderers) return undefined;
    return Object.fromEntries(Object.entries(options.blockRenderers).map(([name, Component]) => [name, toNodeViewRenderer(Component)]));
  }, [options.blockRenderers]);

  useEffect(() => {
    if (!containerRef.current) return;
    const { value, defaultValue, onChange, onSelectionChange, onReady, blockRenderers, className, children, id, ...coreOptions } = callbacks.current;
    void value;
    void defaultValue;
    void onChange;
    void onSelectionChange;
    void onReady;
    void blockRenderers;
    void className;
    void children;
    void id;
    const created = createEditor({
      ...coreOptions,
      element: containerRef.current,
      content: options.value ?? options.defaultValue ?? '',
      nodeViews,
      onChange: (doc, editorInstance) => callbacks.current.onChange?.(doc, editorInstance),
      onSelectionChange: (selection, editorInstance) => callbacks.current.onSelectionChange?.(selection, editorInstance),
      onReady: (editorInstance) => {
        setIsReady(true);
        callbacks.current.onReady?.(editorInstance);
      },
    });
    instanceRef.current = created;
    setInstance(created);
    return () => {
      created.destroy();
      instanceRef.current = null;
      setInstance(null);
      setIsReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { containerRef, instance, isReady, getInstance: () => instanceRef.current };
}

export default RichEditor;
