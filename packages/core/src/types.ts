import type { Editor, Extensions, JSONContent as TiptapJSONContent, NodeViewRenderer } from '@tiptap/core';

export type { TiptapJSONContent as JSONContent };

/** Versioned, framework-independent document envelope. */
export interface RichDocument extends TiptapJSONContent {
  type: 'doc';
  version: number;
  content: TiptapJSONContent[];
}

export type RichContent = RichDocument | TiptapJSONContent | string;
export type ContentFormat = 'json' | 'html' | 'markdown' | 'text';
export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface UploadResult {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
  name?: string;
  size?: number;
  mimeType?: string;
}

export interface UploadContext {
  signal: AbortSignal;
}

/** Framework-independent upload contract. */
export interface UploadAdapter {
  upload(file: File, ctx: UploadContext): Promise<UploadResult>;
  accepts?(file: File): boolean;
}

export interface SelectionInfo {
  empty: boolean;
  from: number;
  to: number;
  text: string;
}

export interface EditorStats {
  words: number;
  characters: number;
  blocks: number;
}

export interface SlashCommandContext {
  editor: RichEditorInstance;
  /** Delete the typed slash query and run the command. */
  run: (command: (chain: EditorCommandChain) => void) => void;
}

export type EditorCommandChain = ReturnType<Editor['chain']>;

export interface SlashCommandItem {
  /** Unique id, also used for overrides. */
  id: string;
  title: string;
  description?: string;
  category?: string;
  keywords?: string[];
  /** Inline SVG string or emoji. */
  icon?: string;
  /** Blocks hidden by enabledBlocks/disabledBlocks are filtered out. */
  block?: string;
  run: (ctx: SlashCommandContext) => void;
}

export interface ToolbarItem {
  id: string;
  label: string;
  group?: string;
  icon?: string;
  isActive?: (editor: RichEditorInstance) => boolean;
  isEnabled?: (editor: RichEditorInstance) => boolean;
  run: (editor: RichEditorInstance) => void;
}

export interface ToolbarConfig {
  /** Show only these item ids (chrome items included). */
  show?: string[];
  hide?: string[];
  /** Additional custom buttons rendered after the built-in groups. */
  custom?: ToolbarItem[];
  /** Show the word/character counter. Default true. */
  characterCount?: boolean;
}

export interface AutosaveConfig {
  delay?: number;
  onSave: (doc: RichDocument, instance: RichEditorInstance) => void | Promise<void>;
}

export interface EditorOptions {
  element: HTMLElement | string;
  content?: RichContent;
  placeholder?: string;
  theme?: ThemeMode;
  editable?: boolean;
  autofocus?: boolean | 'start' | 'end' | 'all' | number;
  extensions?: Extensions;
  nodeViews?: Record<string, NodeViewRenderer>;
  toolbar?: boolean | ToolbarConfig;
  slashMenu?: boolean;
  bubbleMenu?: boolean;
  blockHandle?: boolean;
  enabledBlocks?: string[];
  disabledBlocks?: string[];
  /** Additional slash commands merged over the defaults (matched by id). */
  slashCommands?: SlashCommandItem[];
  /** Additional toolbar buttons appended to the built-in toolbar. */
  toolbarItems?: ToolbarItem[];
  upload?: UploadAdapter;
  autosave?: AutosaveConfig;
  minHeight?: number | string;
  maxHeight?: number | string;
  width?: number | string;
  spellcheck?: boolean;
  className?: string;
  primaryColor?: string;
  /** Enter submits instead of inserting a paragraph. */
  onEnter?: (instance: RichEditorInstance) => void;
  onChange?: (doc: RichDocument, instance: RichEditorInstance) => void;
  onSelectionChange?: (selection: SelectionInfo, instance: RichEditorInstance) => void;
  onFocus?: (instance: RichEditorInstance) => void;
  onBlur?: (instance: RichEditorInstance) => void;
  onReady?: (instance: RichEditorInstance) => void;
  onDestroy?: (instance: RichEditorInstance) => void;
  onUploadError?: (error: unknown, file: File) => void;
}

export type EditorEventMap = {
  ready: RichEditorInstance;
  change: RichDocument;
  selectionChange: SelectionInfo;
  focus: undefined;
  blur: undefined;
  update: RichDocument;
  autosave: RichDocument;
  destroy: undefined;
  uploadError: { error: unknown; file: File };
};

export type EditorEventName = keyof EditorEventMap;
export type EditorEventHandler<K extends EditorEventName> = (payload: EditorEventMap[K]) => void;

export interface ToolbarContext {
  item: ToolbarItem;
  button: HTMLButtonElement;
}

export interface RichEditorInstance {
  readonly tiptap: Editor;
  readonly element: HTMLElement;
  readonly contentElement: HTMLElement;
  readonly options: EditorOptions;

  getContent(): RichDocument;
  getJSON(): RichDocument;
  getHTML(): string;
  getMarkdown(): string;
  getText(): string;
  getStats(): EditorStats;
  setContent(content: RichContent, format?: ContentFormat): void;
  clearContent(): void;
  focus(position?: 'start' | 'end' | 'all' | number): void;
  blur(): void;
  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;
  insertContent(content: RichContent): void;
  insertText(text: string): void;
  setEditable(value: boolean): void;
  isEditable(): boolean;
  setTheme(theme: ThemeMode): void;
  getTheme(): ResolvedTheme;
  setPlaceholder(text: string): void;
  registerExtension(extension: unknown): void;
  registerSlashCommand(command: SlashCommandItem): void;
  registerToolbarItem(item: ToolbarItem): void;
  runCommand(name: string, ...args: unknown[]): boolean;
  on<K extends EditorEventName>(event: K, handler: EditorEventHandler<K>): () => void;
  off<K extends EditorEventName>(event: K, handler: EditorEventHandler<K>): void;
  destroy(): void;
}

export interface RenderChromeOptions {
  toolbar?: boolean | ToolbarConfig;
  slashMenu?: boolean;
  bubbleMenu?: boolean;
  blockHandle?: boolean;
  theme?: ThemeMode;
  primaryColor?: string;
  enabledBlocks?: string[];
  disabledBlocks?: string[];
  placeholder?: string;
}
