import { Editor, Extension, type Extensions } from '@tiptap/core';
import type {
  ContentFormat,
  EditorOptions,
  EditorStats,
  RichContent,
  RichDocument,
  RichEditorInstance,
  SelectionInfo,
  SlashCommandItem,
  ThemeMode,
  ToolbarItem,
} from '../types';
import { cloneDocument, createDocument, migrateDocument, normalizeJSON, CURRENT_SCHEMA_VERSION } from '../schema/document';
import { documentToMarkdown, markdownToHTML } from '../serialization/markdown';
import { createBaseExtensions } from '../extensions/base';
import { createToolbar, type ToolbarHandle } from '../ui/toolbar';
import { createSlashMenu, type SlashMenuHandle } from '../ui/slash-menu';
import { createBubbleMenu, type BubbleMenuHandle } from '../ui/bubble-menu';
import { createBlockHandle, type BlockHandleHandle } from '../ui/block-handle';
import { createMediaDialogs, type MediaDialogs } from '../ui/media';
import { createDefaultSlashCommands } from '../ui/slash-commands';
import { applyTheme, resolveTheme, watchSystemTheme } from './theme';
import { EventEmitter } from './events';
import { blurEditor, focusEditor } from './focus';
import { el } from '../ui/dom';

interface Chrome {
  toolbar?: ToolbarHandle;
  slash?: SlashMenuHandle;
  bubble?: BubbleMenuHandle;
  blocks?: BlockHandleHandle;
  media: MediaDialogs;
}

function parseInitialContent(content: RichContent | undefined): unknown {
  if (content == null) return createDocument();
  if (typeof content !== 'string') {
    return typeof (content as RichDocument).version === 'number' && (content as RichDocument).type === 'doc'
      ? migrateDocument(content)
      : content;
  }
  const trimmed = content.trim();
  if (!trimmed) return createDocument();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && (parsed as { type?: string }).type === 'doc') {
        return migrateDocument(parsed);
      }
    } catch {
      // Not JSON — treat as Markdown.
    }
  }
  if (trimmed.startsWith('<')) return trimmed;
  return markdownToHTML(trimmed);
}

function normalizeContent(content: RichContent | undefined, format?: ContentFormat): unknown {
  if (format === 'json') {
    if (typeof content === 'string') return migrateDocument(JSON.parse(content));
    const candidate = content as RichDocument;
    return typeof candidate.version === 'number' ? migrateDocument(candidate) : normalizeJSON(candidate);
  }
  if (format === 'html') return typeof content === 'string' ? content : documentToMarkdown(content as RichDocument);
  if (format === 'markdown') {
    return markdownToHTML(typeof content === 'string' ? content : documentToMarkdown(content as RichDocument));
  }
  if (format === 'text') {
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    return text
      .split(/\n{2,}/)
      .map((paragraph) => `<p>${paragraph.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</p>`)
      .join('');
  }
  return parseInitialContent(content);
}

export function createEditor(options: EditorOptions): RichEditorInstance {
  const target =
    typeof options.element === 'string'
      ? typeof document !== 'undefined'
        ? document.querySelector<HTMLElement>(options.element)
        : null
      : options.element;

  if (!target) throw new Error(`[unieditor] createEditor: element not found (${String(options.element)})`);
  if (typeof document === 'undefined') throw new Error('[unieditor] createEditor requires a DOM environment');

  const emitter = new EventEmitter();
  const root = el('div', 'ue-root');
  if (options.className) root.classList.add(...options.className.split(/\s+/).filter(Boolean));
  if (options.primaryColor) root.style.setProperty('--ue-primary', options.primaryColor);
  if (options.width) root.style.setProperty('--ue-width', typeof options.width === 'number' ? `${options.width}px` : options.width);
  if (options.minHeight) root.style.setProperty('--ue-min-height', typeof options.minHeight === 'number' ? `${options.minHeight}px` : options.minHeight);
  if (options.maxHeight) root.style.setProperty('--ue-max-height', typeof options.maxHeight === 'number' ? `${options.maxHeight}px` : options.maxHeight);

  const wrap = el('div', 'ue-editor-wrap');
  const mount = el('div', 'ue-editor');
  wrap.append(mount);
  root.append(wrap);
  target.append(root);

  let editor: Editor;
  let userExtensions: Extensions = [...(options.extensions ?? [])];
  const slashCommands: SlashCommandItem[] = [...createDefaultSlashCommands(), ...(options.slashCommands ?? [])];
  const customToolbarItems: ToolbarItem[] = [...(options.toolbarItems ?? [])];
  let chrome: Chrome | null = null;
  let autosaveTimer: ReturnType<typeof setTimeout> | undefined;
  let unwatchTheme: (() => void) | undefined;
  let destroyed = false;
  let changeVersion = 0;
  let resolvedTheme = resolveTheme(options.theme ?? 'light');

  const uploadAdapter = options.upload
    ? {
        ...options.upload,
        upload: async (file: File, ctx: { signal: AbortSignal }) => {
          try {
            return await options.upload!.upload(file, ctx);
          } catch (error) {
            options.onUploadError?.(error, file);
            emitter.emit('uploadError', { error, file });
            throw error;
          }
        },
      }
    : undefined;

  function withVersion(json: unknown): RichDocument {
    const doc = json as RichDocument;
    return normalizeJSON({ ...doc, version: doc.version ?? CURRENT_SCHEMA_VERSION });
  }

  function toSelection(activeEditor: Editor): SelectionInfo {
    const { from, to, empty } = activeEditor.state.selection;
    return { from, to, empty, text: activeEditor.state.doc.textBetween(from, to, ' ') };
  }

  const instance: RichEditorInstance = {
    get tiptap() {
      return editor;
    },
    get element() {
      return root;
    },
    get contentElement() {
      return editor.view.dom as HTMLElement;
    },
    get options() {
      return options;
    },
    getContent: () => cloneDocument(withVersion(editor.getJSON())),
    getJSON() {
      return this.getContent();
    },
    getHTML() {
      return editor.getHTML();
    },
    getMarkdown() {
      return documentToMarkdown(withVersion(editor.getJSON()));
    },
    getText() {
      return editor.getText({ blockSeparator: '\n\n' });
    },
    getStats(): EditorStats {
      const storage = editor.storage.characterCount as { words?: () => number; characters?: () => number } | undefined;
      return {
        words: storage?.words?.() ?? 0,
        characters: storage?.characters?.() ?? 0,
        blocks: editor.state.doc.childCount,
      };
    },
    setContent(content: RichContent, format?: ContentFormat) {
      editor.commands.setContent(normalizeContent(content, format) as never, { emitUpdate: true });
    },
    clearContent() {
      editor.commands.setContent(createDocument(), { emitUpdate: true });
    },
    focus(position) {
      focusEditor(editor, position);
    },
    blur() {
      blurEditor(editor);
    },
    undo() {
      editor.commands.undo();
    },
    redo() {
      editor.commands.redo();
    },
    canUndo() {
      return editor.can().undo();
    },
    canRedo() {
      return editor.can().redo();
    },
    insertContent(content: RichContent) {
      editor.chain().focus().insertContent(normalizeContent(content) as never).run();
    },
    insertText(text: string) {
      editor.chain().focus().insertContent(text).run();
    },
    setEditable(value: boolean) {
      editor.setEditable(value);
      root.classList.toggle('is-readonly', !value);
      if (chrome?.toolbar) chrome.toolbar.element.hidden = !value;
      if (!value) chrome?.slash?.close();
    },
    isEditable() {
      return editor.isEditable;
    },
    setTheme(theme: ThemeMode) {
      resolvedTheme = applyTheme(root, theme);
      unwatchTheme?.();
      unwatchTheme = undefined;
      if (theme === 'system') {
        unwatchTheme = watchSystemTheme((resolved) => {
          resolvedTheme = applyTheme(root, resolved);
        });
      }
    },
    getTheme() {
      return resolvedTheme;
    },
    setPlaceholder(text: string) {
      const placeholder = editor.extensionManager.extensions.find((extension) => extension.name === 'placeholder');
      if (placeholder) {
        (placeholder.options as { placeholder?: string }).placeholder = text;
        editor.view.dispatch(editor.state.tr);
      }
    },
    registerExtension(extension: unknown) {
      userExtensions = [...userExtensions, extension as Extensions[number]];
      rebuildEditor();
    },
    registerSlashCommand(command: SlashCommandItem) {
      const index = slashCommands.findIndex((item) => item.id === command.id);
      if (index >= 0) slashCommands.splice(index, 1, command);
      else slashCommands.push(command);
    },
    registerToolbarItem(item: ToolbarItem) {
      customToolbarItems.push(item);
      chrome?.toolbar?.addItem(item);
    },
    runCommand(name: string, ...args: unknown[]) {
      const commands = editor.commands as unknown as Record<string, (...params: unknown[]) => boolean>;
      const command = commands[name];
      if (typeof command !== 'function') return false;
      return command(...args);
    },
    on(event, handler) {
      return emitter.on(event, handler);
    },
    off(event, handler) {
      emitter.off(event, handler);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (autosaveTimer) clearTimeout(autosaveTimer);
      unwatchTheme?.();
      destroyChrome();
      editor.destroy();
      root.remove();
      emitter.emit('destroy', undefined);
      options.onDestroy?.(instance);
      emitter.clear();
    },
  };

  function extensionList(): Extensions {
    const submitOnEnter = options.onEnter
      ? Extension.create({
          name: 'submitOnEnter',
          addKeyboardShortcuts() {
            return {
              Enter: () => {
                if (editor.isActive('codeBlock') || editor.isActive('listItem') || editor.isActive('taskItem')) return false;
                options.onEnter?.(instance);
                return true;
              },
            };
          },
        })
      : null;
    return [
      ...createBaseExtensions({
        placeholder: options.placeholder,
        upload: uploadAdapter,
        nodeViews: options.nodeViews,
      }),
      ...userExtensions,
      ...(submitOnEnter ? [submitOnEnter] : []),
    ];
  }

  function createTiptap(content: unknown, editable: boolean): Editor {
    return new Editor({
      element: mount,
      extensions: extensionList(),
      content: content as never,
      editable,
      autofocus: (options.autofocus ?? false) as never,
      injectCSS: false,
      editorProps: {
        attributes: {
          class: 'ue-content',
          spellcheck: String(options.spellcheck ?? true),
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': 'Rich text editor',
        },
      },
      onUpdate: ({ editor: activeEditor }) => {
        const doc = withVersion(activeEditor.getJSON());
        emitter.emit('update', doc);
        emitter.emit('change', doc);
        options.onChange?.(doc, instance);
        if (options.autosave) {
          if (autosaveTimer) clearTimeout(autosaveTimer);
          const version = ++changeVersion;
          autosaveTimer = setTimeout(async () => {
            if (destroyed || version !== changeVersion) return;
            try {
              await options.autosave!.onSave(doc, instance);
              emitter.emit('autosave', doc);
            } catch (error) {
              console.error('[unieditor] Autosave failed', error);
            }
          }, options.autosave.delay ?? 800);
        }
        chrome?.toolbar?.refresh();
      },
      onSelectionUpdate: ({ editor: activeEditor }) => {
        const selection = toSelection(activeEditor);
        emitter.emit('selectionChange', selection);
        options.onSelectionChange?.(selection, instance);
      },
      onFocus: () => {
        emitter.emit('focus', undefined);
        options.onFocus?.(instance);
      },
      onBlur: () => {
        emitter.emit('blur', undefined);
        options.onBlur?.(instance);
      },
    });
  }

  function buildChrome() {
    const media = createMediaDialogs(instance);
    const actions = { openImage: media.openImage, openVideo: media.openVideo, openFile: media.openFile };
    chrome = {
      media,
      toolbar: options.toolbar === false ? undefined : createToolbar(instance, options.toolbar ?? true, actions),
      slash:
        options.slashMenu === false
          ? undefined
          : createSlashMenu(instance, {
              getCommands: () => slashCommands,
              enabledBlocks: options.enabledBlocks,
              disabledBlocks: options.disabledBlocks,
            }),
      bubble: options.bubbleMenu === false ? undefined : createBubbleMenu(instance),
      blocks: options.blockHandle === false ? undefined : createBlockHandle(instance),
    };
    if (chrome.toolbar) wrap.before(chrome.toolbar.element);
    customToolbarItems.forEach((item) => chrome?.toolbar?.addItem(item));
    if (!instance.isEditable()) {
      root.classList.add('is-readonly');
      if (chrome.toolbar) chrome.toolbar.element.hidden = true;
    }
  }

  function destroyChrome() {
    chrome?.toolbar?.destroy();
    chrome?.slash?.destroy();
    chrome?.bubble?.destroy();
    chrome?.blocks?.destroy();
    chrome?.media.destroy();
    chrome = null;
  }

  function rebuildEditor() {
    const doc = withVersion(editor.getJSON());
    const editable = editor.isEditable;
    const placeholder = (
      editor.extensionManager.extensions.find((extension) => extension.name === 'placeholder')?.options as
        | { placeholder?: string }
        | undefined
    )?.placeholder;
    destroyChrome();
    editor.destroy();
    editor = createTiptap(doc, editable);
    buildChrome();
    if (placeholder) instance.setPlaceholder(placeholder);
    emitter.emit('change', doc);
  }

  editor = createTiptap(normalizeContent(options.content), options.editable ?? true);

  root.addEventListener('ue:request-image', () => chrome?.media.openImage());
  root.addEventListener('ue:request-video', () => chrome?.media.openVideo());
  root.addEventListener('ue:request-file', () => chrome?.media.openFile());

  instance.setTheme(options.theme ?? 'light');
  buildChrome();

  emitter.emit('ready', instance);
  options.onReady?.(instance);

  return instance;
}
